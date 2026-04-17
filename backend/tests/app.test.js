import request from "supertest";

import app from "../app.js";

describe("Hotel Book API", () => {
  test("GET /api/health should return 200", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("message", "Hotel Book API is running");
  });

  test("POST /api/auth/register should fail validation for invalid payload", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "",
      email: "not-an-email",
      password: "123"
    });

    expect(response.statusCode).toBe(400);
    expect(Array.isArray(response.body.errors)).toBe(true);
  });
});
