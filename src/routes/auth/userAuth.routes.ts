import { Router } from 'express';
import {
  sendOtp,
  verifyOtp,
  sendSmsOtp,
  verifySmsOtp,
  googleAuth,
  refreshToken,
  getMe,
  logout,
} from '../../controllers/userAuth.controller';
import {
  otpRequestLimiter,
  otpVerifyLimiter,
  authGlobalLimiter,
} from '../../middlewares/rateLimiter';
import { authenticateUser } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate';
import {
  sendOtpSchema,
  verifyOtpSchema,
  sendSmsOtpSchema,
  verifySmsOtpSchema,
  googleAuthSchema,
  refreshTokenSchema,
} from '../../schemas/auth.schema';

const router = Router();

router.use(authGlobalLimiter);

router.post('/send-otp', otpRequestLimiter, validate(sendOtpSchema), sendOtp);
router.post('/verify-otp', otpVerifyLimiter, validate(verifyOtpSchema), verifyOtp);
router.post('/send-sms-otp', otpRequestLimiter, validate(sendSmsOtpSchema), sendSmsOtp);
router.post('/verify-sms-otp', otpVerifyLimiter, validate(verifySmsOtpSchema), verifySmsOtp);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.post('/refresh', validate(refreshTokenSchema), refreshToken);
router.get('/me', authenticateUser, getMe);
router.post('/logout', authenticateUser, logout);

export default router;
