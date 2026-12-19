import { z } from 'zod';

export const createContactEnquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Invalid email address').max(255),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  subject: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(4000),
});

export type CreateContactEnquiryInput = z.infer<typeof createContactEnquirySchema>;
