const { z } = require("zod");
exports.createCommentSchema = z.object({ content: z.string().trim().min(1).max(5000), mentionUserIds: z.array(z.string().min(1)).max(50).optional().default([]) });
exports.updateCommentSchema = z.object({ content: z.string().trim().min(1).max(5000) });
