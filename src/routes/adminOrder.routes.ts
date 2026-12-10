import { Router } from 'express';
import { listAdminOrders, getAdminOrder, updateAdminOrderStatus } from '../controllers/order.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateAdmin);
router.get('/', listAdminOrders);
router.get('/:id', getAdminOrder);
router.patch('/:id/status', updateAdminOrderStatus);

export default router;
