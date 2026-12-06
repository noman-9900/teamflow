const { z } = require("zod");
exports.preferenceSchema = z.object({ inAppEnabled: z.boolean().optional(), emailEnabled: z.boolean().optional() }).refine((v) => Object.keys(v).length > 0, "At least one preference must be provided");
