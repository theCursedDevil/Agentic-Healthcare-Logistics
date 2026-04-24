const request  = require("supertest");
const mongoose = require("mongoose");
const app      = require("../server");

const TEST_USER = {
  firstName: "Test",
  lastName:  "User",
  email:     `test-${Date.now()}@example.com`,
  password:  "TestPass@123",
  role:      "patient",
};

let authToken = "";

beforeAll(async () => {
  // Connect to test DB
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/healthcare_test");
  }
});

afterAll(async () => {
  // Cleanup test user
  await mongoose.connection.db.collection("users").deleteMany({ email: TEST_USER.email });
  await mongoose.connection.close();
});

describe("Auth Routes", () => {
  test("POST /api/auth/register — creates new user", async () => {
    const res = await request(app).post("/api/auth/register").send(TEST_USER);
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("token");
    expect(res.body.user.email).toBe(TEST_USER.email);
    expect(res.body.user.password).toBeUndefined(); // password never exposed
    authToken = res.body.token;
  });

  test("POST /api/auth/register — rejects duplicate email", async () => {
    const res = await request(app).post("/api/auth/register").send(TEST_USER);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test("POST /api/auth/login — valid credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: TEST_USER.email, password: TEST_USER.password });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    authToken = res.body.token;
  });

  test("POST /api/auth/login — wrong password returns 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: TEST_USER.email, password: "WrongPassword" });
    expect(res.status).toBe(401);
  });

  test("GET /api/auth/me — returns user with valid token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(TEST_USER.email);
  });

  test("GET /api/auth/me — rejects without token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});

describe("Health Check", () => {
  test("GET /health — returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});
