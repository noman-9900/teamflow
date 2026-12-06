const router = require("express").Router();
const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/user.controller");
const schemas = require("../validations/user.validation");

// Public confirmation endpoint: the one-time token proves access to the new email inbox.
router.post("/email-change/confirm", validate(schemas.confirmEmailChangeSchema), asyncHandler(controller.confirmEmailChange));
router.use(protect);
router.get("/me", asyncHandler(controller.getMe));
router.patch("/me", validate(schemas.updateProfileSchema), asyncHandler(controller.updateMe));
router.post("/me/password", validate(schemas.changePasswordSchema), asyncHandler(controller.changePassword));
router.post("/me/email-change", validate(schemas.requestEmailChangeSchema), asyncHandler(controller.requestEmailChange));
router.delete("/me", validate(schemas.deleteAccountSchema), asyncHandler(controller.deleteMe));
module.exports = router;
