const { z } = require("zod");
exports.updateProfileSchema = z.object({ name: z.string().trim().min(2).max(80) });
exports.deleteAccountSchema = z.object({ password: z.string().min(1) });
exports.changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(100),
});
exports.requestEmailChangeSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
});
exports.confirmEmailChangeSchema = z.object({
  token: z.string().min(32).max(256),
});
