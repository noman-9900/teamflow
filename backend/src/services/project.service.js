

const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");

// Check workspace membership
const getMembership = async (workspaceId, userId) => {
  return prisma.workspaceMembership.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId,
      },
    },
  });
};

// Get project with managers and task count
const getProject = async (workspaceId, projectId) => {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      workspaceId,
    },
    include: {
      managers: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
      _count: {
        select: {
          tasks: true,
        },
      },
    },
  });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  return project;
};

// CREATE PROJECT
const createProject = async (workspaceId, userId, data) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(403, "Only workspace owners can create projects");
  }

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: { workspaceId, name: data.name, description: data.description ?? null },
      include: { managers: true, _count: { select: { tasks: true } } },
    });
    await tx.activity.create({ data: { workspaceId, projectId: project.id, userId, action: "project_created", entityType: "PROJECT", entityId: project.id } });
    return project;
  });
};

// GET PROJECTS WITH PAGINATION, SEARCH AND FILTERS
const getProjects = async (workspaceId, userId, query) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  const {
    page,
    limit,
    search,
    sortBy,
    order,
    status,
    isArchived,
  } = query;

  const where = {
    workspaceId,
    isArchived,
  };

  if (search) {
    where.name = {
      contains: search,
      mode: "insensitive",
    };
  }

  if (status) {
    where.status = status;
  }

  const skip = (page - 1) * limit;

  const [projects, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,
      include: {
        managers: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: [
        {
          [sortBy]: order,
        },
        {
          id: "asc",
        },
      ],
      skip,
      take: limit,
    }),

    prisma.project.count({
      where,
    }),
  ]);

  return {
    projects,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// GET SINGLE PROJECT
const getProjectById = async (workspaceId, projectId, userId) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  return getProject(workspaceId, projectId);
};

// UPDATE PROJECT
const updateProject = async (workspaceId, projectId, userId, data) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  const project = await getProject(workspaceId, projectId);

  const isOwner = membership.role === "OWNER";

  const isManager = project.managers.some(
    (manager) => manager.userId === userId
  );

  if (!isOwner && !isManager) {
    throw new ApiError(
      403,
      "Only workspace owners or assigned project managers can update projects"
    );
  }

  // Archived projects are read-only.
  // An owner can only unarchive an archived project.
  if (project.isArchived) {
    const onlyUnarchive =
      isOwner &&
      data.isArchived === false &&
      Object.keys(data).length === 1;

    if (!onlyUnarchive) {
      throw new ApiError(403, "Archived projects are read-only");
    }
  }

  // Workspace owners and assigned project managers can archive projects.
  if (Object.prototype.hasOwnProperty.call(data, "isArchived") && !isOwner && !isManager) {
    throw new ApiError(403, "Only workspace owners or project managers can archive projects");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.project.update({
      where: { id: projectId }, data,
      include: { managers: { include: { user: { select: { id: true, name: true, email: true } } } }, _count: { select: { tasks: true } } },
    });
    const action = data.isArchived === true ? "project_archived" : data.isArchived === false ? "project_restored" : data.status === "COMPLETED" ? "project_completed" : "project_updated";
    await tx.activity.create({ data: { workspaceId, projectId, userId, action, entityType: "PROJECT", entityId: projectId } });
    return updated;
  });
};

// ASSIGN PROJECT MANAGER
const assignManager = async (
  workspaceId,
  projectId,
  userId,
  managerUserId
) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(403, "Only workspace owners can assign managers");
  }

  const project = await getProject(workspaceId, projectId);

  if (project.isArchived) {
    throw new ApiError(403, "Cannot assign managers to archived projects");
  }

  const managerMembership = await getMembership(
    workspaceId,
    managerUserId
  );

  if (!managerMembership) {
    throw new ApiError(
      400,
      "Project manager must be a workspace member"
    );
  }

  return prisma.projectManagerAssignment.upsert({
    where: {
      projectId_userId: {
        projectId,
        userId: managerUserId,
      },
    },
    update: {},
    create: {
      projectId,
      workspaceId,
      userId: managerUserId,
      assignedById: userId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
};


// LIST PROJECT MANAGERS
const listManagers = async (workspaceId, projectId, userId) => {
  const membership = await getMembership(workspaceId, userId);
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  await getProject(workspaceId, projectId);
  return prisma.projectManagerAssignment.findMany({
    where: { workspaceId, projectId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
};

// REMOVE PROJECT MANAGER
const removeManager = async (
  workspaceId,
  projectId,
  userId,
  managerUserId
) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(403, "Only workspace owners can remove managers");
  }

  const project = await getProject(workspaceId, projectId);

  if (project.isArchived) {
    throw new ApiError(403, "Cannot modify archived projects");
  }

  const assignment = await prisma.projectManagerAssignment.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: managerUserId,
      },
    },
  });

  if (!assignment) {
    throw new ApiError(404, "Project manager assignment not found");
  }

  await prisma.projectManagerAssignment.delete({
    where: {
      projectId_userId: {
        projectId,
        userId: managerUserId,
      },
    },
  });
};

const completeProject = async (workspaceId, projectId, userId) => updateProject(workspaceId, projectId, userId, { status: "COMPLETED" });
const archiveProject = async (workspaceId, projectId, userId) => updateProject(workspaceId, projectId, userId, { isArchived: true });
const deleteProject = async (workspaceId, projectId, userId) => {
  const membership = await getMembership(workspaceId, userId);
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  if (membership.role !== "OWNER") throw new ApiError(403, "Only workspace owners can delete projects");
  const project = await getProject(workspaceId, projectId);
  if (project.isArchived) throw new ApiError(400, "Project is already archived");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.project.update({ where: { id: projectId }, data: { isArchived: true } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: "project_archived", entityType: "PROJECT", entityId: projectId } });
    return updated;
  });
};
const restoreProject = async (workspaceId, projectId, userId) => {
  const membership = await getMembership(workspaceId, userId);
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const project = await getProject(workspaceId, projectId);
  const isManager = project.managers.some((manager) => manager.userId === userId);
  if (membership.role !== "OWNER" && !isManager) throw new ApiError(403, "Only workspace owners or project managers can restore projects");
  if (!project.isArchived) throw new ApiError(400, "Project is not archived");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.project.update({ where: { id: projectId }, data: { isArchived: false } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: "project_restored", entityType: "PROJECT", entityId: projectId } });
    return updated;
  });
};


// Efficient project progress summary for the workspace dashboard.
const getProjectProgress = async (workspaceId, userId) => {
  const membership = await getMembership(workspaceId, userId);
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const projects = await prisma.project.findMany({
    where: { workspaceId, isArchived: false },
    select: { id: true, name: true, status: true },
    orderBy: { updatedAt: "desc" },
  });
  if (!projects.length) return [];
  const grouped = await prisma.task.groupBy({
    by: ["projectId", "status"],
    where: { workspaceId, projectId: { in: projects.map((project) => project.id) }, archivedAt: null },
    _count: { _all: true },
  });
  const counts = new Map();
  for (const row of grouped) {
    const current = counts.get(row.projectId) || { totalTasks: 0, completedTasks: 0 };
    current.totalTasks += row._count._all;
    if (row.status === "DONE") current.completedTasks += row._count._all;
    counts.set(row.projectId, current);
  }
  return projects.map((project) => {
    const current = counts.get(project.id) || { totalTasks: 0, completedTasks: 0 };
    return { ...project, ...current, progressPercent: current.totalTasks ? Math.round((current.completedTasks / current.totalTasks) * 100) : 0 };
  });
};

module.exports = {
  getProjectProgress,
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  assignManager,
  listManagers,
  removeManager,
  completeProject,
  archiveProject,
  deleteProject,
  restoreProject,
};
