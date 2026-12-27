import { Router } from 'express';
import { getPaymentConfig, handlePaymentWebhook } from '../controllers/payment.controller';

const webhookRouter = Router();
webhookRouter.post('/webhook', handlePaymentWebhook);

const publicPaymentRouter = Router();
publicPaymentRouter.get('/config', getPaymentConfig);

export { webhookRouter, publicPaymentRouter };
