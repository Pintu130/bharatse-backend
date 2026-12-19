import { Router } from 'express';
import { createContactEnquiry } from '../controllers/contactEnquiry.controller';
import { validate } from '../middlewares/validate';
import { createContactEnquirySchema } from '../schemas/contactEnquiry.schema';

const router = Router();
router.post('/', validate(createContactEnquirySchema), createContactEnquiry);
export default router;
