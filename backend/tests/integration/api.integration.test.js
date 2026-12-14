
jest.mock("../../src/utils/sendEmail", () =>
  jest.fn().mockResolvedValue({ delivered: false })
);

const request = require("supertest");
const app = require("../../src/app");
const prisma = require("../../src/config/prisma");
const sendEmail = require("../../src/utils/sendEmail");

describe("TeamFlow API Integration Tests", () => {
  const unique = Date.now();

  const owner = {
    name: "Test Owner",
    email: `owner${unique}@example.com`,
    password: "Password123",
  };

  const outsider = {
    name: "Test Outsider",
    email: `outsider${unique}@example.com`,
    password: "Password123",
  };

  let ownerToken;
  let outsiderToken;
  let workspaceId;
  let projectId;

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [owner.email, outsider.email],
        },
      },
    });

    await prisma.$disconnect();
  });

  describe("Authentication", () => {
    test("Register a new user without automatic login", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(owner);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(owner.email);
      expect(response.body.data.emailSent).toBe(false);
      expect(response.body.data.token).toBeUndefined();
    });

    test("Reject duplicate email registration", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(owner);

      expect(response.status).toBe(409);
    });

    test("Login with valid credentials", async () => {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: owner.email,
          password: owner.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeTruthy();
      expect(response.body.data.user.email).toBe(owner.email);

      ownerToken = response.body.data.token;
    });

    test("Forgot-password request uses a generic response for an unknown account", async () => {
      const response = await request(app)
        .post("/api/v1/auth/forgot-password")
        .send({ email: `missing-${unique}@example.com` });
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toMatch(/If an account exists/i);
    });

    test("Forgot-password request sends a reset email for a registered account", async () => {
      sendEmail.mockClear();
      const response = await request(app)
        .post("/api/v1/auth/forgot-password")
        .send({ email: owner.email });
      expect(response.status).toBe(200);
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
        to: owner.email,
        subject: "Reset your TeamFlow password",
        actionUrl: expect.stringContaining("/reset-password?token="),
      }));
    });

    test("Reject password reset with an invalid token", async () => {
      const response = await request(app)
        .post("/api/v1/auth/reset-password")
        .send({ token: "x".repeat(64), password: "NewPassword123" });
      expect(response.status).toBe(400);
    });

    test("Reject invalid login credentials", async () => {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: owner.email,
          password: "WrongPassword123",
        });

      expect(response.status).toBe(401);
    });

    test("Reject protected request without token", async () => {
      const response = await request(app)
        .get("/api/v1/auth/me");

      expect(response.status).toBe(401);
    });

    test("Get logged-in user profile", async () => {
      const response = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe(owner.email);
    });

    test("Register outsider account and login manually", async () => {
      const registerResponse = await request(app)
        .post("/api/v1/auth/register")
        .send(outsider);

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.data.user.email).toBe(outsider.email);
      expect(registerResponse.body.data.emailSent).toBe(false);
      expect(registerResponse.body.data.token).toBeUndefined();

      const loginResponse = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: outsider.email,
          password: outsider.password,
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.data.token).toBeTruthy();

      outsiderToken = loginResponse.body.data.token;
    });
  });

  describe("Workspace", () => {
    test("Create workspace", async () => {
      const response = await request(app)
        .post("/api/v1/workspaces")
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          name: "Integration Test Workspace",
          description: "Workspace created during automated tests",
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);

      workspaceId = response.body.data.workspace.id;
    });

    test("Get user's workspaces", async () => {
      const response = await request(app)
        .get("/api/v1/workspaces")
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.workspaces).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: workspaceId }),
        ])
      );
    });

    test("Get workspace details", async () => {
      const response = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.workspace.id).toBe(workspaceId);
    });

    test("Update workspace", async () => {
      const response = await request(app)
        .patch(`/api/v1/workspaces/${workspaceId}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          name: "Updated Integration Workspace",
        });

      expect(response.status).toBe(200);
      expect(response.body.data.workspace.name).toBe(
        "Updated Integration Workspace"
      );
    });

    test("Prevent non-member from accessing workspace", async () => {
      const response = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}`)
        .set("Authorization", `Bearer ${outsiderToken}`);

      expect([403, 404]).toContain(response.status);
    });
  });

  describe("Projects", () => {
    test("Create project", async () => {
      const response = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/projects`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          name: "Integration Test Project",
          description: "Project created during automated tests",
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);

      projectId = response.body.data.project.id;
    });

    test("Get projects with pagination", async () => {
      const response = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/projects?page=1&limit=5`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.projects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: projectId }),
        ])
      );
      expect(response.body.data.pagination).toBeTruthy();
    });

    test("Search projects", async () => {
      const response = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/projects?search=Integration`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.projects.length).toBeGreaterThan(0);
    });

    test("Get project details", async () => {
      const response = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/projects/${projectId}`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.project.id).toBe(projectId);
    });

    test("Update project", async () => {
      const response = await request(app)
        .patch(`/api/v1/workspaces/${workspaceId}/projects/${projectId}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          name: "Updated Integration Project",
          status: "COMPLETED",
        });

      expect(response.status).toBe(200);
      expect(response.body.data.project.name).toBe(
        "Updated Integration Project"
      );
      expect(response.body.data.project.status).toBe("COMPLETED");
    });

    test("Assign workspace owner as project manager", async () => {
      const ownerRecord = await prisma.user.findUnique({
        where: { email: owner.email },
        select: { id: true },
      });

      expect(ownerRecord).toBeTruthy();

      const response = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/projects/${projectId}/managers`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          userId: ownerRecord.id,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test("Remove project manager", async () => {
      const ownerRecord = await prisma.user.findUnique({
        where: { email: owner.email },
        select: { id: true },
      });

      expect(ownerRecord).toBeTruthy();

      const response = await request(app)
        .delete(
          `/api/v1/workspaces/${workspaceId}/projects/${projectId}/managers/${ownerRecord.id}`
        )
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
    });

    test("Prevent non-member from accessing projects", async () => {
      const response = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/projects`)
        .set("Authorization", `Bearer ${outsiderToken}`);

      expect([403, 404]).toContain(response.status);
    });
  });

  describe("Personal account", () => {
    test("Update the current user's display name", async () => {
      const response = await request(app)
        .patch("/api/v1/users/me")
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({ name: "Updated Test Owner" });
      expect(response.status).toBe(200);
      expect(response.body.data.user.name).toBe("Updated Test Owner");
    });

    test("Change password after verifying the current password", async () => {
      const response = await request(app)
        .post("/api/v1/users/me/password")
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({ currentPassword: owner.password, newPassword: "NewPassword123" });
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe("Logout", () => {
    test("Logout and reject the revoked token", async () => {
      const response = await request(app)
        .post("/api/v1/auth/logout")
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);

      const protectedResponse = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(protectedResponse.status).toBe(401);
    });
  });
});
