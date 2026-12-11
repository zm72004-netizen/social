import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.middleware";
import { validate } from "../../common/middleware/validation.middleware";
import { asyncHandler } from "../../common/utilities/async-handler";
import { authService } from "./auth.service";
import {
    confirmEmailSchema,
    emailOnlySchema,
    googleSchema,
    loginSchema,
    refreshSchema,
    resetPasswordSchema,
    signupSchema,
} from "./auth.validation";

const router = Router();

router.post("/signup", validate({ body: signupSchema }), asyncHandler(authService.signup));
router.post("/confirm-email", validate({ body: confirmEmailSchema }), asyncHandler(authService.confirmEmail));
router.post("/resend-otp", validate({ body: emailOnlySchema }), asyncHandler(authService.resendOtp));
router.post("/login", validate({ body: loginSchema }), asyncHandler(authService.login));
router.post("/refresh-token", validate({ body: refreshSchema }), asyncHandler(authService.refreshToken));
router.post("/logout", validate({ body: refreshSchema }), asyncHandler(authService.logout));
router.post("/logout-all", authenticate, asyncHandler(authService.logoutAll));
router.post("/forgot-password", validate({ body: emailOnlySchema }), asyncHandler(authService.forgotPassword));
router.post("/reset-password", validate({ body: resetPasswordSchema }), asyncHandler(authService.resetPassword));
router.post("/google", validate({ body: googleSchema }), asyncHandler(authService.googleLogin));

export default router;
