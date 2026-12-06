const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
async function list(workspaceId, userId, page = 1, limit = 20) {
  const membership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!membership) throw new ApiError(403, "You do not have access to this workspace");
  const where = { workspaceId };
  const [activities, total] = await prisma.$transaction([
    prisma.activity.findMany({ where, include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.activity.count({ where }),
  ]);
  return { activities, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
module.exports = { list };
