import { Router } from 'express';
import {
  listAdminReviews,
  updateAdminReview,
} from '../controllers/review.controller';
import { authenticateAdmin } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { updateReviewSchema } from '../schemas/review.schema';

const router = Router();

router.use(authenticateAdmin);

router.get('/', listAdminReviews);
router.patch('/:id', validate(updateReviewSchema), updateAdminReview);

export default router;
