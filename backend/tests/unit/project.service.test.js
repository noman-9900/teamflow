
jest.mock("../../src/config/prisma", () => ({
  workspaceMembership: {
    findUnique: jest.fn(),
  },
  project: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    findMany: jest.fn(),
  },
  projectManagerAssignment: {
    upsert: jest.fn(),
    findUnique: jest.fn(),
    delete: jest.fn(),
    findMany: jest.fn(),
  },
  activity: {
    create: jest.fn(),
  },
  task: {
    groupBy: jest.fn(),
  },
  $transaction: jest.fn(),
}));

const prisma = require("../../src/config/prisma");
const projectService = require("../../src/services/project.service");

describe("Project service business rules - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rejects project creation by non-member", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue(null);

    await expect(
      projectService.createProject("w1", "u1", { name: "Website" })
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "You do not have access to this workspace",
    });

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  test("rejects project creation by regular member", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "MEMBER",
    });

    await expect(
      projectService.createProject("w1", "u1", { name: "Website" })
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Only workspace owners can create projects",
    });
  });

  test("allows owner to create project with activity", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "OWNER",
    });

    const project = { id: "p1", name: "Website" };

    const tx = {
      project: {
        create: jest.fn().mockResolvedValue(project),
      },
      activity: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await projectService.createProject(
      "w1",
      "u1",
      { name: "Website" }
    );

    expect(result).toEqual(project);
    expect(tx.project.create).toHaveBeenCalled();
    expect(tx.activity.create).toHaveBeenCalled();
  });

  test("rejects access to project by non-member", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue(null);

    await expect(
      projectService.getProjectById("w1", "p1", "u1")
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(prisma.project.findFirst).not.toHaveBeenCalled();
  });

  test("rejects project update by ordinary member", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "MEMBER",
    });

    prisma.project.findFirst.mockResolvedValue({
      id: "p1",
      isArchived: false,
      managers: [],
    });

    await expect(
      projectService.updateProject("w1", "p1", "u1", {
        name: "Updated",
      })
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  test("allows assigned project manager to update project", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "MEMBER",
    });

    prisma.project.findFirst.mockResolvedValue({
      id: "p1",
      isArchived: false,
      managers: [{ userId: "u1" }],
    });

    const tx = {
      project: {
        update: jest.fn().mockResolvedValue({
          id: "p1",
          name: "Updated",
        }),
      },
      activity: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await projectService.updateProject(
      "w1",
      "p1",
      "u1",
      { name: "Updated" }
    );

    expect(result.name).toBe("Updated");
    expect(tx.project.update).toHaveBeenCalled();
  });

  test("rejects updates to archived projects", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "OWNER",
    });

    prisma.project.findFirst.mockResolvedValue({
      id: "p1",
      isArchived: true,
      managers: [],
    });

    await expect(
      projectService.updateProject("w1", "p1", "u1", {
        name: "Updated",
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Archived projects are read-only",
    });
  });

  test("allows owner to restore archived project", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "OWNER",
    });

    prisma.project.findFirst.mockResolvedValue({
      id: "p1",
      isArchived: true,
      managers: [],
    });

    const tx = {
      project: {
        update: jest.fn().mockResolvedValue({
          id: "p1",
          isArchived: false,
        }),
      },
      activity: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await projectService.updateProject(
      "w1",
      "p1",
      "u1",
      { isArchived: false }
    );

    expect(result.isArchived).toBe(false);
  });

  test("rejects manager assignment by regular member", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "MEMBER",
    });

    await expect(
      projectService.assignManager("w1", "p1", "u1", "u2")
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Only workspace owners can assign managers",
    });

    expect(prisma.projectManagerAssignment.upsert).not.toHaveBeenCalled();
  });

  test("rejects manager assignment to archived project", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "OWNER",
    });

    prisma.project.findFirst.mockResolvedValue({
      id: "p1",
      isArchived: true,
      managers: [],
    });

    await expect(
      projectService.assignManager("w1", "p1", "u1", "u2")
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Cannot assign managers to archived projects",
    });
  });

  test("rejects manager who is not workspace member", async () => {
    prisma.workspaceMembership.findUnique
      .mockResolvedValueOnce({ role: "OWNER" })
      .mockResolvedValueOnce(null);

    prisma.project.findFirst.mockResolvedValue({
      id: "p1",
      isArchived: false,
      managers: [],
    });

    await expect(
      projectService.assignManager("w1", "p1", "u1", "outsider")
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "Project manager must be a workspace member",
    });
  });

  test("rejects manager removal by regular member", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "MEMBER",
    });

    await expect(
      projectService.removeManager("w1", "p1", "u1", "u2")
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Only workspace owners can remove managers",
    });

    expect(prisma.projectManagerAssignment.delete).not.toHaveBeenCalled();
  });

  test("returns empty progress when workspace has no projects", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "OWNER",
    });

    prisma.project.findMany.mockResolvedValue([]);

    const result = await projectService.getProjectProgress("w1", "u1");

    expect(result).toEqual([]);
    expect(prisma.task.groupBy).not.toHaveBeenCalled();
  });

  test("calculates project progress correctly", async () => {
    prisma.workspaceMembership.findUnique.mockResolvedValue({
      role: "OWNER",
    });

    prisma.project.findMany.mockResolvedValue([
      { id: "p1", name: "Website", status: "ACTIVE" },
    ]);

    prisma.task.groupBy.mockResolvedValue([
      {
        projectId: "p1",
        status: "DONE",
        _count: { _all: 3 },
      },
      {
        projectId: "p1",
        status: "IN_PROGRESS",
        _count: { _all: 2 },
      },
    ]);

    const result = await projectService.getProjectProgress("w1", "u1");

    expect(result[0]).toMatchObject({
      totalTasks: 5,
      completedTasks: 3,
      progressPercent: 60,
    });
  });
});
