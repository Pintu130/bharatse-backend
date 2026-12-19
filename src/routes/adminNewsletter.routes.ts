import { Router } from 'express';
import { deleteNewsletterSubscriber, listNewsletterSubscribers, sendNewsletter } from '../controllers/newsletter.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { sendNewsletterSchema } from '../schemas/newsletter.schema';

const router = Router();
router.use(authenticateAdmin);
router.get('/', listNewsletterSubscribers);
router.post('/send', validate(sendNewsletterSchema), sendNewsletter);
router.delete('/:id', deleteNewsletterSubscriber);
export default router;
