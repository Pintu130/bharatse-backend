import { Request, Response } from 'express';
import HeroSetting, { ensureDefaultHero, type HeroSlide } from '../models/hero.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const toDto = (h: HeroSetting) => ({ slides: h.slides, updatedAt: h.updatedAt });

async function getOrCreate(): Promise<HeroSetting> {
  await ensureDefaultHero();
  const row = await HeroSetting.findOne({ order: [['createdAt', 'ASC']] });
  if (!row) throw new ApiError(500, 'Hero settings not found');
  return row;
}

export const getHero = asyncHandler(async (_req: Request, res: Response) => {
  const row = await getOrCreate();
  res.json(new ApiResponse(200, 'Hero fetched', toDto(row)));
});

export const getPublicHero = asyncHandler(async (_req: Request, res: Response) => {
  const row = await getOrCreate();
  const slides = (row.slides || []).filter((s) => s && s.isActive && s.image);
  res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.json(new ApiResponse(200, 'Hero fetched', { slides, updatedAt: row.updatedAt }));
});

export const updateHero = asyncHandler(async (req: Request, res: Response) => {
  const { slides } = req.body as { slides?: unknown };
  if (!Array.isArray(slides)) throw new ApiError(400, 'slides must be an array');

  const clean: HeroSlide[] = slides
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .map((s) => ({
      image: typeof s.image === 'string' ? s.image.trim() : '',
      title: typeof s.title === 'string' ? s.title.trim() : '',
      link: typeof s.link === 'string' ? s.link.trim() : '',
      isActive: typeof s.isActive === 'boolean' ? s.isActive : true,
    }))
    .filter((s) => s.image.length > 0);

  const row = await getOrCreate();
  await row.update({ slides: clean });
  res.json(new ApiResponse(200, 'Hero updated', toDto(row)));
});
