const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const { createInAppNotification, emailEnabled } = require("./notification.helper");
const sendEmail = require("../utils/sendEmail");
const logger = require("../config/logger");
async function access(workspaceId, projectId, userId) {
  const membership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId } });
  if (!project) throw new ApiError(404, "Project not found");
  if (project.isArchived) throw new ApiError(403, "Archived projects are read-only");
  const manager = await prisma.projectManagerAssignment.findUnique({ where: { projectId_userId: { projectId, userId } } });
  const permission = await prisma.projectMemberPermission.findUnique({ where: { projectId_userId: { projectId, userId } } });
  return { membership, project, isOwner: membership.role === "OWNER", isManager: Boolean(manager), permission };
}
async function requireManagerOrOwner(ctx) {
  if (!ctx.isOwner && !ctx.isManager) throw new ApiError(403, "Only workspace owners or project managers can perform this action");
}
async function getTask(workspaceId, projectId, taskId) {
  const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId, archivedAt: null }, include: { assignedTo: { select: { id: true, name: true, email: true } }, createdBy: { select: { id: true, name: true } } } });
  if (!task) throw new ApiError(404, "Task not found");
  return task;
}
async function validateAssignee(workspaceId, assignedToId) {
  if (!assignedToId) return;
  const row = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: assignedToId } } });
  if (!row) throw new ApiError(400, "Task assignee must be a member of this workspace");
}
async function create(workspaceId, projectId, userId, data) {
  const ctx = await access(workspaceId, projectId, userId);
  if (!ctx.isOwner && !ctx.isManager && !ctx.permission?.canCreateTasks) throw new ApiError(403, "You do not have permission to create tasks in this project");
  await validateAssignee(workspaceId, data.assignedToId);
  if (data.assignedToId && !ctx.isOwner && !ctx.isManager && !ctx.permission?.canAssignTasks) {
    throw new ApiError(403, "You do not have permission to assign tasks in this project");
  }
  const task = await prisma.$transaction(async (tx) => {
    const task = await tx.task.create({ data: { workspaceId, projectId, createdById: userId, ...data, dueDate: data.dueDate ? new Date(data.dueDate) : null }, include: { assignedTo: { select: { id: true, name: true, email: true } }, createdBy: { select: { id: true, name: true } } } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: "task_created", entityType: "TASK", entityId: task.id } });
    if (task.assignedToId && task.assignedToId !== userId) await createInAppNotification(tx, { userId: task.assignedToId, workspaceId, projectId, taskId: task.id, type: "TASK_ASSIGNED", message: `You were assigned to task "${task.title}".` });
    return task;
  });
  if (task.assignedTo && task.assignedToId !== userId) {
    try {
      if (await emailEnabled(prisma, task.assignedToId, "TASK_ASSIGNED")) await sendEmail({ to: task.assignedTo.email, subject: `You have been assigned: ${task.title}`, text: `You have been assigned to task "${task.title}" in TeamFlow.` });
    } catch (error) { logger.warn("Task assignment email could not be delivered", { taskId: task.id, message: error.message }); }
  }
  return task;
}
async function list(workspaceId, projectId, userId, query) {
  await access(workspaceId, projectId, userId);
  const { page, limit, search, status, priority, assignedToId, dueBefore, dueAfter, sortBy, order, includeArchived } = query;
  const where = { workspaceId, projectId, ...(includeArchived ? { archivedAt: { not: null } } : { archivedAt: null }) };
  if (search) where.OR = [{ title: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }];
  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (assignedToId) where.assignedToId = assignedToId;
  if (dueBefore || dueAfter) where.dueDate = { ...(dueBefore ? { lte: new Date(dueBefore) } : {}), ...(dueAfter ? { gte: new Date(dueAfter) } : {}) };
  const [tasks, total] = await prisma.$transaction([
    prisma.task.findMany({ where, include: { assignedTo: { select: { id: true, name: true, email: true } }, createdBy: { select: { id: true, name: true } }, _count: { select: { comments: true, attachments: true } } }, orderBy: [{ [sortBy]: order }, { id: "asc" }], skip: (page - 1) * limit, take: limit }),
    prisma.task.count({ where }),
  ]);
  return { tasks, pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 } };
}
async function detail(workspaceId, projectId, taskId, userId) {
  await access(workspaceId, projectId, userId);
  return getTask(workspaceId, projectId, taskId);
}
async function update(workspaceId, projectId, taskId, userId, data) {
  const ctx = await access(workspaceId, projectId, userId);
  const task = await getTask(workspaceId, projectId, taskId);
  await requireManagerOrOwner(ctx);
  if (Object.prototype.hasOwnProperty.call(data, "assignedToId")) await validateAssignee(workspaceId, data.assignedToId);
  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({ where: { id: task.id }, data: { ...data, dueDate: data.dueDate === undefined ? undefined : data.dueDate ? new Date(data.dueDate) : null }, include: { assignedTo: { select: { id: true, name: true, email: true } }, createdBy: { select: { id: true, name: true } } } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: "task_updated", entityType: "TASK", entityId: task.id } });
    return updated;
  });
}
async function updateStatus(workspaceId, projectId, taskId, userId, status) {
  const ctx = await access(workspaceId, projectId, userId);
  const task = await getTask(workspaceId, projectId, taskId);
  if (!ctx.isOwner && !ctx.isManager && task.assignedToId !== userId) throw new ApiError(403, "Only the assignee, project manager or workspace owner can update task status");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({ where: { id: task.id }, data: { status } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: `task_status_changed_to_${status.toLowerCase()}`, entityType: "TASK", entityId: task.id } });
    return updated;
  });
}
async function assign(workspaceId, projectId, taskId, userId, assignedToId) {
  const ctx = await access(workspaceId, projectId, userId);
  if (!ctx.isOwner && !ctx.isManager && !ctx.permission?.canAssignTasks) {
    throw new ApiError(403, "You do not have permission to assign tasks in this project");
  }
  const task = await getTask(workspaceId, projectId, taskId);
  await validateAssignee(workspaceId, assignedToId);
  const updated = await prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({ where: { id: task.id }, data: { assignedToId: assignedToId || null }, include: { assignedTo: { select: { id: true, name: true, email: true } } } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: assignedToId ? "task_assigned" : "task_unassigned", entityType: "TASK", entityId: task.id } });
    if (assignedToId && assignedToId !== userId) await createInAppNotification(tx, { userId: assignedToId, workspaceId, projectId, taskId: task.id, type: "TASK_ASSIGNED", message: `You were assigned to task "${task.title}".` });
    return updated;
  });
  if (updated.assignedTo && assignedToId !== userId) {
    try {
      if (await emailEnabled(prisma, assignedToId, "TASK_ASSIGNED")) await sendEmail({ to: updated.assignedTo.email, subject: `You have been assigned: ${task.title}`, text: `You have been assigned to task "${task.title}" in TeamFlow.` });
    } catch (error) { logger.warn("Task assignment email could not be delivered", { taskId: task.id, message: error.message }); }
  }
  return updated;
}
async function archive(workspaceId, projectId, taskId, userId) {
  const ctx = await access(workspaceId, projectId, userId);
  await requireManagerOrOwner(ctx);
  const task = await getTask(workspaceId, projectId, taskId);
  if (task.archivedAt) throw new ApiError(400, "Task is already archived");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({ where: { id: task.id }, data: { archivedAt: new Date() } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: "task_archived", entityType: "TASK", entityId: task.id } });
    return updated;
  });
}
async function restore(workspaceId, projectId, taskId, userId) {
  const membership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId } });
  if (!project) throw new ApiError(404, "Project not found");
  if (project.isArchived) throw new ApiError(403, "Archived projects are read-only");
  const manager = await prisma.projectManagerAssignment.findUnique({ where: { projectId_userId: { projectId, userId } } });
  if (membership.role !== "OWNER" && !manager) throw new ApiError(403, "Only workspace owners or project managers can restore tasks");
  const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId, archivedAt: { not: null } } });
  if (!task) throw new ApiError(404, "Archived task not found");
  const retentionDeadline = new Date(task.archivedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
  if (retentionDeadline <= new Date()) throw new ApiError(410, "The 30-day recovery period has expired");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({ where: { id: task.id }, data: { archivedAt: null } });
    await tx.activity.create({ data: { workspaceId, projectId, userId, action: "task_restored", entityType: "TASK", entityId: task.id } });
    return updated;
  });
}
module.exports = { create, list, detail, update, updateStatus, assign, archive, restore };
