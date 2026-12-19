import { Router } from 'express';
import { subscribeNewsletter } from '../controllers/newsletter.controller';
import { validate } from '../middlewares/validate';
import { subscribeNewsletterSchema } from '../schemas/newsletter.schema';
import { newsletterLimiter } from '../middlewares/rateLimiter';

const router = Router();
router.post('/subscribe', newsletterLimiter, validate(subscribeNewsletterSchema), subscribeNewsletter);
export default router;
