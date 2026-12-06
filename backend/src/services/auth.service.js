
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomUUID, randomBytes, createHash } = require("crypto");

const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const sendEmail = require("../utils/sendEmail");
const logger = require("../config/logger");

const getPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt,
});

const createSession = async (tx, user) => {
  const tokenId = randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";

  const token = jwt.sign(
    {},
    process.env.JWT_SECRET,
    {
      subject: user.id,
      jwtid: tokenId,
      expiresIn,
    }
  );

  const decoded = jwt.decode(token);

  await tx.userSession.create({
    data: {
      userId: user.id,
      tokenId,
      expiresAt: new Date(decoded.exp * 1000),
    },
  });

  return token;
};


const register = async ({ name, email, password }) => {
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
  });

  let emailSent = false;

  try {
    const delivery = await sendEmail({
      to: user.email,
      subject: "Welcome to TeamFlow!",
      text: `Hello ${user.name},

Your TeamFlow account has been successfully registered.

You can now log in using your email and password:
${process.env.CLIENT_URL || "http://localhost:5173"}/login

Thank you for joining TeamFlow!`,
    });

    emailSent = Boolean(delivery?.delivered);
  } catch (error) {
    logger.error("Registration confirmation email failed", { message: error.message });
  }

  return {
    user: getPublicUser(user),
    emailSent,
  };
};


const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = await prisma.$transaction(async (tx) => {
    return createSession(tx, user);
  });

  return {
    user: getPublicUser(user),
    token,
  };
};

const logout = async (tokenId) => {
  await prisma.userSession.updateMany({
    where: {
      tokenId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};


const requestEmailVerification = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(404, "User not found");
  if (user.emailVerifiedAt) throw new ApiError(400, "Email address is already verified");
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.emailActionToken.create({ data: { userId, tokenHash, type: "EMAIL_VERIFICATION", expiresAt } });
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const verificationUrl = `${clientUrl}/verify-email?token=${rawToken}`;
  const delivery = await sendEmail({ to: user.email, subject: "Verify your TeamFlow email", text: `Verify your email: ${verificationUrl}`, actionUrl: verificationUrl });
  return { email: user.email, expiresAt, ...(delivery.delivered ? {} : { verificationToken: rawToken, verificationUrl }) };
};

const verifyEmail = async (rawToken) => {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const record = await prisma.emailActionToken.findUnique({ where: { tokenHash } });
  if (!record || record.type !== "EMAIL_VERIFICATION" || record.usedAt) throw new ApiError(400, "Verification token is invalid or already used");
  if (record.expiresAt <= new Date()) throw new ApiError(400, "Verification token has expired");
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() }, select: { id: true, name: true, email: true, emailVerifiedAt: true } });
    await tx.emailActionToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    return user;
  });
};


const requestPasswordReset = async (email) => {
  const user = await prisma.user.findUnique({ where: { email } });
  // Always return the same response to avoid account enumeration.
  if (!user) {
    logger.warn("Password reset requested for an email with no matching account");
    return { accepted: true };
  }

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await prisma.$transaction([
    prisma.emailActionToken.updateMany({
      where: { userId: user.id, type: "PASSWORD_RESET", usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.emailActionToken.create({
      data: { userId: user.id, tokenHash, type: "PASSWORD_RESET", expiresAt },
    }),
  ]);

  const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${rawToken}`;
  try {
    const delivery = await sendEmail({
      to: user.email,
      subject: "Reset your TeamFlow password",
      text: `Hello ${user.name},\n\nUse the secure link below to choose a new password. This link expires in 30 minutes and can only be used once.\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      actionUrl: resetUrl,
    });
    if (delivery?.delivered) {
      logger.info("Password reset email sent", { userId: user.id, messageId: delivery.messageId });
    } else {
      logger.warn("Password reset email was not delivered", { userId: user.id });
    }
  } catch (error) {
    logger.error("Password reset email delivery failed", {
      userId: user.id,
      message: error.message,
      statusCode: error.statusCode || error.status,
    });
  }
  return { accepted: true, expiresAt };
};

const resetPassword = async ({ token, password }) => {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.emailActionToken.findUnique({ where: { tokenHash } });
  if (!record || record.type !== "PASSWORD_RESET" || record.usedAt) {
    throw new ApiError(400, "Password reset link is invalid or already used");
  }
  if (record.expiresAt <= new Date()) throw new ApiError(400, "Password reset link has expired");

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    await tx.emailActionToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    // Revoke every existing session after a password change.
    await tx.userSession.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
  });
  return { reset: true };
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  requestEmailVerification,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
};
