
const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const fs = require("fs/promises");
const logger = require("../config/logger");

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

const createWorkspace = async (userId, data) => {
  return prisma.workspace.create({
    data: {
      name: data.name,
      description: data.description ?? null,
      memberships: {
        create: {
          userId,
          role: "OWNER",
        },
      },
    },
    include: {
      memberships: true,
    },
  });
};

const getWorkspaces = async (userId, search = "") => {
  const where = {
    memberships: {
      some: { userId },
    },
  };

  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }

  return prisma.workspace.findMany({
    where,
    include: {
      memberships: {
        where: { userId },
      },
      _count: {
        select: {
          projects: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

const getWorkspaceById = async (workspaceId, userId) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      memberships: {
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
          projects: true,
        },
      },
    },
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found");
  }

  return workspace;
};

const updateWorkspace = async (workspaceId, userId, data) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(403, "Only workspace owners can update workspace");
  }

  return prisma.workspace.update({
    where: { id: workspaceId },
    data,
  });
};

const deleteWorkspace = async (workspaceId, userId) => {
  const membership = await getMembership(workspaceId, userId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(403, "Only workspace owners can delete workspace");
  }

  const attachments = await prisma.taskAttachment.findMany({
    where: { task: { workspaceId } },
    select: { filePath: true },
  });

  const deleted = await prisma.workspace.delete({
    where: { id: workspaceId },
  });

  await Promise.all(attachments.map(({ filePath }) => fs.unlink(filePath).catch((error) => {
    logger.warn("Could not remove an attachment while deleting a workspace", { workspaceId, filePath, message: error.message });
  })));

  return deleted;
};

module.exports = {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
};
