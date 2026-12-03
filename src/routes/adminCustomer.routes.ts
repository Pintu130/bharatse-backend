import { Router } from 'express';
import {
  listCustomers,
  getCustomer,
  updateCustomerStatus,
  deleteCustomer,
} from '../controllers/adminCustomers.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateAdmin);

router.get('/', listCustomers);
router.get('/:id', getCustomer);
router.patch('/:id/status', updateCustomerStatus);
router.delete('/:id', deleteCustomer);

export default router;
