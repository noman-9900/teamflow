const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
async function personal(userId) {
  const [workspaces, assigned, created, unreadNotifications] = await Promise.all([
    prisma.workspace.findMany({ where: { memberships: { some: { userId } } }, include: { _count: { select: { projects: true, memberships: true } } }, orderBy: { updatedAt: "desc" } }),
    prisma.task.count({ where: { assignedToId: userId, archivedAt: null, status: { not: "DONE" } } }),
    prisma.task.count({ where: { createdById: userId, archivedAt: null } }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return { workspaces, stats: { workspaceCount: workspaces.length, assignedOpenTasks: assigned, createdTasks: created, unreadNotifications } };
}
async function workspace(workspaceId, userId) {
  const membership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const [projects, tasks, members] = await Promise.all([
    prisma.project.findMany({ where: { workspaceId }, include: { _count: { select: { tasks: true } }, tasks: { where: { archivedAt: null }, select: { status: true } } }, orderBy: { updatedAt: "desc" } }),
    prisma.task.groupBy({ by: ["status"], where: { workspaceId, archivedAt: null }, _count: { _all: true } }),
    prisma.workspaceMembership.count({ where: { workspaceId } }),
  ]);
  const taskStats = Object.fromEntries(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"].map((status) => [status, tasks.find((row) => row.status === status)?._count._all || 0]));
  const totalTasks = Object.values(taskStats).reduce((a, b) => a + b, 0);
  return { projects: projects.map((project) => ({ ...project, progress: project.tasks.length ? Math.round(project.tasks.filter((task) => task.status === "DONE").length / project.tasks.length * 100) : 0 })), stats: { members, totalTasks, ...taskStats, completionRate: totalTasks ? Math.round(taskStats.DONE / totalTasks * 100) : 0 } };
}
module.exports = { personal, workspace };
