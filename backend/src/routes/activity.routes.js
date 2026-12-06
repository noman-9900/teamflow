const router = require("express").Router({ mergeParams: true });
const { protect } = require("../middleware/auth.middleware");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/activity.controller");
router.use(protect);
router.get("/", asyncHandler(controller.list));
module.exports = router;
