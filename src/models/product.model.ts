import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class Product extends Model {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  declare sku: string;
  declare brand: string | null;
  declare gender: string | null;
  declare categoryId: string | null;
  declare categoryIds: CreationOptional<string[]>;
  declare description: string | null;
  declare price: number;
  declare costPrice: number | null;
  declare compareAtPrice: number | null;
  declare stock: CreationOptional<number>;
  declare lowStockThreshold: CreationOptional<number>;
  declare weightKg: number | null;
  declare lengthCm: number | null;
  declare widthCm: number | null;
  declare heightCm: number | null;
  declare images: CreationOptional<string[]>;
  declare sizes: CreationOptional<string[]>;
  declare colors: CreationOptional<string[]>;
  declare keywords: CreationOptional<string[]>;
  declare faqs: CreationOptional<Array<{ question: string; answer: string }>>;
  declare seoTitle: string | null;
  declare seoDescription: string | null;
  declare isActive: CreationOptional<boolean>;
  declare isFeatured: CreationOptional<boolean>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Product.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    slug: { type: DataTypes.STRING(280), allowNull: false, unique: true },
    sku: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    brand: { type: DataTypes.STRING(120), allowNull: true },
    gender: { type: DataTypes.STRING(30), allowNull: true },
    categoryId: { type: DataTypes.UUID, allowNull: true, references: { model: 'categories', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
    categoryIds: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    description: { type: DataTypes.TEXT, allowNull: true },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    costPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    compareAtPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    lowStockThreshold: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
    weightKg: { type: DataTypes.DECIMAL(10, 3), allowNull: true },
    lengthCm: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    widthCm: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    heightCm: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    images: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    sizes: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    colors: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    keywords: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    faqs: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    seoTitle: { type: DataTypes.STRING(255), allowNull: true },
    seoDescription: { type: DataTypes.TEXT, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  {
    sequelize,
    modelName: 'Product',
    tableName: 'products',
    timestamps: true,
    indexes: [
      { unique: true, fields: ['slug'] },
      { unique: true, fields: ['sku'] },
      { fields: ['categoryId'] },
      { fields: ['isActive'] },
      { fields: ['isFeatured'] },
      { fields: ['createdAt'] },
    ],
  }
);

export default Product;
