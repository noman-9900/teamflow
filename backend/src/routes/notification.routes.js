const router = require("express").Router();
const { protect } = require("../middleware/auth.middleware");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/notification.controller");

router.use(protect);
router.get("/", asyncHandler(controller.list));
router.get("/unread-count", asyncHandler(controller.unreadCount));
router.patch("/read-all", asyncHandler(controller.markAllRead));
router.patch("/:notificationId/read", asyncHandler(controller.markRead));
router.delete("/:notificationId", asyncHandler(controller.remove));

module.exports = router;
