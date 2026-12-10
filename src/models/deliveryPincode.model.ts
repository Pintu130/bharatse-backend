import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class DeliveryPincode extends Model {
  declare id: CreationOptional<string>;
  declare pincode: string;
  declare city: string;
  declare state: string;
  declare zoneId: string | null;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

DeliveryPincode.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    pincode: { type: DataTypes.STRING(6), allowNull: false, unique: true },
    city: { type: DataTypes.STRING(120), allowNull: false },
    state: { type: DataTypes.STRING(120), allowNull: false },
    zoneId: { type: DataTypes.UUID, allowNull: true },
  },
  { sequelize, modelName: 'DeliveryPincode', tableName: 'delivery_pincodes', timestamps: true, indexes: [{ unique: true, fields: ['pincode'] }, { fields: ['zoneId'] }, { fields: ['state'] }, { fields: ['city'] }] }
);

export default DeliveryPincode;
