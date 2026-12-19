import { Router } from 'express';
import { listBulkOrderEnquiries } from '../controllers/bulkOrder.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateAdmin);
router.get('/', listBulkOrderEnquiries);
export default router;
