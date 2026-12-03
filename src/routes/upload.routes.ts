import { Router } from 'express';
import { uploadImage, uploadVideo } from '../controllers/upload.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.post('/image', authenticateAdmin, uploadImage);
router.post('/video', authenticateAdmin, uploadVideo);

export default router;
