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

export default PromoCode;
