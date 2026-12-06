import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { createProduct, deleteProduct, getProduct, listProducts, updateProduct, updateProductStatus } from '../controllers/product.controller';

const router = Router();
router.use(authenticateAdmin);

router.get('/', listProducts);
router.post('/', createProduct);
router.get('/:id', getProduct);
router.patch('/:id', updateProduct);
router.patch('/:id/status', updateProductStatus);
router.delete('/:id', deleteProduct);

export default router;
