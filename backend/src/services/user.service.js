const bcrypt = require("bcryptjs");
const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const { randomBytes, createHash } = require("crypto");
const sendEmail = require("../utils/sendEmail");
const logger = require("../config/logger");
const fs = require("fs/promises");
async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true, updatedAt: true } });
  if (!user) throw new ApiError(404, "User not found");
  return user;
}
async function updateProfile(userId, data) {
  return prisma.user.update({ where: { id: userId }, data: { name: data.name }, select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true, updatedAt: true } });
}
async function deleteAccount(userId, password) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(401, "Password confirmation failed");
  const owned = await prisma.workspaceMembership.findMany({ where: { userId, role: "OWNER" }, include: { workspace: { include: { memberships: { where: { userId: { not: userId } }, orderBy: { joinedAt: "asc" } } } } } });
  const workspacesToDelete = owned.filter((membership) => membership.workspace.memberships.length === 0).map((membership) => membership.workspaceId);
  const attachmentsToDelete = workspacesToDelete.length
    ? await prisma.taskAttachment.findMany({ where: { task: { workspaceId: { in: workspacesToDelete } } }, select: { filePath: true } })
    : [];

  await prisma.$transaction(async (tx) => {
    for (const membership of owned) {
      const successor = membership.workspace.memberships[0];

      if (successor) {
        await tx.workspaceMembership.update({
          where: { workspaceId_userId: { workspaceId: membership.workspaceId, userId: successor.userId } },
          data: { role: "OWNER" },
        });
      } else {
        // A workspace with no remaining members belongs to the deleting account.
        // Remove it and its dependent records in the same transaction.
        await tx.workspace.delete({ where: { id: membership.workspaceId } });
      }
    }
    // Anonymize historical references before deleting the user and cascading credentials/sessions.
    await tx.comment.updateMany({ where: { authorId: userId }, data: { authorId: null } });
    await tx.activity.updateMany({ where: { userId }, data: { userId: null } });
    await tx.task.updateMany({ where: { createdById: userId }, data: { createdById: null } });
    await tx.task.updateMany({ where: { assignedToId: userId }, data: { assignedToId: null } });
    await tx.taskAttachment.updateMany({ where: { uploadedById: userId }, data: { uploadedById: null } });
    await tx.workspaceInvitation.updateMany({ where: { invitedById: userId }, data: { invitedById: null } });
    await tx.workspaceInvitation.updateMany({ where: { acceptedById: userId }, data: { acceptedById: null } });
    await tx.user.delete({ where: { id: userId } });
  });

  // Database cascades remove attachment metadata; remove the matching stored
  // files only after the transaction commits successfully.
  await Promise.all(attachmentsToDelete.map(({ filePath }) => fs.unlink(filePath).catch((error) => {
    logger.warn("Could not remove an attachment while deleting an owned workspace", { filePath, message: error.message });
  })));

  return { deleted: true };
}

async function changePassword(userId, currentPassword, newPassword, currentTokenId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(400, "Current password is incorrect");
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.userSession.updateMany({
      where: { userId, revokedAt: null, ...(currentTokenId ? { tokenId: { not: currentTokenId } } : {}) },
      data: { revokedAt: new Date() },
    }),
  ]);
  return { updated: true };
}

async function requestEmailChange(userId, email) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(404, "User not found");
  if (user.email.toLowerCase() === email.toLowerCase()) throw new ApiError(400, "This is already your current email address");
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ApiError(409, "This email address is already in use");

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await prisma.emailActionToken.updateMany({
    where: { userId, type: "EMAIL_CHANGE", usedAt: null },
    data: { usedAt: new Date() },
  });
  await prisma.emailActionToken.create({
    data: { userId, tokenHash, type: "EMAIL_CHANGE", pendingEmail: email, expiresAt },
  });
  const confirmUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/email-change/confirm?token=${rawToken}`;
  try {
    const delivery = await sendEmail({
      to: email,
      subject: "Confirm your new TeamFlow email",
      text: `Hello ${user.name},\n\nConfirm your new email address using this secure link. The link expires in 30 minutes:\n${confirmUrl}`,
      actionUrl: confirmUrl,
    });
    if (!delivery?.delivered) {
      throw new ApiError(502, "Email provider did not deliver the confirmation message");
    }
  } catch (error) {
    logger.error("Email change confirmation delivery failed", { userId, message: error.message });
    throw new ApiError(502, "Could not send the confirmation email. Check your email provider settings and try again.");
  }
  return { sent: true, email };
}

async function confirmEmailChange(token) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.emailActionToken.findUnique({ where: { tokenHash } });
  if (!record || record.type !== "EMAIL_CHANGE" || record.usedAt || !record.pendingEmail) {
    throw new ApiError(400, "Email confirmation link is invalid or already used");
  }
  if (record.expiresAt <= new Date()) throw new ApiError(400, "Email confirmation link has expired");
  const conflict = await prisma.user.findUnique({ where: { email: record.pendingEmail } });
  if (conflict) throw new ApiError(409, "This email address is already in use");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: record.userId },
      data: { email: record.pendingEmail, emailVerifiedAt: new Date() },
      select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true, updatedAt: true },
    });
    await tx.emailActionToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    return updated;
  });
}

module.exports = { getProfile, updateProfile, deleteAccount, changePassword, requestEmailChange, confirmEmailChange };
