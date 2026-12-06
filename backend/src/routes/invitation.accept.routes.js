const router = require("express").Router();
const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/invitation.controller");
const { acceptInvitationSchema } = require("../validations/invitation.validation");
router.post("/accept", protect, validate(acceptInvitationSchema), asyncHandler(controller.accept));
module.exports = router;
