import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes } from 'sequelize';
import { sequelize } from '../config/db';

class OrderItem extends Model<InferAttributes<OrderItem>, InferCreationAttributes<OrderItem>> {
  declare id: CreationOptional<string>;
  declare orderId: string;
  declare productId: string | null;
  declare productSlug: string;
  declare productName: string;
  declare productImage: string | null;
  declare category: string | null;
  declare quantity: number;
  declare unitPrice: number;
  declare lineTotal: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

OrderItem.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    orderId: { type: DataTypes.UUID, allowNull: false },
    productId: { type: DataTypes.UUID, allowNull: true },
    productSlug: { type: DataTypes.STRING(220), allowNull: false },
    productName: { type: DataTypes.STRING(220), allowNull: false },
    productImage: { type: DataTypes.STRING(500), allowNull: true },
    category: { type: DataTypes.STRING(120), allowNull: true },
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    lineTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, modelName: 'OrderItem', tableName: 'order_items', timestamps: true, indexes: [{ fields: ['orderId'] }, { fields: ['productSlug'] }, { fields: ['productId'] }] }
);

export default OrderItem;
