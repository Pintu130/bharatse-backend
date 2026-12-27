import { Op } from 'sequelize';
import { ApiError } from '../utils/ApiError';
import { DeliveryPincode, DeliveryZone, DeliveryZoneRate, DeliveryWeightSlab, ensureDefaultDeliverySetup } from '../models';
import { getSiteSettings, type SiteSettingsData } from '../models/siteSetting.model';

const n = (v: unknown) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export type ShippingQuote = {
  serviceable: boolean;
  pincode: string;
  city?: string;
  state?: string;
  zoneId?: string | null;
  zoneName?: string | null;
  zoneCode?: string | null;
  estimatedDays?: number | null;
  subtotal: number;
  discount: number;
  taxableSubtotal: number;
  shipping: number;
  tax: number;
  total: number;
  freeShippingThreshold: number;
  isFreeShipping: boolean;
  taxRate: number;
  message?: string;
};

function gstRateForSubtotal(subtotal: number, settings: SiteSettingsData) {
  return (subtotal > settings.gstSlabThreshold ? settings.gstUpperRate : settings.gstLowerRate) / 100;
}

async function pickRate(zoneId: string | null) {
  if (!zoneId) return null;
  const rates = await DeliveryZoneRate.findAll({ where: { zoneId }, include: [{ model: DeliveryWeightSlab, as: 'slab' }] });
  if (!rates.length) return null;
  const sorted = rates.slice().sort((a: any, b: any) => {
    const ao = a.slab?.sortOrder ?? 9999; const bo = b.slab?.sortOrder ?? 9999;
    if (ao !== bo) return ao - bo;
    return n(a.slab?.minWeightKg) - n(b.slab?.minWeightKg);
  });
  return sorted[0] as any;
}

export async function quoteShipping(subtotalInput: number, pincodeInput?: string, discountInput = 0): Promise<ShippingQuote> {
  await ensureDefaultDeliverySetup();
  const settings = await getSiteSettings();
  const subtotal = round2(Math.max(0, n(subtotalInput)));
  const discount = round2(Math.min(subtotal, Math.max(0, n(discountInput))));
  const taxableSubtotal = round2(subtotal - discount);
  const pincode = String(pincodeInput || '').trim();
  const freeShippingThreshold = settings.freeDeliveryThreshold;
  const taxRate = gstRateForSubtotal(taxableSubtotal, settings);
  const tax = round2(taxableSubtotal * taxRate);
  const base = { subtotal, discount, taxableSubtotal, tax, taxRate, freeShippingThreshold };

  if (!pincode) {
    return { ...base, serviceable: false, pincode, shipping: 0, total: round2(taxableSubtotal + tax), isFreeShipping: false, message: 'Enter pincode to calculate shipping' };
  }
  if (!/^\d{6}$/.test(pincode)) {
    return { ...base, serviceable: false, pincode, shipping: 0, total: round2(taxableSubtotal + tax), isFreeShipping: false, message: 'Enter a valid 6-digit pincode' };
  }

  const row = await DeliveryPincode.findOne({ where: { pincode }, include: [{ model: DeliveryZone, as: 'zone' }] });
  if (!row) {
    return { ...base, serviceable: false, pincode, shipping: 0, total: round2(taxableSubtotal + tax), isFreeShipping: false, message: 'Delivery is not available for this pincode yet' };
  }

  const zone: any = (row as any).zone;
  let shipping = 49;
  if (zone?.id) {
    const rate = await pickRate(zone.id);
    if (rate) shipping = n(rate.baseRate);
  }
  const isFreeShipping = freeShippingThreshold > 0 && (subtotal >= freeShippingThreshold || subtotal === 0);
  if (isFreeShipping) shipping = 0;
  shipping = round2(shipping);
  return {
    ...base,
    serviceable: true,
    pincode,
    city: row.city,
    state: row.state,
    zoneId: row.zoneId,
    zoneName: zone?.name ?? null,
    zoneCode: zone?.code ?? null,
    estimatedDays: zone?.estimatedDays ?? null,
    shipping,
    total: round2(taxableSubtotal + shipping + tax),
    isFreeShipping,
  };
}

export function assertServiceableOrThrow(q: ShippingQuote) {
  if (!q.pincode || !/^\d{6}$/.test(q.pincode)) throw new ApiError(400, 'Valid delivery pincode is required');
  if (!q.serviceable) throw new ApiError(400, q.message || 'Delivery is not available for this pincode');
}
