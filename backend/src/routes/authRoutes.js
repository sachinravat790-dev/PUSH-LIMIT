import { Router } from 'express';
import {
  handleGetMe,
  handleGoogleLogin,
  handleLogout,
  handlePasswordLogin,
  handleRefreshToken,
  handleResetPassword,
  handleSendOtp,
  handleVerifyOtp,
} from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';
import { authLimiter, otpLimiter, refreshLimiter } from '../middlewares/security.js';
import { validateBody } from '../middlewares/validate.js';
import {
  googleLoginSchema,
  loginPasswordSchema,
  resetPasswordSchema,
  sendOtpSchema,
  verifyOtpSchema,
} from '../validators/authValidator.js';

const router = Router();

router.post('/otp/send', otpLimiter, validateBody(sendOtpSchema), handleSendOtp);
router.post('/otp/verify', authLimiter, validateBody(verifyOtpSchema), handleVerifyOtp);
router.post('/login', authLimiter, validateBody(loginPasswordSchema), handlePasswordLogin);
router.post(
  '/forgot-password/reset',
  authLimiter,
  validateBody(resetPasswordSchema),
  handleResetPassword
);
router.post('/google', authLimiter, validateBody(googleLoginSchema), handleGoogleLogin);
router.post('/refresh', refreshLimiter, handleRefreshToken);
router.post('/logout', handleLogout);
router.get('/me', requireAuth, handleGetMe);

export default router;
