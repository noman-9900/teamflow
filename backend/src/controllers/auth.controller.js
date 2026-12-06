const authService = require("../services/auth.service");


const register = async (req, res) => {
  const result = await authService.register(req.body);

  res.status(201).json({
    success: true,
    message: result.emailSent
      ? "Account registered successfully. Confirmation email sent. Please login."
      : "Account registered successfully, but confirmation email could not be sent. Please login.",
    data: {
      user: result.user,
      emailSent: result.emailSent,
    },
  });
};


const login = async (req, res) => {
  const result = await authService.login(req.body);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

const logout = async (req, res) => {
  await authService.logout(req.auth.tokenId);

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

const getMe = async (req, res) => {
  const user = await authService.getMe(req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
};

const requestEmailVerification = async (req, res) => {
  const data = await authService.requestEmailVerification(req.user.id);
  res.status(200).json({ success: true, message: "Email verification instructions generated", data });
};
const verifyEmail = async (req, res) => {
  const user = await authService.verifyEmail(req.body.token);
  res.status(200).json({ success: true, message: "Email verified successfully", data: { user } });
};

const forgotPassword = async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  res.status(200).json({ success: true, message: "If an account exists for this email, password reset instructions have been sent." });
};

const resetPassword = async (req, res) => {
  await authService.resetPassword(req.body);
  res.status(200).json({ success: true, message: "Password updated successfully. Please log in again." });
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  requestEmailVerification,
  verifyEmail,
  forgotPassword,
  resetPassword,
};