import { Request, Response } from 'express';
import { Op } from 'sequelize';
import CartItem from '../models/cartItem.model';
import Product from '../models/product.model';
import Category from '../models/category.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type CartRow = InstanceType<typeof CartItem> & { product?: InstanceType<typeof Product> | null };
type ProductRow = InstanceType<typeof Product>;
type CategoryRow = InstanceType<typeof Category>;

function normalizeQty(value: unknown, fallback = 1) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(10, n));
}

async function categoryNameMap(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const rows = await Category.findAll({ where: { id: { [Op.in]: ids } }, attributes: ['id', 'name'] });
  return new Map(rows.map((c: CategoryRow) => [c.id, c.name]));
}

function productToDto(p: ProductRow, categoryName?: string | null) {
  const images = Array.isArray(p.images) ? p.images : [];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: categoryName || '',
    price: Number(p.price),
    mrp: p.compareAtPrice == null ? Number(p.price) : Number(p.compareAtPrice),
    rating: 0,
    reviews: 0,
    image: images[0] || '/images/categories/bathroom.jpg',
    gallery: images,
    badge: p.isFeatured ? 'Featured' : undefined,
    description: p.description || undefined,
    highlights: [],
    specifications: {
      Brand: p.brand || '-',
      SKU: p.sku,
      Stock: String(p.stock ?? 0),
    },
    stock: p.stock,
    isActive: p.isActive,
  };
}

async function cartDto(userId: string) {
  const rows = await CartItem.findAll({
    where: { userId },
    include: [{ model: Product, as: 'product' }],
    order: [['createdAt', 'DESC']],
  }) as CartRow[];

  const categoryIds = Array.from(new Set(rows.map((r) => r.product?.categoryId).filter(Boolean))) as string[];
  const names = await categoryNameMap(categoryIds);

  const items = rows
    .filter((r) => r.product)
    .map((r) => {
      const p = r.product as ProductRow;
      return {
        id: r.id,
        productId: p.id,
        quantity: normalizeQty(r.quantity, 1),
        product: productToDto(p, p.categoryId ? names.get(p.categoryId) ?? null : null),
      };
    });

  const subtotal = items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return { items, subtotal, count };
}

export const getMyCart = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) throw new ApiError(401, 'Unauthorized');
  const data = await cartDto(req.userId);
  res.json(new ApiResponse(200, 'Cart fetched', data));
});

export const addCartItem = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) throw new ApiError(401, 'Unauthorized');
  const body = req.body as { productId?: string; slug?: string; quantity?: number };
  const quantity = normalizeQty(body.quantity, 1);

  const where = body.productId ? { id: body.productId } : body.slug ? { slug: String(body.slug).trim().toLowerCase() } : null;
  if (!where) throw new ApiError(400, 'productId or slug is required');
  const product = await Product.findOne({ where });
  if (!product || !product.isActive) throw new ApiError(404, 'Product not found');

  const existing = await CartItem.findOne({ where: { userId: req.userId, productId: product.id } });
  if (existing) {
    await existing.update({ quantity: Math.min(10, existing.quantity + quantity) });
  } else {
    try {
      await CartItem.create({ userId: req.userId, productId: product.id, quantity });
    } catch (error) {
      const name = (error as { name?: string })?.name;
      if (name === 'SequelizeUniqueConstraintError') {
        const conflicted = await CartItem.findOne({ where: { userId: req.userId, productId: product.id } });
        if (conflicted) await conflicted.update({ quantity: Math.min(10, conflicted.quantity + quantity) });
        else throw error;
      } else {
        throw error;
      }
    }
  }

  const data = await cartDto(req.userId);
  res.status(201).json(new ApiResponse(201, 'Cart updated', data));
});

export const updateCartItem = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) throw new ApiError(401, 'Unauthorized');
  const itemId = String(req.params.id);
  const quantity = Math.floor(Number((req.body as { quantity?: unknown }).quantity));
  if (!Number.isFinite(quantity)) throw new ApiError(400, 'quantity is required');

  const item = await CartItem.findOne({ where: { id: itemId, userId: req.userId } });
  if (!item) throw new ApiError(404, 'Cart item not found');

  if (quantity < 1) await item.destroy();
  else await item.update({ quantity: Math.min(10, quantity) });

  const data = await cartDto(req.userId);
  res.json(new ApiResponse(200, 'Cart updated', data));
});

export const removeCartItem = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) throw new ApiError(401, 'Unauthorized');
  const itemId = String(req.params.id);
  const item = await CartItem.findOne({ where: { id: itemId, userId: req.userId } });
  if (!item) throw new ApiError(404, 'Cart item not found');
  await item.destroy();
  const data = await cartDto(req.userId);
  res.json(new ApiResponse(200, 'Cart item removed', data));
});

export const clearMyCart = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) throw new ApiError(401, 'Unauthorized');
  await CartItem.destroy({ where: { userId: req.userId } });
  const data = await cartDto(req.userId);
  res.json(new ApiResponse(200, 'Cart cleared', data));
});

export const syncMyCart = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) throw new ApiError(401, 'Unauthorized');
  const items = Array.isArray((req.body as { items?: unknown[] }).items) ? ((req.body as { items: unknown[] }).items) : [];
  const normalized: Array<{ productId?: string; slug?: string; quantity: number }> = [];

  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as { productId?: unknown; slug?: unknown; quantity?: unknown };
    const productId = typeof r.productId === 'string' ? r.productId : undefined;
    const slug = typeof r.slug === 'string' ? r.slug.trim().toLowerCase() : undefined;
    if (!productId && !slug) continue;
    normalized.push({ productId, slug, quantity: normalizeQty(r.quantity, 1) });
  }

  for (const item of normalized) {
    const where = item.productId ? { id: item.productId } : { slug: item.slug! };
    const product = await Product.findOne({ where, attributes: ['id', 'isActive'] });
    if (!product || !product.isActive) continue;
    const existing = await CartItem.findOne({ where: { userId: req.userId, productId: product.id } });
    if (existing) {
      await existing.update({ quantity: Math.min(10, existing.quantity + item.quantity) });
    } else {
      try {
        await CartItem.create({ userId: req.userId, productId: product.id, quantity: item.quantity });
      } catch (error) {
        const name = (error as { name?: string })?.name;
        if (name === 'SequelizeUniqueConstraintError') {
          const conflicted = await CartItem.findOne({ where: { userId: req.userId, productId: product.id } });
          if (conflicted) await conflicted.update({ quantity: Math.min(10, conflicted.quantity + item.quantity) });
          else throw error;
        } else {
          throw error;
        }
      }
    }
  }

  const data = await cartDto(req.userId);
  res.json(new ApiResponse(200, 'Cart synced', data));
});
