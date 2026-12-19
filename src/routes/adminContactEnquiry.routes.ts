import { Router } from 'express';
import { listContactEnquiries } from '../controllers/contactEnquiry.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateAdmin);
router.get('/', listContactEnquiries);
export default router;
