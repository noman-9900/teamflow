
const jwt = require("jsonwebtoken");

const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Please login first");
  }

  const token = authHeader.split(" ")[1];

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new ApiError(401, "Invalid or expired token");
  }

  const session = await prisma.userSession.findFirst({
    where: {
      tokenId: decoded.jti,
      userId: decoded.sub,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: true,
    },
  });

  if (!session) {
    throw new ApiError(401, "Session expired or revoked");
  }

  req.user = session.user;
  req.auth = {
    tokenId: session.tokenId,
  };

  next();
});

module.exports = { protect };
