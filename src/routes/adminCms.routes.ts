import { Router } from 'express';
import { listCmsPages, getCmsPage, updateCmsPage } from '../controllers/cms.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateAdmin);
router.get('/', listCmsPages);
router.get('/:slug', getCmsPage);
router.put('/:slug', updateCmsPage);

export default router;
