import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes } from 'sequelize';
import { sequelize } from '../config/db';

export type OrderStatus = 'Processing' | 'Out for delivery' | 'Delivered' | 'Cancelled';

class Order extends Model<InferAttributes<Order>, InferCreationAttributes<Order>> {
  declare id: CreationOptional<string>;
  declare orderNumber: string;
  declare userId: string;
  declare status: CreationOptional<OrderStatus>;
  declare paymentMethod: CreationOptional<string>;
  declare paymentStatus: CreationOptional<string>;
  declare paymentProvider: CreationOptional<string | null>;
  declare paymentProviderOrderId: CreationOptional<string | null>;
  declare paymentProviderPaymentId: CreationOptional<string | null>;
  declare paymentProviderSignature: CreationOptional<string | null>;
  declare paidAt: CreationOptional<Date | null>;
  declare refundId: CreationOptional<string | null>;
  declare refundAmount: CreationOptional<number | null>;
  declare refundedAt: CreationOptional<Date | null>;
  declare refundNote: CreationOptional<string | null>;
  declare customerName: string;
  declare customerPhone: string | null;
  declare customerEmail: string | null;
  declare addressLine1: string;
  declare addressLine2: string | null;
  declare city: string;
  declare state: string;
  declare pincode: string;
  declare subtotal: number;
  declare discount: CreationOptional<number>;
  declare promoCode: CreationOptional<string | null>;
  declare shipping: number;
  declare tax: number;
  declare total: number;
  declare placedAt: CreationOptional<Date>;
  declare deliveredAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Order.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    orderNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.ENUM('Processing', 'Out for delivery', 'Delivered', 'Cancelled'), allowNull: false, defaultValue: 'Processing' },
    paymentMethod: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Online' },
    paymentStatus: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Pending' },
    paymentProvider: { type: DataTypes.STRING(40), allowNull: true, field: 'payment_provider', defaultValue: null },
    paymentProviderOrderId: { type: DataTypes.STRING(120), allowNull: true, field: 'payment_provider_order_id', defaultValue: null },
    paymentProviderPaymentId: { type: DataTypes.STRING(120), allowNull: true, field: 'payment_provider_payment_id', defaultValue: null },
    paymentProviderSignature: { type: DataTypes.STRING(255), allowNull: true, field: 'payment_provider_signature', defaultValue: null },
    paidAt: { type: DataTypes.DATE, allowNull: true, field: 'paid_at', defaultValue: null },
    refundId: { type: DataTypes.STRING(120), allowNull: true, field: 'refund_id', defaultValue: null },
    refundAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true, field: 'refund_amount', defaultValue: null },
    refundedAt: { type: DataTypes.DATE, allowNull: true, field: 'refunded_at', defaultValue: null },
    refundNote: { type: DataTypes.STRING(255), allowNull: true, field: 'refund_note', defaultValue: null },
    customerName: { type: DataTypes.STRING(160), allowNull: false },
    customerPhone: { type: DataTypes.STRING(30), allowNull: true },
    customerEmail: { type: DataTypes.STRING(160), allowNull: true },
    addressLine1: { type: DataTypes.STRING(255), allowNull: false },
    addressLine2: { type: DataTypes.STRING(255), allowNull: true },
    city: { type: DataTypes.STRING(120), allowNull: false },
    state: { type: DataTypes.STRING(120), allowNull: false },
    pincode: { type: DataTypes.STRING(12), allowNull: false },
    subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    discount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0, field: 'discount' },
    promoCode: { type: DataTypes.STRING(50), allowNull: true, defaultValue: null, field: 'promo_code' },
    shipping: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    tax: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    placedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deliveredAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, modelName: 'Order', tableName: 'orders', timestamps: true, indexes: [{ fields: ['userId'] }, { fields: ['status'] }, { unique: true, fields: ['orderNumber'] }] }
);

export default Order;
