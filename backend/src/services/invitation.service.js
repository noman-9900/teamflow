const crypto = require("crypto");
const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const sendEmail = require("../utils/sendEmail");
const EXPIRY_DAYS = 7;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const expiryDate = () => new Date(Date.now() + EXPIRY_DAYS * 24 * 60 * 60 * 1000);
async function membership(workspaceId, userId) {
  const row = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!row) throw new ApiError(403, "You do not have access to this workspace");
  return row;
}
async function ownerOrManager(workspaceId, userId) {
  const row = await membership(workspaceId, userId);
  if (row.role === "OWNER") return row;
  throw new ApiError(403, "Only workspace owners can manage invitations");
}
async function create(workspaceId, userId, email) {
  await ownerOrManager(workspaceId, userId);
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existingUser) {
    const existingMembership = await prisma.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: existingUser.id } } });
    if (existingMembership) throw new ApiError(409, "This user is already a workspace member");
  }
  const pending = await prisma.workspaceInvitation.findFirst({ where: { workspaceId, email: normalizedEmail, status: "PENDING", expiresAt: { gt: new Date() } } });
  if (pending) throw new ApiError(409, "A pending invitation already exists for this email");
  const token = crypto.randomBytes(32).toString("hex");
  const invitation = await prisma.workspaceInvitation.create({
    data: { workspaceId, invitedById: userId, email: normalizedEmail, tokenHash: hashToken(token), expiresAt: expiryDate() },
    select: { id: true, workspaceId: true, email: true, status: true, expiresAt: true, createdAt: true },
  });
  const acceptanceUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/invitations/accept?token=${token}`;
  let delivery;
  try {
    delivery = await sendEmail({ to: normalizedEmail, subject: "You are invited to TeamFlow", text: `Accept your TeamFlow workspace invitation: ${acceptanceUrl}`, actionUrl: acceptanceUrl });
  } catch (error) {
    await prisma.workspaceInvitation.delete({ where: { id: invitation.id } });
    throw error;
  }
  // Local development can use the one-time token manually when no email provider is configured.
  return { invitation, ...(delivery.delivered ? {} : { invitationToken: token, acceptanceUrl }) };
}
async function list(workspaceId, userId) {
  await ownerOrManager(workspaceId, userId);
  await prisma.workspaceInvitation.updateMany({ where: { workspaceId, status: "PENDING", expiresAt: { lte: new Date() } }, data: { status: "EXPIRED" } });
  return prisma.workspaceInvitation.findMany({ where: { workspaceId }, select: { id: true, email: true, status: true, expiresAt: true, acceptedAt: true, createdAt: true, invitedBy: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "desc" } });
}
async function get(workspaceId, userId, invitationId) {
  await membership(workspaceId, userId);
  const item = await prisma.workspaceInvitation.findFirst({ where: { id: invitationId, workspaceId }, select: { id: true, email: true, status: true, expiresAt: true, acceptedAt: true, createdAt: true } });
  if (!item) throw new ApiError(404, "Invitation not found");
  return item;
}
async function resend(workspaceId, userId, invitationId) {
  await ownerOrManager(workspaceId, userId);
  const item = await prisma.workspaceInvitation.findFirst({ where: { id: invitationId, workspaceId } });
  if (!item) throw new ApiError(404, "Invitation not found");
  if (item.status !== "PENDING") throw new ApiError(400, "Only pending invitations can be resent");
  const token = crypto.randomBytes(32).toString("hex");
  if (item.expiresAt <= new Date()) {
    await prisma.workspaceInvitation.update({ where: { id: invitationId }, data: { status: "EXPIRED" } });
    throw new ApiError(400, "Invitation has expired; create a new invitation");
  }
  const nextExpiry = expiryDate();
  const acceptanceUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/invitations/accept?token=${token}`;
  const delivery = await sendEmail({ to: item.email, subject: "Your TeamFlow invitation was renewed", text: `Your invitation expires in seven days. Accept it here: ${acceptanceUrl}`, actionUrl: acceptanceUrl });
  const invitation = await prisma.workspaceInvitation.update({ where: { id: invitationId }, data: { tokenHash: hashToken(token), expiresAt: nextExpiry }, select: { id: true, email: true, status: true, expiresAt: true, createdAt: true } });
  return { invitation, ...(delivery.delivered ? {} : { invitationToken: token, acceptanceUrl }) };
}
async function revoke(workspaceId, userId, invitationId) {
  await ownerOrManager(workspaceId, userId);
  const item = await prisma.workspaceInvitation.findFirst({ where: { id: invitationId, workspaceId } });
  if (!item) throw new ApiError(404, "Invitation not found");
  if (item.status !== "PENDING") throw new ApiError(400, "Only pending invitations can be revoked");
  await prisma.workspaceInvitation.update({ where: { id: invitationId }, data: { status: "REVOKED" } });
}
async function accept(userId, token) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, emailVerifiedAt: true } });
  if (!user) throw new ApiError(404, "User not found");
  if (!user.emailVerifiedAt) throw new ApiError(403, "Verify your email before accepting an invitation");
  const item = await prisma.workspaceInvitation.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!item) throw new ApiError(404, "Invitation is invalid");
  if (item.status !== "PENDING") throw new ApiError(400, "Invitation is no longer pending");
  if (item.expiresAt <= new Date()) {
    await prisma.workspaceInvitation.update({ where: { id: item.id }, data: { status: "EXPIRED" } });
    throw new ApiError(400, "Invitation has expired");
  }
  if (item.email.toLowerCase() !== user.email.toLowerCase()) throw new ApiError(403, "Invitation email does not match your account");
  return prisma.$transaction(async (tx) => {
    const existing = await tx.workspaceMembership.findUnique({ where: { workspaceId_userId: { workspaceId: item.workspaceId, userId } } });
    if (existing) throw new ApiError(409, "You are already a workspace member");
    const joined = await tx.workspaceMembership.create({ data: { workspaceId: item.workspaceId, userId, role: "MEMBER" } });
    await tx.workspaceInvitation.update({ where: { id: item.id }, data: { status: "ACCEPTED", acceptedById: userId, acceptedAt: new Date() } });
    return joined;
  });
}
module.exports = { create, list, get, resend, revoke, accept };
