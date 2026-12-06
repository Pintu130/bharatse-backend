import { Router } from 'express';
import { listCategories, getCategoryBySlug } from '../controllers/category.controller';

const router = Router();
router.get('/', listCategories);
router.get('/slug/:slug', getCategoryBySlug);
export default router;

