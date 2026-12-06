const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");

async function requireMembership(workspaceId, userId) {
  const membership = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  return membership;
}

async function requireOwner(workspaceId, userId) {
  const membership = await requireMembership(workspaceId, userId);
  if (membership.role !== "OWNER") throw new ApiError(403, "Only workspace owners can manage members");
  return membership;
}

async function listMembers(workspaceId, userId) {
  await requireMembership(workspaceId, userId);
  return prisma.workspaceMembership.findMany({
    where: { workspaceId },
    include: { user: { select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true } } },
    orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
  });
}

async function getMember(workspaceId, userId, targetUserId) {
  await requireMembership(workspaceId, userId);
  const member = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    include: { user: { select: { id: true, name: true, email: true, createdAt: true } } },
  });
  if (!member) throw new ApiError(404, "Workspace member not found");
  return member;
}

async function transferOwnership(workspaceId, ownerId, newOwnerId) {
  await requireOwner(workspaceId, ownerId);
  if (ownerId === newOwnerId) throw new ApiError(400, "You are already the workspace owner");
  const target = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: newOwnerId } },
  });
  if (!target) throw new ApiError(404, "New owner must be an existing workspace member");
  return prisma.$transaction(async (tx) => {
    await tx.workspaceMembership.update({
      where: { workspaceId_userId: { workspaceId, userId: ownerId } },
      data: { role: "MEMBER" },
    });
    return tx.workspaceMembership.update({
      where: { workspaceId_userId: { workspaceId, userId: newOwnerId } },
      data: { role: "OWNER" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  });
}

async function removeMember(workspaceId, ownerId, targetUserId) {
  await requireOwner(workspaceId, ownerId);
  if (ownerId === targetUserId) throw new ApiError(400, "Transfer workspace ownership before leaving or removing the owner");
  const target = await prisma.workspaceMembership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });
  if (!target) throw new ApiError(404, "Workspace member not found");
  if (target.role === "OWNER") throw new ApiError(400, "Workspace ownership must be transferred before removing an owner");

  await prisma.$transaction(async (tx) => {
    // Preserve completed-task assignment history; unassign only unfinished tasks.
    await tx.task.updateMany({
      where: { workspaceId, assignedToId: targetUserId, status: { not: "DONE" } },
      data: { assignedToId: null },
    });
    await tx.projectManagerAssignment.deleteMany({ where: { workspaceId, userId: targetUserId } });
    await tx.projectMemberPermission.deleteMany({ where: { workspaceId, userId: targetUserId } });
    await tx.workspaceMembership.delete({
      where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    });
  });
  return { userId: targetUserId, workspaceId };
}

module.exports = { listMembers, getMember, transferOwnership, removeMember };
