import { z } from 'zod';

export const subscribeNewsletterSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
});

export const sendNewsletterSchema = z.object({
  subject: z.string().trim().min(2, 'Subject is required').max(200),
  message: z.string().trim().min(2, 'Message is required').max(10000),
  subscriberIds: z.array(z.string().uuid()).min(1, 'Select at least one subscriber'),
});
