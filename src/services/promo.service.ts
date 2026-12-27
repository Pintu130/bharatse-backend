import PromoCode, { toPromoCode, type DiscountType } from '../models/promoCode.model';
import { ApiError } from '../utils/ApiError';

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export type PromoValidation = {
  valid: boolean;
  message: string;
  discount: number;
  promoCode: ReturnType<typeof toPromoCode> | null;
};

export function calculateDiscount(discountType: DiscountType, discountValue: number, subtotal: number) {
  const base = round2(Math.max(0, num(subtotal)));
  if (base <= 0) return 0;
  const raw = discountType === 'percentage'
    ? round2((base * num(discountValue)) / 100)
    : round2(num(discountValue));
  return round2(Math.min(base, Math.max(0, raw)));
}

export async function validatePromoCode(rawCode: unknown, subtotalInput: unknown): Promise<PromoValidation> {
  const code = String(rawCode || '').trim().toUpperCase();
  const subtotal = round2(Math.max(0, num(subtotalInput)));
  if (!code) return { valid: false, message: 'Enter a promo code', discount: 0, promoCode: null };

  const promo = await PromoCode.findOne({ where: { code } });
  if (!promo) return { valid: false, message: 'Invalid promo code', discount: 0, promoCode: null };
  const dto = toPromoCode(promo);
  if (!promo.isActive) return { valid: false, message: 'This promo code is not active', discount: 0, promoCode: dto };

  const now = new Date();
  if (promo.validFrom && new Date(promo.validFrom) > now) {
    return { valid: false, message: 'This promo code is not valid yet', discount: 0, promoCode: dto };
  }
  if (promo.validUntil && new Date(promo.validUntil) < now) {
    return { valid: false, message: 'This promo code has expired', discount: 0, promoCode: dto };
  }
  const minOrderValue = num(promo.minOrderValue);
  if (subtotal < minOrderValue) {
    const shortfall = Math.ceil(round2(minOrderValue - subtotal));
    return {
      valid: false,
      message: `Add ₹${shortfall.toLocaleString('en-IN')} more to use ${code} (minimum order ₹${minOrderValue.toLocaleString('en-IN')})`,
      discount: 0,
      promoCode: dto,
    };
  }
  if (promo.usageLimit !== null && num(promo.usedCount) >= num(promo.usageLimit)) {
    return { valid: false, message: 'This promo code has reached its usage limit', discount: 0, promoCode: dto };
  }

  const discount = calculateDiscount(promo.discountType, num(promo.discountValue), subtotal);
  if (discount <= 0) {
    return { valid: false, message: 'This promo code does not apply to your cart', discount: 0, promoCode: dto };
  }
  return { valid: true, message: 'Promo code applied', discount, promoCode: dto };
}

export async function assertValidPromoCode(rawCode: unknown, subtotalInput: unknown) {
  const result = await validatePromoCode(rawCode, subtotalInput);
  if (!result.valid || !result.promoCode) throw new ApiError(400, result.message);
  return { promo: result.promoCode, discount: result.discount };
}

export async function incrementPromoUsage(code?: string | null) {
  if (!code) return;
  try {
    await PromoCode.increment('usedCount', { where: { code: String(code).trim().toUpperCase() } });
  } catch {}
}
