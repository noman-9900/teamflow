const express = require("express");

const router = express.Router();

const workspaceController = require("../controllers/workspace.controller");

const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const asyncHandler = require("../utils/asyncHandler");

const {
  createWorkspaceSchema,
  updateWorkspaceSchema,
} = require("../validations/workspace.validation");

// All workspace routes require authentication
router.use(protect);

// Create workspace
router.post(
  "/",
  validate(createWorkspaceSchema),
  asyncHandler(workspaceController.createWorkspace)
);

// Get user's workspaces
router.get(
  "/",
  asyncHandler(workspaceController.getWorkspaces)
);

// Get workspace details
router.get(
  "/:workspaceId",
  asyncHandler(workspaceController.getWorkspaceById)
);

// Update workspace
router.patch(
  "/:workspaceId",
  validate(updateWorkspaceSchema),
  asyncHandler(workspaceController.updateWorkspace)
);

// Delete workspace
router.delete(
  "/:workspaceId",
  asyncHandler(workspaceController.deleteWorkspace)
);

module.exports = router;