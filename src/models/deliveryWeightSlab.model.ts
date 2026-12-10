import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class DeliveryWeightSlab extends Model {
  declare id: CreationOptional<string>;
  declare minWeightKg: number;
  declare maxWeightKg: number | null;
  declare label: string;
  declare sortOrder: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

DeliveryWeightSlab.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    minWeightKg: { type: DataTypes.DECIMAL(10, 3), allowNull: false, defaultValue: 0 },
    maxWeightKg: { type: DataTypes.DECIMAL(10, 3), allowNull: true },
    label: { type: DataTypes.STRING(120), allowNull: false },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { sequelize, modelName: 'DeliveryWeightSlab', tableName: 'delivery_weight_slabs', timestamps: true }
);

export default DeliveryWeightSlab;
