import { Request, Response } from 'express';
import { Op, fn, col, type WhereOptions } from 'sequelize';
import Review from '../models/review.model';
import Product from '../models/product.model';
import User from '../models/user.model';
import Order from '../models/order.model';
import OrderItem from '../models/orderItem.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type ReviewRow = InstanceType<typeof Review>;

const iso = (value: Date | null | undefined): string | null =>
  value ? new Date(value).toISOString() : null;

const toReview = (review: ReviewRow) => ({
  id: review.id,
  productId: review.productId,
  productSlug: review.productSlug,
  productName: review.productName,
  userId: review.userId,
  userName: review.userName,
  rating: review.rating,
  comment: review.comment,
  isVisible: review.isVisible,
  isVerifiedPurchase: review.isVerifiedPurchase,
  createdAt: iso(review.createdAt),
  updatedAt: iso(review.updatedAt),
});

async function resolveProduct(slug: string) {
  return Product.findOne({
    where: { slug },
    attributes: ['id', 'name', 'slug'],
  });
}

function withProductFilter(
  slug: string,
  productId: string | null | undefined,
  extra: WhereOptions = {}
): WhereOptions {
  const conditions: WhereOptions[] = [{ productSlug: slug }];
  if (productId) conditions.push({ productId });

  const where: WhereOptions = { ...extra };
  (where as Record<PropertyKey, unknown>)[Op.or] = conditions;
  return where;
}

async function findExistingReview(
  userId: string,
  slug: string,
  productId: string | null | undefined
) {
  return Review.findOne({
    where: withProductFilter(slug, productId, { userId }),
  });
}

async function hasDeliveredOrder(
  userId: string,
  slug: string,
  productId: string | null | undefined
) {
  const itemConditions: WhereOptions[] = [{ productSlug: slug }];
  if (productId) itemConditions.push({ productId });
  const itemWhere: WhereOptions = {};
  (itemWhere as Record<PropertyKey, unknown>)[Op.or] = itemConditions;

  const match = await OrderItem.findOne({
    where: itemWhere,
    include: [
      {
        model: Order,
        as: 'order',
        attributes: ['id', 'status', 'userId'],
        where: { userId, status: 'Delivered' },
        required: true,
      },
    ],
    attributes: ['id'],
  });
  return Boolean(match);
}

export const listProductReviews = asyncHandler(
  async (req: Request, res: Response) => {
    const slug = String(req.params.slug ?? '').trim().toLowerCase();
    if (!slug) throw new ApiError(400, 'Product is required');

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const product = await resolveProduct(slug);
    const where = withProductFilter(slug, product?.id, { isVisible: true });

    const { rows, count } = await Review.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    const averageRow = await Review.findOne({
      where,
      attributes: [[fn('AVG', col('rating')), 'average']],
      raw: true,
    });
    const rawAverage = Number(
      (averageRow as unknown as { average?: string | number | null } | null)
        ?.average ?? 0
    );
    const averageRating = Number.isFinite(rawAverage)
      ? Math.round(rawAverage * 10) / 10
      : 0;

    const totalPages = Math.ceil(count / limit) || 0;

    res.json(
      new ApiResponse(200, 'Reviews fetched', {
        reviews: rows.map(toReview),
        summary: { total: count, averageRating },
        pagination: {
          page,
          limit,
          total: count,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      })
    );
  }
);

export const getReviewEligibility = asyncHandler(
  async (req: Request, res: Response) => {
    const slug = String(req.params.slug ?? '').trim().toLowerCase();
    if (!slug) throw new ApiError(400, 'Product is required');

    const user = req.userId ? await User.findByPk(req.userId) : null;
    if (!user || !user.isActive) throw new ApiError(404, 'User not found');

    const product = await resolveProduct(slug);
    const [existing, delivered] = await Promise.all([
      findExistingReview(user.id, slug, product?.id),
      hasDeliveredOrder(user.id, slug, product?.id),
    ]);

    res.json(
      new ApiResponse(200, 'Review eligibility fetched', {
        canReview: delivered || Boolean(existing),
        alreadyReviewed: Boolean(existing),
        requiresDeliveredOrder: true,
        review: existing ? toReview(existing) : null,
      })
    );
  }
);

export const submitProductReview = asyncHandler(
  async (req: Request, res: Response) => {
    const slug = String(req.params.slug ?? '').trim().toLowerCase();
    if (!slug) throw new ApiError(400, 'Product is required');

    const user = req.userId ? await User.findByPk(req.userId) : null;
    if (!user || !user.isActive) throw new ApiError(404, 'User not found');

    const { rating, comment } = req.body as { rating: number; comment: string };
    const product = await resolveProduct(slug);
    const productId = product?.id ?? null;
    const productName = product?.name ?? null;
    const userName =
      user.name?.trim() || user.email || user.phone || 'Customer';

    const existing = await findExistingReview(user.id, slug, productId);
    const delivered = await hasDeliveredOrder(user.id, slug, productId);
    if (!delivered && !existing) {
      throw new ApiError(403, 'You can review this product after it is delivered');
    }

    if (existing) {
      await existing.update({
        productId,
        productSlug: slug,
        productName,
        userName,
        rating,
        comment,
        isVerifiedPurchase: delivered || existing.isVerifiedPurchase,
      });
      res.json(new ApiResponse(200, 'Review updated', toReview(existing)));
      return;
    }

    const review = await Review.create({
      productId,
      productSlug: slug,
      productName,
      userId: user.id,
      userName,
      rating,
      comment,
      isVisible: true,
      isVerifiedPurchase: delivered,
    });

    res
      .status(201)
      .json(new ApiResponse(201, 'Review submitted', toReview(review)));
  }
);

export const listAdminReviews = asyncHandler(
  async (req: Request, res: Response) => {
    const search = String(req.query.search ?? '').trim();
    const visibility = String(req.query.visibility ?? 'all');
    const productSlug = String(req.query.productSlug ?? '')
      .trim()
      .toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const where: WhereOptions = {};

    if (visibility === 'visible') {
      (where as Record<string, unknown>).isVisible = true;
    } else if (visibility === 'hidden') {
      (where as Record<string, unknown>).isVisible = false;
    }

    if (productSlug) {
      (where as Record<string, unknown>).productSlug = productSlug;
    }

    if (search) {
      const like = `%${search}%`;
      (where as Record<PropertyKey, unknown>)[Op.or] = [
        { productName: { [Op.iLike]: like } },
        { productSlug: { [Op.iLike]: like } },
        { userName: { [Op.iLike]: like } },
        { comment: { [Op.iLike]: like } },
      ];
    }

    const { rows, count } = await Review.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    const totalPages = Math.ceil(count / limit) || 0;

    res.json(
      new ApiResponse(200, 'Reviews fetched', {
        reviews: rows.map(toReview),
        pagination: {
          page,
          limit,
          total: count,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      })
    );
  }
);

export const updateAdminReview = asyncHandler(
  async (req: Request, res: Response) => {
    const review = await Review.findByPk(String(req.params.id));
    if (!review) throw new ApiError(404, 'Review not found');

    const { rating, comment, isVisible } = req.body as {
      rating?: number;
      comment?: string;
      isVisible?: boolean;
    };

    await review.update({
      ...(rating !== undefined ? { rating } : {}),
      ...(comment !== undefined ? { comment } : {}),
      ...(isVisible !== undefined ? { isVisible } : {}),
    });

    res.json(new ApiResponse(200, 'Review updated', toReview(review)));
  }
);
