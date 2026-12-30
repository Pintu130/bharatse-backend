import { Request, Response } from 'express';
import { Op, type WhereOptions } from 'sequelize';
import Product from '../models/product.model';
import Category from '../models/category.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type Row = InstanceType<typeof Product>;
type Cat = InstanceType<typeof Category>;

const slugify = (value: string) => value.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const asStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const asNum = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
const asStrArr = (v: unknown) => Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];
const asFaqs = (v: unknown) => Array.isArray(v)
  ? v.slice(0, 20).map((item) => {
      const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      return { question: asStr(obj.question), answer: asStr(obj.answer) };
    }).filter((faq) => faq.question && faq.answer)
  : [];

async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  const root = slugify(base) || 'product';
  let candidate = root; let n = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const where: WhereOptions = { slug: candidate };
    if (ignoreId) (where as any).id = { [Op.ne]: ignoreId };
    const exists = await Product.findOne({ where, attributes: ['id'] });
    if (!exists) return candidate;
    candidate = `${root}-${n++}`;
  }
}

async function uniqueSku(base: string, ignoreId?: string): Promise<string> {
  const root = asStr(base).toUpperCase() || `BS-${Date.now().toString().slice(-6)}`;
  let candidate = root; let n = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const where: WhereOptions = { sku: candidate };
    if (ignoreId) (where as any).id = { [Op.ne]: ignoreId };
    const exists = await Product.findOne({ where, attributes: ['id'] });
    if (!exists) return candidate;
    candidate = `${root}-${n++}`;
  }
}

async function categoryNameMap(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const rows = await Category.findAll({ where: { id: { [Op.in]: ids } }, attributes: ['id', 'name'] });
  return new Map(rows.map((c: Cat) => [c.id, c.name]));
}

const toDto = (p: Row, name?: string | null) => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  sku: p.sku,
  brand: p.brand,
  gender: p.gender,
  categoryId: p.categoryId,
  categoryIds: Array.isArray(p.categoryIds) ? p.categoryIds : [],
  categoryName: name ?? null,
  description: p.description,
  price: Number(p.price),
  costPrice: p.costPrice == null ? null : Number(p.costPrice),
  compareAtPrice: p.compareAtPrice == null ? null : Number(p.compareAtPrice),
  stock: p.stock,
  lowStockThreshold: p.lowStockThreshold,
  weightKg: p.weightKg == null ? null : Number(p.weightKg),
  lengthCm: p.lengthCm == null ? null : Number(p.lengthCm),
  widthCm: p.widthCm == null ? null : Number(p.widthCm),
  heightCm: p.heightCm == null ? null : Number(p.heightCm),
  images: Array.isArray(p.images) ? p.images : [],
  sizes: Array.isArray(p.sizes) ? p.sizes : [],
  colors: Array.isArray(p.colors) ? p.colors : [],
  keywords: Array.isArray(p.keywords) ? p.keywords : [],
  faqs: asFaqs(p.faqs),
  seoTitle: p.seoTitle,
  seoDescription: p.seoDescription,
  isActive: p.isActive,
  isFeatured: p.isFeatured,
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

function pickPayload(body: Record<string, unknown>) {
  const categoryIds = asStrArr(body.categoryIds);
  const categoryId = asStr(body.categoryId) || categoryIds[0] || null;
  const finalCategoryIds = categoryIds.length ? categoryIds : (categoryId ? [categoryId] : []);
  return {
    name: asStr(body.name),
    slug: asStr(body.slug),
    sku: asStr(body.sku),
    brand: asStr(body.brand) || null,
    gender: asStr(body.gender) || null,
    categoryId,
    categoryIds: finalCategoryIds,
    description: asStr(body.description) || null,
    price: asNum(body.price) ?? 0,
    costPrice: asNum(body.costPrice),
    compareAtPrice: asNum(body.compareAtPrice),
    stock: Math.max(0, Math.trunc(asNum(body.stock) ?? 0)),
    lowStockThreshold: Math.max(0, Math.trunc(asNum(body.lowStockThreshold) ?? 5)),
    weightKg: asNum(body.weightKg),
    lengthCm: asNum(body.lengthCm),
    widthCm: asNum(body.widthCm),
    heightCm: asNum(body.heightCm),
    images: asStrArr(body.images),
    sizes: asStrArr(body.sizes).map((s) => s.toUpperCase()),
    colors: asStrArr(body.colors),
    keywords: asStrArr(body.keywords),
    faqs: asFaqs(body.faqs),
    seoTitle: asStr(body.seoTitle) || null,
    seoDescription: asStr(body.seoDescription) || null,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
    isFeatured: typeof body.isFeatured === 'boolean' ? body.isFeatured : undefined,
  };
}

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search ?? '').trim();
  const status = String(req.query.status ?? 'all');
  const categoryId = String(req.query.categoryId ?? '').trim();
  const categorySlug = String(req.query.categorySlug ?? '').trim().toLowerCase();
  const exactCategory = String(req.query.exactCategory ?? '') === 'true';
  const from = String(req.query.from ?? '').trim();
  const to = String(req.query.to ?? '').trim();
  const featured = String(req.query.isFeatured ?? '').trim();
  const minPrice = asNum(req.query.minPrice);
  const maxPrice = asNum(req.query.maxPrice);
  const priceRanges = String(req.query.priceRanges ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  const sort = String(req.query.sort ?? 'newest').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12));

  const where: WhereOptions = {};
  if (status === 'active') (where as any).isActive = true;
  if (status === 'inactive') (where as any).isActive = false;
  if (featured === 'true') (where as any).isFeatured = true;

  let resolvedCategoryId = categoryId;
  if (!resolvedCategoryId && categorySlug) {
    const cat = await Category.findOne({ where: { slug: categorySlug }, attributes: ['id'] });
    if (cat) resolvedCategoryId = cat.id;
    else {
      res.json(new ApiResponse(200, 'Products fetched', { products: [], pagination: { page, limit, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }));
      return;
    }
  }

  if (resolvedCategoryId) {
    let ids = [resolvedCategoryId];
    if (!exactCategory) {
      const childRows = await Category.findAll({ where: { parentId: resolvedCategoryId }, attributes: ['id'] });
      ids = [...ids, ...childRows.map((c: Cat) => c.id)];
    }
    (where as any)[Op.and] = [
      ...(((where as any)[Op.and] as any[]) || []),
      { [Op.or]: [{ categoryId: { [Op.in]: ids } }, ...ids.map((id) => ({ categoryIds: { [Op.contains]: [id] } }))] },
    ];
  }

  if (from || to) {
    const range: any = {};
    if (from) range[Op.gte] = new Date(`${from}T00:00:00.000Z`);
    if (to) range[Op.lte] = new Date(`${to}T23:59:59.999Z`);
    (where as any).createdAt = range;
  }
  if (minPrice !== null || maxPrice !== null) {
    const range: any = {};
    if (minPrice !== null) range[Op.gte] = minPrice;
    if (maxPrice !== null) range[Op.lte] = maxPrice;
    (where as any).price = range;
  }
  if (priceRanges.length) {
    const rangeConds: any[] = [];
    for (const token of priceRanges) {
      if (token === 'under-500') rangeConds.push({ price: { [Op.lt]: 500 } });
      else if (token === '500-1000') rangeConds.push({ price: { [Op.gte]: 500, [Op.lt]: 1000 } });
      else if (token === '1000-2000') rangeConds.push({ price: { [Op.gte]: 1000, [Op.lt]: 2000 } });
      else if (token === '2000-5000') rangeConds.push({ price: { [Op.gte]: 2000, [Op.lt]: 5000 } });
      else if (token === 'above-5000') rangeConds.push({ price: { [Op.gte]: 5000 } });
    }
    if (rangeConds.length) {
      (where as any)[Op.and] = [
        ...(((where as any)[Op.and] as any[]) || []),
        { [Op.or]: rangeConds },
      ];
    }
  }
  if (search) {
    const like = `%${search}%`;
    (where as any)[Op.or] = [{ name: { [Op.iLike]: like } }, { sku: { [Op.iLike]: like } }, { brand: { [Op.iLike]: like } }, { slug: { [Op.iLike]: like } }, { description: { [Op.iLike]: like } }];
  }

  const order: any =
    sort === 'price_asc' ? [['price', 'ASC']] :
    sort === 'price_desc' ? [['price', 'DESC']] :
    sort === 'name_asc' ? [['name', 'ASC']] :
    sort === 'name_desc' ? [['name', 'DESC']] :
    sort === 'oldest' ? [['createdAt', 'ASC']] :
    [['createdAt', 'DESC']];

  const { rows, count } = await Product.findAndCountAll({ where, order, limit, offset: (page - 1) * limit });
  const catIds = Array.from(new Set(rows.map((r) => r.categoryId).filter(Boolean))) as string[];
  const names = await categoryNameMap(catIds);
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Products fetched', {
    products: rows.map((p) => toDto(p, p.categoryId ? names.get(p.categoryId) ?? null : null)),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const row = await Product.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Product not found');
  const names = row.categoryId ? await categoryNameMap([row.categoryId]) : new Map<string, string>();
  res.json(new ApiResponse(200, 'Product fetched', toDto(row, row.categoryId ? names.get(row.categoryId) ?? null : null)));
});

export const getProductBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const row = await Product.findOne({ where: { slug } });
  if (!row) throw new ApiError(404, 'Product not found');
  const names = row.categoryId ? await categoryNameMap([row.categoryId]) : new Map<string, string>();
  res.json(new ApiResponse(200, 'Product fetched', toDto(row, row.categoryId ? names.get(row.categoryId) ?? null : null)));
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const body = pickPayload((req.body || {}) as Record<string, unknown>);
  if (!body.name) throw new ApiError(400, 'Product name is required');
  if (body.price < 0) throw new ApiError(400, 'Price must be valid');
  const slug = await uniqueSlug(body.slug || body.name);
  const sku = await uniqueSku(body.sku || body.name.replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 18));
  const row = await Product.create({
    ...body,
    slug,
    sku,
    isActive: body.isActive ?? true,
    isFeatured: body.isFeatured ?? false,
  } as any);
  const names = row.categoryId ? await categoryNameMap([row.categoryId]) : new Map<string, string>();
  res.status(201).json(new ApiResponse(201, 'Product created', toDto(row, row.categoryId ? names.get(row.categoryId) ?? null : null)));
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const row = await Product.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Product not found');
  const body = pickPayload((req.body || {}) as Record<string, unknown>);
  const name = body.name || row.name;
  if (!name) throw new ApiError(400, 'Product name is required');
  const slug = body.slug ? await uniqueSlug(body.slug, row.id) : (name !== row.name ? await uniqueSlug(name, row.id) : row.slug);
  const sku = body.sku ? await uniqueSku(body.sku, row.id) : row.sku;
  await row.update({
    name,
    slug,
    sku,
    brand: body.brand,
    gender: body.gender,
    categoryId: body.categoryId,
    categoryIds: body.categoryIds,
    description: body.description,
    price: body.price,
    costPrice: body.costPrice,
    compareAtPrice: body.compareAtPrice,
    stock: body.stock,
    lowStockThreshold: body.lowStockThreshold,
    weightKg: body.weightKg,
    lengthCm: body.lengthCm,
    widthCm: body.widthCm,
    heightCm: body.heightCm,
    images: body.images,
    sizes: body.sizes,
    colors: body.colors,
    keywords: body.keywords,
    faqs: body.faqs,
    seoTitle: body.seoTitle,
    seoDescription: body.seoDescription,
    ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
  } as any);
  const names = row.categoryId ? await categoryNameMap([row.categoryId]) : new Map<string, string>();
  res.json(new ApiResponse(200, 'Product updated', toDto(row, row.categoryId ? names.get(row.categoryId) ?? null : null)));
});

export const updateProductStatus = asyncHandler(async (req: Request, res: Response) => {
  const row = await Product.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Product not found');
  const { isActive } = req.body as { isActive?: unknown };
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'isActive must be a boolean');
  await row.update({ isActive });
  res.json(new ApiResponse(200, 'Product status updated', { id: row.id, isActive: row.isActive }));
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Product.findByPk(id);
  if (!row) throw new ApiError(404, 'Product not found');
  await row.destroy();
  res.json(new ApiResponse(200, 'Product deleted', { id }));
});
