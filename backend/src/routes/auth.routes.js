const express = require("express");

const authController = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const asyncHandler = require("../utils/asyncHandler");

const {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validations/auth.validation");

const router = express.Router();

router.post(
  "/register",
  validate(registerSchema),
  asyncHandler(authController.register)
);

router.post("/forgot-password", validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post("/reset-password", validate(resetPasswordSchema), asyncHandler(authController.resetPassword));

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(authController.login)
);

router.post(
  "/email-verification/request",
  protect,
  asyncHandler(authController.requestEmailVerification)
);

router.post(
  "/email-verification/verify",
  validate(verifyEmailSchema),
  asyncHandler(authController.verifyEmail)
);

router.post(
  "/logout",
  protect,
  asyncHandler(authController.logout)
);

router.get(
  "/me",
  protect,
  asyncHandler(authController.getMe)
);

module.exports = router;