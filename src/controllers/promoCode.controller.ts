import { Request, Response } from 'express';
import { Op } from 'sequelize';
import PromoCode, { ensureDefaultPromoCodes, toPromoCode, type DiscountType } from '../models/promoCode.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { validatePromoCode } from '../services/promo.service';

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
const asStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function parseDate(value: unknown, label: string): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new ApiError(400, `Invalid ${label}`);
  return d;
}

function parsePayload(body: any, existing?: InstanceType<typeof PromoCode>) {
  const patch: Record<string, unknown> = {};

  if (body.code !== undefined || !existing) {
    const code = asStr(body.code).toUpperCase();
    if (!/^[A-Z0-9]{1,50}$/.test(code)) {
      throw new ApiError(400, 'Promo code must contain 1-50 letters or numbers only');
    }
    patch.code = code;
  }

  const discountType: DiscountType | undefined = body.discountType !== undefined
    ? (body.discountType === 'percentage' || body.discountType === 'fixed' ? body.discountType : undefined)
    : existing?.discountType;
  if (body.discountType !== undefined && !discountType) throw new ApiError(400, 'Invalid discount type');
  if (discountType) patch.discountType = discountType;

  if (body.discountValue !== undefined || !existing) {
    const discountValue = Number(body.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      throw new ApiError(400, 'Discount value must be greater than 0');
    }
    patch.discountValue = round2(discountValue);
  }
  const discountValue = body.discountValue !== undefined ? Number(patch.discountValue) : Number(existing?.discountValue ?? 0);
  if (discountType === 'percentage' && discountValue > 100) {
    throw new ApiError(400, 'Percentage discount cannot exceed 100%');
  }

  if (body.minOrderValue !== undefined || !existing) {
    const minOrderValue = body.minOrderValue === '' || body.minOrderValue === null || body.minOrderValue === undefined
      ? 0 : Number(body.minOrderValue);
    if (!Number.isFinite(minOrderValue) || minOrderValue < 0) {
      throw new ApiError(400, 'Minimum order value cannot be negative');
    }
    patch.minOrderValue = round2(minOrderValue);
  }

  if (body.usageLimit !== undefined || !existing) {
    const raw = body.usageLimit;
    if (raw === null || raw === '' || raw === undefined) {
      patch.usageLimit = null;
    } else {
      const usageLimit = Number(raw);
      if (!Number.isInteger(usageLimit) || usageLimit <= 0) {
        throw new ApiError(400, 'Usage limit must be a positive whole number');
      }
      patch.usageLimit = usageLimit;
    }
  }

  if (body.isActive !== undefined || !existing) {
    patch.isActive = body.isActive !== false;
  }

  let validFrom: Date | null | undefined;
  let validUntil: Date | null | undefined;
  if ('validFrom' in body || !existing) validFrom = parseDate(body.validFrom, 'start date');
  if ('validUntil' in body || !existing) validUntil = parseDate(body.validUntil, 'expiry date');
  if (validFrom !== undefined) patch.validFrom = validFrom;
  if (validUntil !== undefined) patch.validUntil = validUntil;

  const effectiveFrom = validFrom === undefined ? (existing?.validFrom ?? null) : validFrom;
  const effectiveUntil = validUntil === undefined ? (existing?.validUntil ?? null) : validUntil;
  if (effectiveFrom && effectiveUntil && new Date(effectiveFrom) > new Date(effectiveUntil)) {
    throw new ApiError(400, 'Start date cannot be after expiry date');
  }

  return patch;
}

export const listPromoCodes = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultPromoCodes();
  const search = asStr(req.query.search);
  const status = asStr(req.query.status) || 'all';
  const from = asStr(req.query.from);
  const to = asStr(req.query.to);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const where: any = {};
  if (status === 'active') where.isActive = true;
  if (status === 'inactive') where.isActive = false;
  if (search) {
    const like = `%${search}%`;
    where[Op.or] = [
      { code: { [Op.iLike]: like } },
      { discountType: { [Op.iLike]: like } },
    ];
  }
  if (from || to) {
    where.createdAt = {};
    if (from) {
      const d = new Date(`${from}T00:00:00`);
      if (!Number.isNaN(d.getTime())) where.createdAt[Op.gte] = d;
    }
    if (to) {
      const d = new Date(`${to}T23:59:59.999`);
      if (!Number.isNaN(d.getTime())) where.createdAt[Op.lte] = d;
    }
  }

  const { rows, count } = await PromoCode.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Promo codes fetched', {
    promoCodes: rows.map(toPromoCode),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});

export const getPromoCode = asyncHandler(async (req: Request, res: Response) => {
  const promo = await PromoCode.findByPk(String(req.params.id));
  if (!promo) throw new ApiError(404, 'Promo code not found');
  res.json(new ApiResponse(200, 'Promo code fetched', toPromoCode(promo)));
});

export const createPromoCode = asyncHandler(async (req: Request, res: Response) => {
  const patch = parsePayload(req.body || {});
  const exists = await PromoCode.findOne({ where: { code: String(patch.code) } });
  if (exists) throw new ApiError(409, 'Promo code already exists');
  const promo = await PromoCode.create(patch as any);
  res.status(201).json(new ApiResponse(201, 'Promo code created', toPromoCode(promo)));
});

export const updatePromoCode = asyncHandler(async (req: Request, res: Response) => {
  const promo = await PromoCode.findByPk(String(req.params.id));
  if (!promo) throw new ApiError(404, 'Promo code not found');
  const patch = parsePayload(req.body || {}, promo);
  if (patch.code !== undefined) {
    const exists = await PromoCode.findOne({ where: { code: String(patch.code), id: { [Op.ne]: promo.id } } as any });
    if (exists) throw new ApiError(409, 'Promo code already exists');
  }
  await promo.update(patch as any);
  res.json(new ApiResponse(200, 'Promo code updated', toPromoCode(promo)));
});

export const setPromoCodeStatus = asyncHandler(async (req: Request, res: Response) => {
  const promo = await PromoCode.findByPk(String(req.params.id));
  if (!promo) throw new ApiError(404, 'Promo code not found');
  await promo.update({ isActive: Boolean((req.body as any)?.isActive) });
  res.json(new ApiResponse(200, 'Promo code updated', toPromoCode(promo)));
});

export const deletePromoCode = asyncHandler(async (req: Request, res: Response) => {
  const promo = await PromoCode.findByPk(String(req.params.id));
  if (!promo) throw new ApiError(404, 'Promo code not found');
  await promo.destroy();
  res.json(new ApiResponse(200, 'Promo code deleted', { id: req.params.id }));
});

export const validatePromo = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultPromoCodes();
  const body = req.body || {};
  const code = body.code !== undefined ? body.code : req.query.code;
  const subtotal = body.subtotal !== undefined ? body.subtotal : req.query.subtotal;
  const result = await validatePromoCode(code, subtotal);
  res.json(new ApiResponse(200, 'Promo code validated', result));
});
