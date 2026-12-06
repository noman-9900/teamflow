const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const generateToken = (userId) => {
  const tokenId = crypto.randomUUID();

  const token = jwt.sign(
    {
      sub: userId,
      jti: tokenId,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );

  return { token, tokenId };
};

module.exports = generateToken;