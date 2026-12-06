const { z } = require("zod");
exports.transferOwnershipSchema = z.object({ role: z.literal("OWNER") });
