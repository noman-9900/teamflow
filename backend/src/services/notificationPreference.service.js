const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
async function list(userId) { return prisma.notificationPreference.findMany({ where: { userId }, orderBy: { eventType: "asc" } }); }
async function update(userId, eventType, data) {
  if (!eventType || eventType.length > 100) throw new ApiError(400, "Invalid notification event type");
  return prisma.notificationPreference.upsert({ where: { userId_eventType: { userId, eventType } }, create: { userId, eventType, ...data }, update: data });
}
module.exports = { list, update };
