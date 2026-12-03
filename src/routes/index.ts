import { Router } from 'express';
import userAuthRoutes from './auth/userAuth.routes';
import adminAuthRoutes from './auth/adminAuth.routes';
import uploadRoutes from './upload.routes';
import { ApiResponse } from '../utils/ApiResponse';

const router = Router();

router.get('/health', (_req, res) => {
  res.json(new ApiResponse(200, 'Server is healthy', { uptime: process.uptime() }));
});

router.use('/auth', userAuthRoutes);
router.use('/admin/auth', adminAuthRoutes);
router.use('/upload', uploadRoutes);

export default router;
