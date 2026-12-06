import { Router } from 'express';
import { listProducts, getProductBySlug } from '../controllers/product.controller';
import { listCategories } from '../controllers/category.controller';

const router = Router();

router.get('/', listProducts);
router.get('/slug/:slug', getProductBySlug);

export default router;
