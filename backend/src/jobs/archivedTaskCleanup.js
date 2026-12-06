const fs = require("fs/promises");
const path = require("path");
const prisma = require("../config/prisma");

async function cleanupArchivedTasks(now = new Date()) {
  const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const tasks = await prisma.task.findMany({ where: { archivedAt: { lte: cutoff } }, include: { attachments: true } });
  let deleted = 0;
  for (const task of tasks) {
    await prisma.$transaction(async (tx) => {
      await tx.activity.create({ data: {
        workspaceId: task.workspaceId, projectId: task.projectId, userId: null,
        action: "permanently_deleted_after_retention", entityType: "TASK", entityId: task.id,
      } });
      await tx.task.delete({ where: { id: task.id } });
    });
    const uploadRoot = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
    for (const attachment of task.attachments) {
      const candidate = path.resolve(attachment.filePath);
      if (candidate.startsWith(`${uploadRoot}${path.sep}`)) await fs.unlink(candidate).catch(() => {});
    }
    deleted += 1;
  }
  return deleted;
}
module.exports = cleanupArchivedTasks;
