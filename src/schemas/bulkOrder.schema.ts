import { z } from 'zod';

export const createBulkOrderEnquirySchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(40),
  role: z.string().trim().max(120).optional().nullable(),
  quantity: z.string().trim().min(1).max(120),
  message: z.string().trim().max(4000).optional().nullable(),
  categories: z.array(z.string().trim().min(1).max(120)).max(50).optional().default([]),
});
