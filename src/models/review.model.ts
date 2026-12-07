import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class Review extends Model {
  declare id: CreationOptional<string>;
  declare productId: string | null;
  declare productSlug: string;
  declare productName: string | null;
  declare userId: string;
  declare userName: string | null;
  declare rating: number;
  declare comment: string;
  declare isVisible: CreationOptional<boolean>;
  declare isVerifiedPurchase: CreationOptional<boolean>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Review.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'products', key: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    },
    productSlug: { type: DataTypes.STRING(280), allowNull: false },
    productName: { type: DataTypes.STRING(255), allowNull: true },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    userName: { type: DataTypes.STRING(160), allowNull: true },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1, max: 5 },
    },
    comment: { type: DataTypes.TEXT, allowNull: false },
    isVisible: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    isVerifiedPurchase: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
    timestamps: true,
    indexes: [
      { unique: true, fields: ['productSlug', 'userId'] },
      { fields: ['productId'] },
      { fields: ['userId'] },
      { fields: ['isVisible'] },
      { fields: ['createdAt'] },
    ],
  }
);

export default Review;
