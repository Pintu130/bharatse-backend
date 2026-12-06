import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { createCategory, deleteCategory, getCategory, listCategories, updateCategory, updateCategoryStatus } from '../controllers/category.controller';

const router = Router();
router.use(authenticateAdmin);

router.get('/', listCategories);
router.post('/', createCategory);
router.get('/:id', getCategory);
router.patch('/:id', updateCategory);
router.patch('/:id/status', updateCategoryStatus);
router.delete('/:id', deleteCategory);

export default router;
