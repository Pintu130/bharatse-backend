import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class DeliveryZone extends Model {
  declare id: CreationOptional<string>;
  declare code: string;
  declare name: string;
  declare estimatedDays: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

DeliveryZone.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(160), allowNull: false },
    estimatedDays: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { sequelize, modelName: 'DeliveryZone', tableName: 'delivery_zones', timestamps: true, indexes: [{ unique: true, fields: ['code'] }] }
);

export default DeliveryZone;
