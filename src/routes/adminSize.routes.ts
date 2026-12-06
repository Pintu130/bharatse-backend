import { Router } from 'express';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { createSize, deleteSize, getSize, listSizes, updateSize, updateSizeStatus } from '../controllers/size.controller';

const router = Router();
router.use(authenticateAdmin);

router.get('/', listSizes);
router.post('/', createSize);
router.get('/:id', getSize);
router.patch('/:id', updateSize);
router.patch('/:id/status', updateSizeStatus);
router.delete('/:id', deleteSize);

export default router;
