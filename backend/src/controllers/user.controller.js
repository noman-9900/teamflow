const service = require("../services/user.service");
exports.getMe = async (req, res) => res.json({ success: true, data: { user: await service.getProfile(req.user.id) } });
exports.updateMe = async (req, res) => res.json({ success: true, message: "Profile updated successfully", data: { user: await service.updateProfile(req.user.id, req.body) } });
exports.changePassword = async (req, res) => {
  await service.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword, req.auth?.tokenId);
  res.json({ success: true, message: "Password updated successfully. Other sessions have been signed out." });
};
exports.requestEmailChange = async (req, res) => {
  const data = await service.requestEmailChange(req.user.id, req.body.email);
  res.json({ success: true, message: "Confirmation email sent to your new address.", data });
};
exports.confirmEmailChange = async (req, res) => {
  const user = await service.confirmEmailChange(req.body.token);
  res.json({ success: true, message: "Email address updated successfully.", data: { user } });
};
exports.deleteMe = async (req, res) => { await service.deleteAccount(req.user.id, req.body.password); res.json({ success: true, message: "Account deleted and historical records anonymized" }); };
