import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  requestEmailChange,
  verifyEmailChange,
  requestPhoneChange,
  verifyPhoneChange,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '../controllers/userProfile.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import {
  otpRequestLimiter,
  otpVerifyLimiter,
} from '../middlewares/rateLimiter';
import { validate } from '../middlewares/validate';
import {
  updateProfileSchema,
  requestEmailChangeSchema,
  verifyEmailChangeSchema,
  requestPhoneChangeSchema,
  verifyPhoneChangeSchema,
  createAddressSchema,
  updateAddressSchema,
} from '../schemas/auth.schema';

const router = Router();

router.use(authenticateUser);

router.get('/me', getProfile);
router.patch('/me', validate(updateProfileSchema), updateProfile);

router.post(
  '/me/email/request-otp',
  otpRequestLimiter,
  validate(requestEmailChangeSchema),
  requestEmailChange
);
router.post(
  '/me/email/verify-otp',
  otpVerifyLimiter,
  validate(verifyEmailChangeSchema),
  verifyEmailChange
);

router.post(
  '/me/phone/request-otp',
  otpRequestLimiter,
  validate(requestPhoneChangeSchema),
  requestPhoneChange
);
router.post(
  '/me/phone/verify-otp',
  otpVerifyLimiter,
  validate(verifyPhoneChangeSchema),
  verifyPhoneChange
);

router.get('/me/addresses', listAddresses);
router.post('/me/addresses', validate(createAddressSchema), createAddress);
router.patch('/me/addresses/:id', validate(updateAddressSchema), updateAddress);
router.delete('/me/addresses/:id', deleteAddress);
router.post('/me/addresses/:id/default', setDefaultAddress);

export default router;
