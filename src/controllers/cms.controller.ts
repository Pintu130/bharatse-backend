import { Request, Response } from 'express';
import CmsPage, { CMS_SLUGS, CMS_DEFAULTS, ensureDefaultCmsPages, type CmsSlug } from '../models/cmsPage.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const toDto = (p: CmsPage) => ({
  slug: p.slug,
  title: p.title,
  description: p.description,
  content: p.content,
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

function assertSlug(slug: string): asserts slug is CmsSlug {
  if (!CMS_SLUGS.includes(slug as CmsSlug)) throw new ApiError(404, 'CMS page not found');
}

export const listCmsPages = asyncHandler(async (_req: Request, res: Response) => {
  await ensureDefaultCmsPages();
  const pages = await CmsPage.findAll({ order: [['createdAt', 'ASC']] });
  res.json(new ApiResponse(200, 'CMS pages fetched', pages.map(toDto)));
});

export const getCmsPage = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  assertSlug(slug);
  await ensureDefaultCmsPages();
  const page = await CmsPage.findOne({ where: { slug } });
  if (!page) throw new ApiError(404, 'CMS page not found');
  res.json(new ApiResponse(200, 'CMS page fetched', toDto(page)));
});

export const updateCmsPage = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  assertSlug(slug);
  const { title, content, description } = req.body as { title?: unknown; content?: unknown; description?: unknown };
  if (typeof title !== 'string' || !title.trim()) throw new ApiError(400, 'Title is required');
  if (typeof content !== 'string') throw new ApiError(400, 'Content is required');

  await ensureDefaultCmsPages();
  const page = await CmsPage.findOne({ where: { slug } });
  if (!page) throw new ApiError(404, 'CMS page not found');

  await page.update({
    title: title.trim(),
    content,
    ...(typeof description === 'string' ? { description: description.trim() } : {}),
  });

  res.json(new ApiResponse(200, 'CMS page updated', toDto(page)));
});
