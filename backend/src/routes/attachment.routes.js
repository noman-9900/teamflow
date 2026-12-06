const router = require("express").Router({ mergeParams: true });
const { protect } = require("../middleware/auth.middleware");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/attachment.controller");
router.use(protect);
router.get("/", asyncHandler(controller.list));
// Upload raw file bytes with Content-Type set to the file MIME type and ?fileName=...
router.post("/", require("express").raw({ type: ["image/*", "application/pdf", "text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/zip"], limit: "10mb" }), asyncHandler(controller.upload));
router.get("/:attachmentId", asyncHandler(controller.download));
router.delete("/:attachmentId", asyncHandler(controller.remove));
module.exports = router;
