import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class BulkOrderEnquiry extends Model {
  declare id: CreationOptional<string>;
  declare name: string;
  declare email: string;
  declare phone: string;
  declare role: string | null;
  declare quantity: string | null;
  declare categories: string[] | null;
  declare message: string | null;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

BulkOrderEnquiry.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(160), allowNull: false },
    email: { type: DataTypes.STRING(160), allowNull: false },
    phone: { type: DataTypes.STRING(40), allowNull: false },
    role: { type: DataTypes.STRING(120), allowNull: true },
    quantity: { type: DataTypes.STRING(120), allowNull: true },
    categories: { type: DataTypes.JSONB, allowNull: true, defaultValue: [] },
    message: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'BulkOrderEnquiry',
    tableName: 'bulk_order_enquiries',
    timestamps: true,
    indexes: [
      { fields: ['createdAt'] },
      { fields: ['email'] },
      { fields: ['phone'] },
    ],
  }
);

export default BulkOrderEnquiry;
