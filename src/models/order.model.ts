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
  declare customerName: string;
  declare customerPhone: string | null;
  declare customerEmail: string | null;
  declare addressLine1: string;
  declare addressLine2: string | null;
  declare city: string;
  declare state: string;
  declare pincode: string;
  declare subtotal: number;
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
    paymentStatus: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Paid' },
    customerName: { type: DataTypes.STRING(160), allowNull: false },
    customerPhone: { type: DataTypes.STRING(30), allowNull: true },
    customerEmail: { type: DataTypes.STRING(160), allowNull: true },
    addressLine1: { type: DataTypes.STRING(255), allowNull: false },
    addressLine2: { type: DataTypes.STRING(255), allowNull: true },
    city: { type: DataTypes.STRING(120), allowNull: false },
    state: { type: DataTypes.STRING(120), allowNull: false },
    pincode: { type: DataTypes.STRING(12), allowNull: false },
    subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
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
