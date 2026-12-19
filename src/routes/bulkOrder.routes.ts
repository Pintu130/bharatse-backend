import { Router } from 'express';
import { createBulkOrderEnquiry } from '../controllers/bulkOrder.controller';
import { validate } from '../middlewares/validate';
import { createBulkOrderEnquirySchema } from '../schemas/bulkOrder.schema';

const router = Router();
router.post('/', validate(createBulkOrderEnquirySchema), createBulkOrderEnquiry);
export default router;
