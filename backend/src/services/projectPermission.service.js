const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
async function context(workspaceId, projectId, userId) {
  const membership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId } });
  if (!project) throw new ApiError(404, "Project not found");
  if (project.isArchived) throw new ApiError(403, "Archived projects are read-only");
  return { membership, project };
}
async function ownerContext(workspaceId, projectId, userId) {
  const ctx = await context(workspaceId, projectId, userId);
  if (ctx.membership.role !== "OWNER") throw new ApiError(403, "Only workspace owners can manage project permissions");
  return ctx;
}
async function list(workspaceId, projectId, userId) {
  await context(workspaceId, projectId, userId);
  return prisma.projectMemberPermission.findMany({ where: { workspaceId, projectId }, include: { user: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "asc" } });
}
async function grant(workspaceId, projectId, userId, targetUserId, data) {
  await ownerContext(workspaceId, projectId, userId);
  const targetMembership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: targetUserId } } });
  if (!targetMembership) throw new ApiError(400, "Project permissions can only be granted to workspace members");
  return prisma.projectMemberPermission.upsert({
    where: { projectId_userId: { projectId, userId: targetUserId } },
    create: { workspaceId, projectId, userId: targetUserId, ...data },
    update: data,
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}
async function update(workspaceId, projectId, userId, targetUserId, data) {
  await ownerContext(workspaceId, projectId, userId);
  const record = await prisma.projectMemberPermission.findUnique({ where: { projectId_userId: { projectId, userId: targetUserId } } });
  if (!record || record.workspaceId !== workspaceId) throw new ApiError(404, "Project permission record not found");
  return prisma.projectMemberPermission.update({ where: { projectId_userId: { projectId, userId: targetUserId } }, data, include: { user: { select: { id: true, name: true, email: true } } } });
}
async function revoke(workspaceId, projectId, userId, targetUserId) {
  await ownerContext(workspaceId, projectId, userId);
  const record = await prisma.projectMemberPermission.findUnique({ where: { projectId_userId: { projectId, userId: targetUserId } } });
  if (!record || record.workspaceId !== workspaceId) throw new ApiError(404, "Project permission record not found");
  await prisma.projectMemberPermission.delete({ where: { projectId_userId: { projectId, userId: targetUserId } } });
}
module.exports = { list, grant, update, revoke };
