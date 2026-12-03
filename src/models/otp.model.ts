import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

export type OtpPurpose = 'user_login' | 'password_reset';

class Otp extends Model {
  declare id: CreationOptional<string>;
  declare email: string;
  declare purpose: OtpPurpose;
  declare codeHash: string;
  declare expiresAt: Date;
  declare consumedAt: Date | null;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

Otp.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    purpose: {
      type: DataTypes.ENUM('user_login', 'password_reset'),
      allowNull: false,
    },
    codeHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    consumedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Otp',
    tableName: 'otps',
    timestamps: true,
    indexes: [{ fields: ['email', 'purpose'] }],
  }
);

export default Otp;
