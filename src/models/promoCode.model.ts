import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes } from 'sequelize';
import { sequelize } from '../config/db';

export type DiscountType = 'percentage' | 'fixed';

class PromoCode extends Model<InferAttributes<PromoCode>, InferCreationAttributes<PromoCode>> {
  declare id: CreationOptional<string>;
  declare code: string;
  declare discountType: DiscountType;
  declare discountValue: number;
  declare minOrderValue: CreationOptional<number>;
  declare usageLimit: CreationOptional<number | null>;
  declare usedCount: CreationOptional<number>;
  declare validFrom: CreationOptional<Date | null>;
  declare validUntil: CreationOptional<Date | null>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PromoCode.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    discountType: { type: DataTypes.ENUM('percentage', 'fixed'), allowNull: false, field: 'discount_type' },
    discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: 'discount_value' },
    minOrderValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0, field: 'min_order_value' },
    usageLimit: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null, field: 'usage_limit' },
    usedCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'used_count' },
    validFrom: { type: DataTypes.DATE, allowNull: true, defaultValue: null, field: 'valid_from' },
    validUntil: { type: DataTypes.DATE, allowNull: true, defaultValue: null, field: 'valid_until' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, modelName: 'PromoCode', tableName: 'promo_codes', timestamps: true, indexes: [{ unique: true, fields: ['code'] }] }
);

const iso = (v: Date | null | undefined) => (v ? new Date(v).toISOString() : null);
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const toPromoCode = (promo: PromoCode) => ({
  id: promo.id,
  code: promo.code,
  discountType: promo.discountType,
  discountValue: num(promo.discountValue),
  minOrderValue: num(promo.minOrderValue),
  usageLimit: promo.usageLimit === null || promo.usageLimit === undefined ? null : num(promo.usageLimit),
  usedCount: num(promo.usedCount),
  validFrom: iso(promo.validFrom),
  validUntil: iso(promo.validUntil),
  isActive: Boolean(promo.isActive),
  createdAt: iso(promo.createdAt) || '',
  updatedAt: iso(promo.updatedAt) || '',
});

const DEFAULT_PROMOS = [
  { code: 'BHARAT10', discountType: 'percentage' as const, discountValue: 10, minOrderValue: 999, usageLimit: 2500, usedCount: 1842, validFrom: '2026-01-01T00:00:00.000Z', validUntil: '2026-12-31T23:59:59.000Z', isActive: true },
  { code: 'FIRSTORDER', discountType: 'percentage' as const, discountValue: 15, minOrderValue: 1499, usageLimit: 1200, usedCount: 1187, validFrom: '2026-02-01T00:00:00.000Z', validUntil: '2026-12-31T23:59:59.000Z', isActive: true },
  { code: 'HOLI25', discountType: 'percentage' as const, discountValue: 25, minOrderValue: 1999, usageLimit: 800, usedCount: 800, validFrom: '2026-03-01T00:00:00.000Z', validUntil: '2026-03-31T23:59:59.000Z', isActive: false },
  { code: 'FREESHIP', discountType: 'fixed' as const, discountValue: 99, minOrderValue: 799, usageLimit: null, usedCount: 3246, validFrom: '2026-04-01T00:00:00.000Z', validUntil: null, isActive: true },
  { code: 'SUMMER20', discountType: 'percentage' as const, discountValue: 20, minOrderValue: 1299, usageLimit: 1500, usedCount: 1500, validFrom: '2026-04-15T00:00:00.000Z', validUntil: '2026-06-30T23:59:59.000Z', isActive: false },
  { code: 'MONSOON15', discountType: 'percentage' as const, discountValue: 15, minOrderValue: 999, usageLimit: 1000, usedCount: 742, validFrom: '2026-07-01T00:00:00.000Z', validUntil: '2026-09-30T23:59:59.000Z', isActive: false },
  { code: 'INDIE75', discountType: 'fixed' as const, discountValue: 75, minOrderValue: 749, usageLimit: 500, usedCount: 498, validFrom: '2026-08-10T00:00:00.000Z', validUntil: '2026-08-17T23:59:59.000Z', isActive: true },
  { code: 'BHARATSE500', discountType: 'fixed' as const, discountValue: 500, minOrderValue: 4999, usageLimit: 300, usedCount: 211, validFrom: '2026-09-01T00:00:00.000Z', validUntil: '2026-12-31T23:59:59.000Z', isActive: true },
  { code: 'NAVRATRI30', discountType: 'percentage' as const, discountValue: 30, minOrderValue: 2499, usageLimit: 600, usedCount: 574, validFrom: '2026-10-10T00:00:00.000Z', validUntil: '2026-10-24T23:59:59.000Z', isActive: false },
  { code: 'DIWALI25', discountType: 'percentage' as const, discountValue: 25, minOrderValue: 1999, usageLimit: 2000, usedCount: 1365, validFrom: '2026-11-01T00:00:00.000Z', validUntil: '2026-11-20T23:59:59.000Z', isActive: false },
  { code: 'WINTER12', discountType: 'percentage' as const, discountValue: 12, minOrderValue: 899, usageLimit: null, usedCount: 286, validFrom: '2026-11-21T00:00:00.000Z', validUntil: '2027-01-31T23:59:59.000Z', isActive: true },
  { code: 'SALE200', discountType: 'fixed' as const, discountValue: 200, minOrderValue: 2999, usageLimit: 450, usedCount: 93, validFrom: '2026-11-25T00:00:00.000Z', validUntil: '2026-12-26T23:59:59.000Z', isActive: true },
];

export async function ensureDefaultPromoCodes(): Promise<void> {
  if (await PromoCode.count()) return;
  await PromoCode.bulkCreate(DEFAULT_PROMOS.map((p) => ({
    ...p,
    validFrom: p.validFrom ? new Date(p.validFrom) : null,
    validUntil: p.validUntil ? new Date(p.validUntil) : null,
  })));
  console.log(`[DB] ${DEFAULT_PROMOS.length} default promo codes seeded`);
}

export default PromoCode;
