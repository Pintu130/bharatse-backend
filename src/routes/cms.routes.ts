import { Router } from 'express';
import { getCmsPage } from '../controllers/cms.controller';

const router = Router();
router.get('/:slug', getCmsPage);

export default router;
