const request  = require("supertest");
const mongoose = require("mongoose");
const app      = require("../server");

let authToken = "";
let itineraryId = "";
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
});
