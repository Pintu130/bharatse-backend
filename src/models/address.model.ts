import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class Address extends Model {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare label: string | null;
  declare houseNo: string;
  declare street: string;
  declare city: string;
  declare state: string;
  declare pincode: string;
  declare isDefault: CreationOptional<boolean>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Address.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    label: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    houseNo: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    street: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    state: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    pincode: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    sequelize,
    modelName: 'Address',
    tableName: 'user_addresses',
    timestamps: true,
    indexes: [{ fields: ['userId'] }],
  }
);

export default Address;
