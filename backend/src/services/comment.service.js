const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const { createInAppNotification, emailEnabled } = require("./notification.helper");
const sendEmail = require("../utils/sendEmail");
const logger = require("../config/logger");

async function ensureTaskAccess(taskId, userId) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: true, workspace: { include: { memberships: { where: { userId } } } } } });
  if (!task) throw new ApiError(404, "Task not found");
  if (!task.workspace.memberships.length) throw new ApiError(403, "You do not have access to this task");
  if (task.project.isArchived) throw new ApiError(403, "Archived projects are read-only");
  return task;
}
async function list(taskId, userId) {
  await ensureTaskAccess(taskId, userId);
  return prisma.comment.findMany({ where: { taskId, deletedAt: null }, include: { author: { select: { id: true, name: true } }, mentions: { include: { user: { select: { id: true, name: true } } } } }, orderBy: { createdAt: "asc" } });
}
async function create(taskId, userId, content, mentionUserIds = []) {
  const task = await ensureTaskAccess(taskId, userId);
  const uniqueIds = [...new Set(mentionUserIds)].filter((id) => id !== userId);
  if (uniqueIds.length) {
    const members = await prisma.workspaceMembership.count({ where: { workspaceId: task.workspaceId, userId: { in: uniqueIds } } });
    if (members !== uniqueIds.length) throw new ApiError(400, "Every mentioned user must be a workspace member");
  }
  const comment = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({ data: { taskId, authorId: userId, content, mentions: { create: uniqueIds.map((id) => ({ userId: id })) } }, include: { author: { select: { id: true, name: true } }, mentions: true } });
    await tx.activity.create({ data: { workspaceId: task.workspaceId, projectId: task.projectId, userId, action: "comment_created", entityType: "COMMENT", entityId: comment.id } });
    if (uniqueIds.length) for (const id of uniqueIds) await createInAppNotification(tx, { userId: id, workspaceId: task.workspaceId, projectId: task.projectId, taskId, type: "COMMENT_MENTION", message: `You were mentioned in a comment on "${task.title}".` });
    return comment;
  });
  if (uniqueIds.length) {
    const mentionedUsers = await prisma.user.findMany({ where: { id: { in: uniqueIds } }, select: { id: true, name: true, email: true } });
    for (const mentioned of mentionedUsers) {
      try {
        if (await emailEnabled(prisma, mentioned.id, "COMMENT_MENTION")) await sendEmail({ to: mentioned.email, subject: "You were mentioned in TeamFlow", text: `Hello ${mentioned.name}, you were mentioned in a comment on task "${task.title}".` });
      } catch (error) { logger.warn("Mention email could not be delivered", { userId: mentioned.id, message: error.message }); }
    }
  }
  return comment;
}
async function update(commentId, userId, content) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId }, include: { task: { include: { project: true, workspace: { include: { memberships: { where: { userId } } } } } } } });
  if (!comment || comment.deletedAt) throw new ApiError(404, "Comment not found");
  if (!comment.task.workspace.memberships.length) throw new ApiError(403, "You do not have access to this comment");
  if (comment.authorId !== userId) throw new ApiError(403, "Only the comment author can edit this comment");
  if (comment.task.project.isArchived) throw new ApiError(403, "Archived projects are read-only");
  return prisma.comment.update({ where: { id: commentId }, data: { content, editedAt: new Date() } });
}
async function remove(commentId, userId) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId }, include: { task: { include: { workspace: { include: { memberships: { where: { userId } } } } } } } });
  if (!comment || comment.deletedAt) throw new ApiError(404, "Comment not found");
  if (!comment.task.workspace.memberships.length) throw new ApiError(403, "You do not have access to this comment");
  if (comment.authorId !== userId) throw new ApiError(403, "Only the comment author can delete this comment");
  await prisma.comment.update({ where: { id: commentId }, data: { deletedAt: new Date(), content: "[deleted]" } });
  return { deleted: true };
}
module.exports = { list, create, update, remove };
