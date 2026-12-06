import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class Category extends Model {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  declare parentId: string | null;
  declare image: string | null;
  declare banner: string | null;
  declare description: string | null;
  declare seoTitle: string | null;
  declare seoDescription: string | null;
  declare isActive: CreationOptional<boolean>;
  declare trending: CreationOptional<boolean>;
  declare sortOrder: CreationOptional<number>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Category.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
    parentId: { type: DataTypes.UUID, allowNull: true, references: { model: 'categories', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
    image: { type: DataTypes.TEXT, allowNull: true },
    banner: { type: DataTypes.TEXT, allowNull: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    seoTitle: { type: DataTypes.STRING(255), allowNull: true },
    seoDescription: { type: DataTypes.TEXT, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    trending: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  },
  {
    sequelize,
    modelName: 'Category',
    tableName: 'categories',
    timestamps: true,
    indexes: [
      { unique: true, fields: ['slug'] },
      { fields: ['parentId'] },
      { fields: ['isActive'] },
      { fields: ['createdAt'] },
    ],
  }
);

export default Category;
