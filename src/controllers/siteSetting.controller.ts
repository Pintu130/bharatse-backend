import { Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middlewares/validate';
import {
  DEFAULT_SITE_SETTINGS,
  ensureDefaultSiteSettings,
  getSiteSettings,
  type SiteFaq,
  type SiteSettingsData,
} from '../models/siteSetting.model';
import { siteSettingsPatchSchema, type SiteSettingsPatch } from '../schemas/siteSetting.schema';

const PUBLIC_OMIT = ['newsletterEmail'] as const;

function toPublicDto(value: SiteSettingsData) {
  const dto: Record<string, unknown> = { ...value };
  for (const key of PUBLIC_OMIT) delete dto[key];
  return dto;
}

export const getPublicSettings = asyncHandler(async (_req: Request, res: Response) => {
  const value = await getSiteSettings();
  res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
  res.json(new ApiResponse(200, 'Settings fetched', toPublicDto(value)));
});

export const getAdminSettings = asyncHandler(async (_req: Request, res: Response) => {
  const value = await getSiteSettings();
  res.json(new ApiResponse(200, 'Settings fetched', value));
});

export const updateSettings = [
  validate(siteSettingsPatchSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const patch = req.body as SiteSettingsPatch;
    const current = await getSiteSettings();
    const next: SiteSettingsData = { ...DEFAULT_SITE_SETTINGS, ...current };

    for (const [key, val] of Object.entries(patch)) {
      if (val === undefined) continue;
      if (key === 'faqs') {
        const faqs = (val as SiteFaq[]).filter((f) => f && (f.question || f.answer));
        next.faqs = faqs.map((f) => ({ question: f.question || '', answer: f.answer || '' }));
      } else if (key === 'maintenanceMode') {
        next.maintenanceMode = Boolean(val);
      } else if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'string') {
        (next as Record<string, unknown>)[key] = val;
      }
    }

    if (next.gstUpperRate < next.gstLowerRate) {
      throw new ApiError(400, 'Higher GST rate cannot be lower than the lower rate');
    }

    const row = await ensureDefaultSiteSettings();
    await row.update({ value: next });
    res.json(new ApiResponse(200, 'Settings updated', next));
  }),
];
