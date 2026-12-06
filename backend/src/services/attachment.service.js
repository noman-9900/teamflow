const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");
const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf", "text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/zip"]);
const root = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
async function accessibleTask(taskId, userId) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: true, workspace: { include: { memberships: { where: { userId } } } } } });
  if (!task) throw new ApiError(404, "Task not found");
  if (!task.workspace.memberships.length) throw new ApiError(403, "You do not have access to this task");
  if (task.project.isArchived) throw new ApiError(403, "Archived projects are read-only");
  return task;
}
async function upload(taskId, userId, buffer, name, mime) {
  const task = await accessibleTask(taskId, userId);
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new ApiError(400, "Attachment file is required");
  if (buffer.length > MAX_SIZE) throw new ApiError(413, "Attachment size must not exceed 10 MB");
  if (!ALLOWED.has(mime)) throw new ApiError(400, "This attachment file type is not allowed");
  const safeName = path.basename(String(name || "attachment")).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 150);
  await fs.mkdir(root, { recursive: true });
  const storedName = `${randomUUID()}-${safeName}`;
  const filePath = path.join(root, storedName);
  await fs.writeFile(filePath, buffer, { flag: "wx" });
  try {
    return await prisma.taskAttachment.create({ data: { taskId, uploadedById: userId, fileName: safeName, fileType: mime, fileSize: buffer.length, filePath } });
  } catch (error) { await fs.unlink(filePath).catch(() => {}); throw error; }
}
async function list(taskId, userId) { await accessibleTask(taskId, userId); return prisma.taskAttachment.findMany({ where: { taskId }, orderBy: { createdAt: "desc" } }); }
async function get(attachmentId, userId) {
  const attachment = await prisma.taskAttachment.findUnique({ where: { id: attachmentId }, include: { task: { include: { workspace: { include: { memberships: { where: { userId } } } } } } } });
  if (!attachment) throw new ApiError(404, "Attachment not found");
  if (!attachment.task.workspace.memberships.length) throw new ApiError(403, "You do not have access to this attachment");
  const buffer = await fs.readFile(attachment.filePath).catch(() => null);
  if (!buffer) throw new ApiError(404, "Attachment file is missing");
  return { attachment, buffer };
}
async function remove(attachmentId, userId) {
  const { attachment } = await get(attachmentId, userId);
  if (attachment.uploadedById !== userId) {
    const owner = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId: attachment.task.workspaceId, userId } } });
    if (owner?.role !== "OWNER") throw new ApiError(403, "Only the uploader or workspace owner can delete this attachment");
  }
  await prisma.taskAttachment.delete({ where: { id: attachmentId } });
  await fs.unlink(attachment.filePath).catch(() => {});
  return { deleted: true };
}
module.exports = { upload, list, get, remove, MAX_SIZE, ALLOWED };
