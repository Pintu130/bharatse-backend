import { Request, Response } from 'express';
import { Op, type WhereOptions } from 'sequelize';
import Category from '../models/category.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type CatRow = InstanceType<typeof Category>;

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const toDto = (c: CatRow) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  parentId: c.parentId,
  image: c.image,
  banner: c.banner,
  description: c.description,
  seoTitle: c.seoTitle,
  seoDescription: c.seoDescription,
  isActive: c.isActive,
  trending: c.trending,
  sortOrder: c.sortOrder,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  const root = slugify(base) || 'category';
  let candidate = root;
  let n = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const where: WhereOptions = { slug: candidate };
    if (ignoreId) (where as any).id = { [Op.ne]: ignoreId };
    const exists = await Category.findOne({ where, attributes: ['id'] });
    if (!exists) return candidate;
    candidate = `${root}-${n++}`;
  }
}

async function assertParent(parentId: string | null | undefined, selfId?: string): Promise<void> {
  if (!parentId) return;
  if (selfId && parentId === selfId) throw new ApiError(400, 'Category cannot be its own parent');
  const parent = await Category.findByPk(parentId, { attributes: ['id', 'parentId'] });
  if (!parent) throw new ApiError(400, 'Parent category not found');
  // prevent cycles: walk up
  if (selfId) {
    let cursor: CatRow | null = parent as CatRow;
    const seen = new Set<string>([selfId]);
    while (cursor) {
      if (seen.has(cursor.id)) throw new ApiError(400, 'Invalid parent category');
      seen.add(cursor.id);
      cursor = cursor.parentId ? await Category.findByPk(cursor.parentId, { attributes: ['id', 'parentId'] }) as CatRow | null : null;
    }
  }
}

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search ?? '').trim();
  const status = String(req.query.status ?? 'all');
  const from = String(req.query.from ?? '').trim();
  const to = String(req.query.to ?? '').trim();
  const activeOnly = String(req.query.activeOnly ?? '') === 'true';

  const where: WhereOptions = {};
  if (activeOnly || status === 'active') (where as any).isActive = true;
  if (status === 'inactive') (where as any).isActive = false;

  if (from || to) {
    const range: any = {};
    if (from) range[Op.gte] = new Date(`${from}T00:00:00.000Z`);
    if (to) range[Op.lte] = new Date(`${to}T23:59:59.999Z`);
    (where as any).createdAt = range;
  }

  if (search) {
    const like = `%${search}%`;
    (where as any)[Op.or] = [
      { name: { [Op.iLike]: like } },
      { slug: { [Op.iLike]: like } },
    ];
  }

  const rows = await Category.findAll({ where, order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']] });
  res.json(new ApiResponse(200, 'Categories fetched', { categories: rows.map(toDto) }));
});

export const getCategory = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Category.findByPk(id);
  if (!row) throw new ApiError(404, 'Category not found');
  res.json(new ApiResponse(200, 'Category fetched', toDto(row)));
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const name = String(body.name ?? '').trim();
  if (!name) throw new ApiError(400, 'Category name is required');
  const parentId = body.parentId ? String(body.parentId) : null;
  await assertParent(parentId);

  const slug = await uniqueSlug(String(body.slug ?? '').trim() || name);
  const row = await Category.create({
    name,
    slug,
    parentId,
    image: typeof body.image === 'string' && body.image.trim() ? body.image.trim() : null,
    banner: typeof body.banner === 'string' && body.banner.trim() ? body.banner.trim() : null,
    description: typeof body.description === 'string' && body.description.trim() ? body.description.trim() : null,
    seoTitle: typeof body.seoTitle === 'string' && body.seoTitle.trim() ? body.seoTitle.trim() : null,
    seoDescription: typeof body.seoDescription === 'string' && body.seoDescription.trim() ? body.seoDescription.trim() : null,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
    trending: typeof body.trending === 'boolean' ? body.trending : false,
    sortOrder: typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder) ? body.sortOrder : 0,
  });

  res.status(201).json(new ApiResponse(201, 'Category created', toDto(row)));
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Category.findByPk(id);
  if (!row) throw new ApiError(404, 'Category not found');
  const body = req.body as Record<string, unknown>;

  const name = body.name !== undefined ? String(body.name).trim() : row.name;
  if (!name) throw new ApiError(400, 'Category name is required');

  const parentId = body.parentId !== undefined ? (body.parentId ? String(body.parentId) : null) : row.parentId;
  await assertParent(parentId, row.id);

  const slugSource = body.slug !== undefined ? String(body.slug).trim() : row.slug;
  const slug = slugSource !== row.slug ? await uniqueSlug(slugSource || name, row.id) : row.slug;

  await row.update({
    name,
    slug,
    parentId,
    ...(body.image !== undefined ? { image: typeof body.image === 'string' && body.image.trim() ? body.image.trim() : null } : {}),
    ...(body.banner !== undefined ? { banner: typeof body.banner === 'string' && body.banner.trim() ? body.banner.trim() : null } : {}),
    ...(body.description !== undefined ? { description: typeof body.description === 'string' && body.description.trim() ? body.description.trim() : null } : {}),
    ...(body.seoTitle !== undefined ? { seoTitle: typeof body.seoTitle === 'string' && body.seoTitle.trim() ? body.seoTitle.trim() : null } : {}),
    ...(body.seoDescription !== undefined ? { seoDescription: typeof body.seoDescription === 'string' && body.seoDescription.trim() ? body.seoDescription.trim() : null } : {}),
    ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
    ...(typeof body.trending === 'boolean' ? { trending: body.trending } : {}),
    ...(typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder) ? { sortOrder: body.sortOrder } : {}),
  });

  res.json(new ApiResponse(200, 'Category updated', toDto(row)));
});

export const updateCategoryStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Category.findByPk(id);
  if (!row) throw new ApiError(404, 'Category not found');
  const { isActive } = req.body as { isActive?: unknown };
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'isActive must be a boolean');
  await row.update({ isActive });
  res.json(new ApiResponse(200, 'Category status updated', { id: row.id, isActive: row.isActive }));
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Category.findByPk(id);
  if (!row) throw new ApiError(404, 'Category not found');
  const childCount = await Category.count({ where: { parentId: row.id } });
  if (childCount > 0) throw new ApiError(400, 'Delete sub-categories first before deleting this category');
  await row.destroy();
  res.json(new ApiResponse(200, 'Category deleted', { id }));
});


export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const row = await Category.findOne({ where: { slug } });
  if (!row) throw new ApiError(404, 'Category not found');
  res.json(new ApiResponse(200, 'Category fetched', toDto(row)));
});
