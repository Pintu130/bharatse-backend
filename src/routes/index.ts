import { Router } from 'express';
import userAuthRoutes from './auth/userAuth.routes';
import adminAuthRoutes from './auth/adminAuth.routes';
import userProfileRoutes from './userProfile.routes';
import adminCustomerRoutes from './adminCustomer.routes';
import uploadRoutes from './upload.routes';
import { ApiResponse } from '../utils/ApiResponse';

const router = Router();

router.get('/health', (_req, res) => {
  res.json(new ApiResponse(200, 'Server is healthy', { uptime: process.uptime() }));
});

router.use('/auth', userAuthRoutes);
router.use('/admin/auth', adminAuthRoutes);
router.use('/users', userProfileRoutes);
router.use('/admin/customers', adminCustomerRoutes);
router.use('/upload', uploadRoutes);

export default router;
