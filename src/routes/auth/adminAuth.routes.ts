import { Router } from 'express';
import {
  adminLogin,
  getAdminProfile,
  adminRefreshToken,
  changeAdminPassword,
} from '../../controllers/adminAuth.controller';
import { adminLoginLimiter } from '../../middlewares/rateLimiter';
import { authenticateAdmin } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate';
import {
  adminLoginSchema,
  adminChangePasswordSchema,
  refreshTokenSchema,
} from '../../schemas/auth.schema';

const router = Router();

router.post('/login', adminLoginLimiter, validate(adminLoginSchema), adminLogin);
router.post('/refresh', validate(refreshTokenSchema), adminRefreshToken);
router.get('/me', authenticateAdmin, getAdminProfile);
router.post(
  '/change-password',
  authenticateAdmin,
  validate(adminChangePasswordSchema),
  changeAdminPassword
);

export default router;
