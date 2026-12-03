import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

export type OtpPurpose =
  | 'user_login'
  | 'password_reset'
  | 'email_change'
  | 'phone_change';

class Otp extends Model {
  declare id: CreationOptional<string>;
  declare email: string | null;
  declare phone: string | null;
  declare purpose: OtpPurpose;
  declare codeHash: string | null;
  declare sessionId: string | null;
  declare attempts: CreationOptional<number>;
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
      allowNull: true,
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    purpose: {
      type: DataTypes.ENUM(
        'user_login',
        'password_reset',
        'email_change',
        'phone_change'
      ),
      allowNull: false,
    },
    codeHash: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    sessionId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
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
    indexes: [
      { fields: ['email', 'purpose'] },
      { fields: ['phone', 'purpose'] },
    ],
  }
);

export default Otp;
