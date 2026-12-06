const { z } = require("zod");
const flags = { canCreateTasks: z.boolean().default(false), canAssignTasks: z.boolean().default(false) };
exports.grantPermissionSchema = z.object({ userId: z.string().min(1), ...flags });
exports.updatePermissionSchema = z.object({ canCreateTasks: z.boolean().optional(), canAssignTasks: z.boolean().optional() }).refine((v) => Object.keys(v).length > 0, "At least one permission is required");
