
jest.mock("../../src/utils/sendEmail", () =>
  jest.fn().mockResolvedValue({ delivered: false })
);

const request = require("supertest");
const app = require("../../src/app");
const prisma = require("../../src/config/prisma");

const unique = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

const accounts = {
  owner: {
    name: "Day Three Owner",
    email: `d3-owner-${unique}@example.com`,
    password: "Password123",
  },
  member: {
    name: "Day Three Member",
    email: `d3-member-${unique}@example.com`,
    password: "Password123",
  },
  outsider: {
    name: "Day Three Outsider",
    email: `d3-outsider-${unique}@example.com`,
    password: "Password123",
  },
};

let tokens = {};
let ids = {};

describe("Day 3 membership, invitation, permission and task APIs", () => {
  beforeAll(async () => {
    // Register each account, then login manually to obtain its token.
    for (const [key, account] of Object.entries(accounts)) {
      const registerResponse = await request(app)
        .post("/api/v1/auth/register")
        .send(account);

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.data.token).toBeUndefined();

      const loginResponse = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: account.email,
          password: account.password,
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.data.token).toBeTruthy();

      tokens[key] = loginResponse.body.data.token;

      const user = await prisma.user.findUnique({
        where: { email: account.email },
        select: { id: true },
      });

      expect(user).toBeTruthy();
      ids[key] = user.id;

      // Preserve the existing invitation test requirement:
      // the member must have a verified email before accepting.
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    }

    const workspaceResponse = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${tokens.owner}`)
      .send({
        name: `Day 3 Test Workspace ${unique}`,
      });

    expect(workspaceResponse.status).toBe(201);
    ids.workspace = workspaceResponse.body.data.workspace.id;

    const projectResponse = await request(app)
      .post(`/api/v1/workspaces/${ids.workspace}/projects`)
      .set("Authorization", `Bearer ${tokens.owner}`)
      .send({
        name: `Day 3 Test Project ${unique}`,
      });

    expect(projectResponse.status).toBe(201);
    ids.project = projectResponse.body.data.project.id;
  });

  afterAll(async () => {
    // Clean up only records created by this test suite.
    if (ids.workspace) {
      await prisma.workspace.deleteMany({
        where: { id: ids.workspace },
      });
    }

    await prisma.user.deleteMany({
      where: {
        id: {
          in: [ids.owner, ids.member, ids.outsider].filter(Boolean),
        },
      },
    });

    await prisma.$disconnect();
  });

  test("workspace owner can create a seven-day invitation", async () => {
    const response = await request(app)
      .post(`/api/v1/workspaces/${ids.workspace}/invitations`)
      .set("Authorization", `Bearer ${tokens.owner}`)
      .send({
        email: accounts.member.email,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.invitation.status).toBe("PENDING");
    expect(response.body.data.invitationToken).toBeTruthy();

    expect(
      new Date(response.body.data.invitation.expiresAt).getTime()
    ).toBeGreaterThan(Date.now() + 6 * 24 * 60 * 60 * 1000);

    ids.invitationToken = response.body.data.invitationToken;
    ids.invitationId = response.body.data.invitation.id;
  });

  test("owner can list and resend a pending invitation", async () => {
    const listResponse = await request(app)
      .get(`/api/v1/workspaces/${ids.workspace}/invitations`)
      .set("Authorization", `Bearer ${tokens.owner}`);

    expect(listResponse.status).toBe(200);
    expect(
      listResponse.body.data.invitations.some(
        (item) => item.id === ids.invitationId
      )
    ).toBe(true);

    const detailResponse = await request(app)
      .get(
        `/api/v1/workspaces/${ids.workspace}/invitations/${ids.invitationId}`
      )
      .set("Authorization", `Bearer ${tokens.owner}`);

    expect(detailResponse.status).toBe(200);

    const resendResponse = await request(app)
      .post(
        `/api/v1/workspaces/${ids.workspace}/invitations/${ids.invitationId}/resend`
      )
      .set("Authorization", `Bearer ${tokens.owner}`);

    expect(resendResponse.status).toBe(200);

    ids.invitationToken = resendResponse.body.data.invitationToken;
    expect(ids.invitationToken).toBeTruthy();
  });

  test("non-owner cannot invite a workspace member", async () => {
    const response = await request(app)
      .post(`/api/v1/workspaces/${ids.workspace}/invitations`)
      .set("Authorization", `Bearer ${tokens.outsider}`)
      .send({
        email: "another@example.com",
      });

    expect(response.status).toBe(403);
  });

  test("verified matching-email user can accept invitation as MEMBER", async () => {
    const response = await request(app)
      .post("/api/v1/invitations/accept")
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        token: ids.invitationToken,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.membership.role).toBe("MEMBER");
  });

  test("duplicate invitation acceptance is rejected", async () => {
    const response = await request(app)
      .post("/api/v1/invitations/accept")
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        token: ids.invitationToken,
      });

    expect([400, 409]).toContain(response.status);
  });

  test("workspace members can list members but outsiders cannot", async () => {
    const memberResponse = await request(app)
      .get(`/api/v1/workspaces/${ids.workspace}/members`)
      .set("Authorization", `Bearer ${tokens.member}`);

    expect(memberResponse.status).toBe(200);
    expect(memberResponse.body.data.members).toHaveLength(2);

    const outsiderResponse = await request(app)
      .get(`/api/v1/workspaces/${ids.workspace}/members`)
      .set("Authorization", `Bearer ${tokens.outsider}`);

    expect(outsiderResponse.status).toBe(403);
  });

  test("owner can grant project task permissions to workspace member", async () => {
    const response = await request(app)
      .post(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/permissions`
      )
      .set("Authorization", `Bearer ${tokens.owner}`)
      .send({
        userId: ids.member,
        canCreateTasks: true,
        canAssignTasks: false,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.permission.canCreateTasks).toBe(true);
    expect(response.body.data.permission.canAssignTasks).toBe(false);
  });

  test("member with create permission can create a task", async () => {
    const response = await request(app)
      .post(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks`
      )
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        title: "Member-created task",
        priority: "HIGH",
      });

    expect(response.status).toBe(201);

    ids.task = response.body.data.task.id;

    expect(response.body.data.task.createdById).toBe(ids.member);
  });

  test("member without assignment permission cannot assign tasks", async () => {
    const response = await request(app)
      .patch(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks/${ids.task}/assign`
      )
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        assignedToId: ids.owner,
      });

    expect(response.status).toBe(403);
  });

  test("owner can grant assignment permission and member can assign a workspace member", async () => {
    const grantResponse = await request(app)
      .patch(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/permissions/${ids.member}`
      )
      .set("Authorization", `Bearer ${tokens.owner}`)
      .send({
        canAssignTasks: true,
      });

    expect(grantResponse.status).toBe(200);

    const assignmentResponse = await request(app)
      .patch(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks/${ids.task}/assign`
      )
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        assignedToId: ids.member,
      });

    expect(assignmentResponse.status).toBe(200);
    expect(assignmentResponse.body.data.task.assignedTo.id).toBe(ids.member);
  });

  test("members cannot assign a task to a user outside the workspace", async () => {
    const response = await request(app)
      .patch(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks/${ids.task}/assign`
      )
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        assignedToId: ids.outsider,
      });

    expect(response.status).toBe(400);
  });

  test("outsiders cannot list project tasks", async () => {
    const response = await request(app)
      .get(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks`
      )
      .set("Authorization", `Bearer ${tokens.outsider}`);

    expect(response.status).toBe(403);
  });

  test("task list supports pagination, search and filters", async () => {
    const response = await request(app)
      .get(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks?page=1&limit=10&search=Member&priority=HIGH`
      )
      .set("Authorization", `Bearer ${tokens.member}`);

    expect(response.status).toBe(200);
    expect(
      response.body.data.tasks.some((task) => task.id === ids.task)
    ).toBe(true);
    expect(response.body.data.pagination).toBeTruthy();
  });

  test("task assignee can update status", async () => {
    const response = await request(app)
      .patch(
        `/api/v1/workspaces/${ids.workspace}/projects/${ids.project}/tasks/${ids.task}/status`
      )
      .set("Authorization", `Bearer ${tokens.member}`)
      .send({
        status: "IN_PROGRESS",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.task.status).toBe("IN_PROGRESS");
  });

  test("member removal unassigns incomplete tasks and removes project permissions", async () => {
    const response = await request(app)
      .delete(`/api/v1/workspaces/${ids.workspace}/members/${ids.member}`)
      .set("Authorization", `Bearer ${tokens.owner}`);

    expect(response.status).toBe(200);

    const task = await prisma.task.findUnique({
      where: { id: ids.task },
    });

    expect(task.assignedToId).toBeNull();

    const permission = await prisma.projectMemberPermission.findUnique({
      where: {
        projectId_userId: {
          projectId: ids.project,
          userId: ids.member,
        },
      },
    });

    expect(permission).toBeNull();
  });

  test("owner can transfer ownership to an existing member", async () => {
    // Re-add the test member to validate ownership transfer.
    await prisma.workspaceMembership.create({
      data: {
        workspaceId: ids.workspace,
        userId: ids.member,
        role: "MEMBER",
      },
    });

    const response = await request(app)
      .patch(
        `/api/v1/workspaces/${ids.workspace}/members/${ids.member}/role`
      )
      .set("Authorization", `Bearer ${tokens.owner}`)
      .send({
        role: "OWNER",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.membership.role).toBe("OWNER");

    const oldOwner = await prisma.workspaceMembership.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: ids.workspace,
          userId: ids.owner,
        },
      },
    });

    expect(oldOwner.role).toBe("MEMBER");
  });
});
