const express = require("express");

const router = express.Router({ mergeParams: true });

const projectController = require("../controllers/project.controller");

const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const asyncHandler = require("../utils/asyncHandler");

const {
  createProjectSchema,
  updateProjectSchema,
  assignManagerSchema,
} = require("../validations/project.validation");

router.use(protect);

// Create project
router.post(
  "/",
  validate(createProjectSchema),
  asyncHandler(projectController.createProject)
);

// Get workspace projects
router.get(
  "/",
  asyncHandler(projectController.getProjects)
);

// Project task progress summary for the dashboard
router.get("/progress", asyncHandler(projectController.getProjectProgress));

// List project managers
router.get(
  "/:projectId/managers",
  asyncHandler(projectController.listManagers)
);

// Assign project manager
router.post(
  "/:projectId/managers",
  validate(assignManagerSchema),
  asyncHandler(projectController.assignManager)
);

// Remove project manager
router.delete(
  "/:projectId/managers/:userId",
  asyncHandler(projectController.removeManager)
);

// Explicit project lifecycle operations
router.patch("/:projectId/complete", asyncHandler(projectController.completeProject));
router.patch("/:projectId/archive", asyncHandler(projectController.archiveProject));
router.patch("/:projectId/restore", asyncHandler(projectController.restoreProject));

router.delete("/:projectId", asyncHandler(projectController.deleteProject));

// Get project details
router.get(
  "/:projectId",
  asyncHandler(projectController.getProjectById)
);

// Update project
router.patch(
  "/:projectId",
  validate(updateProjectSchema),
  asyncHandler(projectController.updateProject)
);

module.exports = router;