import { z } from 'zod';

const faqSchema = z.object({
  question: z.string().trim().max(300),
  answer: z.string().trim().max(4000),
});

export const siteSettingsPatchSchema = z
  .object({
    siteName: z.string().trim().max(120).optional(),
    siteDescription: z.string().trim().max(1000).optional(),
    siteTagline: z.string().trim().max(200).optional(),
    logo: z.string().trim().max(2000).optional(),
    announcement: z.string().trim().max(1000).optional(),
    maintenanceMode: z.boolean().optional(),
    contactEmail: z.string().trim().max(200).optional(),
    contactPhone: z.string().trim().max(40).optional(),
    businessHours: z.string().trim().max(120).optional(),
    wholesaleEmail: z.string().trim().max(200).optional(),
    newsletterEmail: z.string().trim().max(200).optional(),
    addressLine1: z.string().trim().max(300).optional(),
    addressLine2: z.string().trim().max(300).optional(),
    city: z.string().trim().max(120).optional(),
    state: z.string().trim().max(120).optional(),
    pincode: z.string().trim().max(20).optional(),
    country: z.string().trim().max(120).optional(),
    deliveryInfo: z.string().trim().max(300).optional(),
    packingTime: z.string().trim().max(120).optional(),
    returnWindowDays: z.coerce.number().finite().min(0).max(365).optional(),
    socialInstagram: z.string().trim().max(500).optional(),
    socialFacebook: z.string().trim().max(500).optional(),
    socialX: z.string().trim().max(500).optional(),
    socialPinterest: z.string().trim().max(500).optional(),
    socialYoutube: z.string().trim().max(500).optional(),
    socialTiktok: z.string().trim().max(500).optional(),
    freeDeliveryThreshold: z.coerce.number().finite().min(0).optional(),
    volumetricDivisor: z.coerce.number().finite().positive().optional(),
    originPinCode: z.string().trim().max(20).optional(),
    defaultFreeShippingNotice: z.string().trim().max(300).optional(),
    gstSlabThreshold: z.coerce.number().finite().min(0).optional(),
    gstLowerRate: z.coerce.number().finite().min(0).max(100).optional(),
    gstUpperRate: z.coerce.number().finite().min(0).max(100).optional(),
    faqs: z.array(faqSchema).max(50).optional(),
  })
  .catchall(z.union([z.string(), z.number(), z.boolean(), z.null()]));

export type SiteSettingsPatch = z.infer<typeof siteSettingsPatchSchema>;
