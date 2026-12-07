import { z } from 'zod';

const ratingSchema = z.coerce
  .number()
  .int('Rating must be a whole number')
  .min(1, 'Rating must be at least 1')
  .max(5, 'Rating cannot be more than 5');

const commentSchema = z
  .string()
  .trim()
  .min(3, 'Review must be at least 3 characters')
  .max(2000, 'Review is too long');

export const createReviewSchema = z.object({
  rating: ratingSchema,
  comment: commentSchema,
});

export const updateReviewSchema = z
  .object({
    rating: ratingSchema.optional(),
    comment: commentSchema.optional(),
    isVisible: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Nothing to update',
  });
