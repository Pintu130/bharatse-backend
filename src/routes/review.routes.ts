import { Router } from 'express';
import {
  getReviewEligibility,
  listProductReviews,
  submitProductReview,
} from '../controllers/review.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { createReviewSchema } from '../schemas/review.schema';

const router = Router();

router.get('/:slug/reviews', listProductReviews);
router.get('/:slug/reviews/eligibility', authenticateUser, getReviewEligibility);
router.post(
  '/:slug/reviews',
  authenticateUser,
  validate(createReviewSchema),
  submitProductReview
);

export default router;
