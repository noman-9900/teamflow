const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");

const listForUser = async (userId) => {
  return prisma.notification.findMany({
    where: {
      userId,
      workspace: { memberships: { some: { userId } } },
    },
    include: {
      workspace: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
      task: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
};

const markRead = async (userId, notificationId) => {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
      workspace: { memberships: { some: { userId } } },
    },
    data: { isRead: true },
  });
  if (!result.count) throw new ApiError(404, "Notification not found");
  return { id: notificationId, isRead: true };
};

const markAllRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
      workspace: { memberships: { some: { userId } } },
    },
    data: { isRead: true },
  });
  return { updatedCount: result.count };
};

const unreadCount = async (userId) => prisma.notification.count({ where: { userId, isRead: false, workspace: { memberships: { some: { userId } } } } });
const remove = async (userId, notificationId) => {
  const result = await prisma.notification.deleteMany({ where: { id: notificationId, userId, workspace: { memberships: { some: { userId } } } } });
  if (!result.count) throw new ApiError(404, "Notification not found");
  return { deleted: true };
};
module.exports = { listForUser, markRead, markAllRead, unreadCount, remove };
