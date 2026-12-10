import { Router } from 'express';
import { createOrder, listMyOrders, getMyOrder, cancelMyOrder } from '../controllers/order.controller';
import { authenticateUser } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateUser);
router.post('/', createOrder);
router.get('/', listMyOrders);
router.get('/:id', getMyOrder);
router.post('/:id/cancel', cancelMyOrder);

export default router;
