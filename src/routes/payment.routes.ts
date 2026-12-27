import { Router } from 'express';
import { retryOrderPayment, verifyOrderPayment } from '../controllers/payment.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import { paymentVerifyLimiter } from '../middlewares/rateLimiter';

const router = Router();
router.use(authenticateUser);
router.post('/:id/verify-payment', paymentVerifyLimiter, verifyOrderPayment);
router.post('/:id/retry-payment', paymentVerifyLimiter, retryOrderPayment);

export default router;
