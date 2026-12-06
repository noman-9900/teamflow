const { z } = require("zod");
exports.createInvitationSchema = z.object({ email: z.string().trim().email().max(254) });
exports.acceptInvitationSchema = z.object({ token: z.string().min(32).max(256) });
