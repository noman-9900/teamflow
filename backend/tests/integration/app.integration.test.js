const request = require("supertest");
const app = require("../../src/app");

describe("TeamFlow API", () => {
  test("GET /health should return API health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "TeamFlow API is running",
    });
  });

  test("Unknown route should return 404", async () => {
    const response = await request(app).get("/this-route-does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.message).toBe("Route not found");
  });
});
