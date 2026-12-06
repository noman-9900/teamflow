const sendEmail = require("../utils/sendEmail");

const sendRegistrationEmail = async (user) => sendEmail({
  to: user.email,
  subject: "Welcome to TeamFlow!",
  text: `Welcome to TeamFlow, ${user.name}! Your account has been registered successfully. Sign in at ${process.env.CLIENT_URL || "http://localhost:5173"}/login.`,
  actionUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/login`,
});

module.exports = { sendRegistrationEmail };
