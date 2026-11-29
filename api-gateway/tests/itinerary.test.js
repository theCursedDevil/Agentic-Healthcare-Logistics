const request  = require("supertest");
const mongoose = require("mongoose");
const app      = require("../server");

let authToken = "";
let itineraryId = "";
let fastPassId = "";
let testEmail = "";

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/healthcare_test");
  }
  // Register + login to get token
  testEmail = `itin-test-${Date.now()}@example.com`;
  await request(app).post("/api/auth/register").send({
    firstName: "Itin", lastName: "Test", email: testEmail, password: "TestPass@123",
  });
  const login = await request(app).post("/api/auth/login").send({ email: testEmail, password: "TestPass@123" });
  authToken = login.body.token;
});

afterAll(async () => {
  const user = await mongoose.connection.db.collection("users").findOne({ email: testEmail });
  if (user) {
    await mongoose.connection.db.collection("itineraries").deleteMany({ userId: user._id });
    await mongoose.connection.db.collection("fastpasses").deleteMany({ userId: user._id });
    await mongoose.connection.db.collection("auditlogs").deleteMany({ userId: user._id });
    await mongoose.connection.db.collection("users").deleteOne({ _id: user._id });
  }
  await mongoose.connection.close();
});

describe("Itinerary Routes", () => {
  test("GET /api/itineraries — returns empty list for new user", async () => {
    const res = await request(app)
      .get("/api/itineraries")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.itineraries)).toBe(true);
  });

  test("POST /api/itineraries — creates itinerary + fast pass", async () => {
    const res = await request(app)
      .post("/api/itineraries")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        fromVillage:     "Malegaon",
        toHospital:      "AIIMS Mumbai",
        appointmentDate: "2025-06-15",
        appointmentTime: "10:30",
        patientsCount:   1,
        doctor:          "Dr. Test",
        department:      "General Medicine",
      });
    expect(res.status).toBe(201);
    expect(res.body.itinerary).toBeDefined();
    expect(res.body.fastPass).toBeDefined();
    expect(res.body.fastPass.token).toMatch(/^HC-/);
    itineraryId = res.body.itinerary._id;
    fastPassId = res.body.fastPass._id;
  });

  test("GET /api/itineraries/:id — fetches created itinerary", async () => {
    const res = await request(app)
      .get(`/api/itineraries/${itineraryId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.itinerary.fromVillage).toBe("Malegaon");
  });

  test("POST /api/itineraries — requires auth", async () => {
    const res = await request(app).post("/api/itineraries").send({
      fromVillage: "Test", toHospital: "Test", appointmentDate: "2025-01-01",
    });
    expect(res.status).toBe(401);
  });

  test("GET /api/fastpass — regenerates expired pass for active trip", async () => {
    await mongoose.connection.db.collection("fastpasses").updateOne(
      { _id: new mongoose.Types.ObjectId(fastPassId) },
      { $set: { expiresAt: new Date(Date.now() - 60000) } }
    );
    const res = await request(app)
      .get("/api/fastpass")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    const activePass = res.body.passes.find((p) => p.status === "valid");
    expect(activePass).toBeDefined();
    expect(activePass._id).not.toBe(fastPassId);
    fastPassId = activePass._id;
  });

  test("POST /api/fastpass/:id/regenerate — issues fresh pass for active trip", async () => {
    const res = await request(app)
      .post(`/api/fastpass/${fastPassId}/regenerate`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.fastPass.status).toBe("valid");
    expect(res.body.fastPass._id).not.toBe(fastPassId);
    fastPassId = res.body.fastPass._id;
  });

  test("PATCH /api/itineraries/:id/status — completing trip revokes FastPass immediately", async () => {
    const res = await request(app)
      .patch(`/api/itineraries/${itineraryId}/status`)
      .set("Authorization", `Bearer ${authToken}`)
      .send({ status: "completed" });
    expect(res.status).toBe(200);
    expect(res.body.itinerary.status).toBe("completed");

    const passDoc = await mongoose.connection.db.collection("fastpasses").findOne({
      _id: new mongoose.Types.ObjectId(fastPassId),
    });
    expect(passDoc.status).toBe("revoked");

    const regenRes = await request(app)
      .post(`/api/fastpass/${fastPassId}/regenerate`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(regenRes.status).toBe(400);
  });

  test("DELETE /api/itineraries?scope=history — clears finished trips and linked passes", async () => {
    const delRes = await request(app)
      .delete("/api/itineraries?scope=history")
      .set("Authorization", `Bearer ${authToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deletedCount).toBeGreaterThanOrEqual(1);

    const remaining = await mongoose.connection.db.collection("itineraries").countDocuments({
      _id: new mongoose.Types.ObjectId(itineraryId),
    });
    expect(remaining).toBe(0);
  });

  test("DELETE /api/itineraries/:id — deletes single itinerary", async () => {
    const createRes = await request(app)
      .post("/api/itineraries")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        fromVillage: "Dhule",
        toHospital: "KEM Hospital",
        appointmentDate: "2025-07-01",
      });
    const newId = createRes.body.itinerary._id;
    const delRes = await request(app)
      .delete(`/api/itineraries/${newId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(delRes.status).toBe(200);
  });
});
