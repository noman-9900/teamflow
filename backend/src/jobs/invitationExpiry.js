const prisma = require("../config/prisma");

async function expireInvitations(now = new Date()) {
  const result = await prisma.workspaceInvitation.updateMany({
    where: { status: "PENDING", expiresAt: { lte: now } },
    data: { status: "EXPIRED" },
  });
  return result.count;
}
module.exports = expireInvitations;
