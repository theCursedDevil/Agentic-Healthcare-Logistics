const request  = require("supertest");
const mongoose = require("mongoose");
const app      = require("../server");

let authToken = "";
let itineraryId = "";

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/healthcare_test");
  }
  // Register + login to get token
  const email = `itin-test-${Date.now()}@example.com`;
  await request(app).post("/api/auth/register").send({
    firstName: "Itin", lastName: "Test", email, password: "TestPass@123", role: "patient",
  });
  const login = await request(app).post("/api/auth/login").send({ email, password: "TestPass@123" });
  authToken = login.body.token;
});

afterAll(async () => {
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
