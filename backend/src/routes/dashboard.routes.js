const router = require("express").Router();
const { protect } = require("../middleware/auth.middleware");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/dashboard.controller");
router.use(protect);
router.get("/me", asyncHandler(controller.personal));
router.get("/workspaces/:workspaceId/stats", asyncHandler(controller.workspace));
module.exports = router;
