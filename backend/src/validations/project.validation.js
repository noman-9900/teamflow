const { z } = require("zod");

const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).nullable().optional(),
});

const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    status: z.enum(["ACTIVE", "COMPLETED"]).optional(),
    isArchived: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

const assignManagerSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

// GET projects query validation
const projectQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  sortBy: z
    .enum(["name", "createdAt", "updatedAt"])
    .default("createdAt"),

  order: z.enum(["asc", "desc"]).default("desc"),

  status: z.enum(["ACTIVE", "COMPLETED"]).optional(),

  isArchived: z
    .preprocess((value) => {
      if (value === undefined) return false;
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    }, z.boolean())
    .default(false),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  assignManagerSchema,
  projectQuerySchema,
};