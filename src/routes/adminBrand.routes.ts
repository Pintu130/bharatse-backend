import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { createBrand, deleteBrand, getBrand, listBrands, updateBrand, updateBrandStatus } from '../controllers/brand.controller';

const router = Router();
router.use(authenticateAdmin);

router.get('/', listBrands);
router.post('/', createBrand);
router.get('/:id', getBrand);
router.patch('/:id', updateBrand);
router.patch('/:id/status', updateBrandStatus);
router.delete('/:id', deleteBrand);

export default router;
