import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class DeliveryZoneRate extends Model {
  declare id: CreationOptional<string>;
  declare zoneId: string;
  declare weightSlabId: string;
  declare baseRate: number;
  declare additionalRatePerHalfKg: number | null;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

DeliveryZoneRate.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    zoneId: { type: DataTypes.UUID, allowNull: false },
    weightSlabId: { type: DataTypes.UUID, allowNull: false },
    baseRate: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    additionalRatePerHalfKg: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  },
  { sequelize, modelName: 'DeliveryZoneRate', tableName: 'delivery_zone_rates', timestamps: true, indexes: [{ unique: true, fields: ['zoneId', 'weightSlabId'] }] }
);

export default DeliveryZoneRate;
