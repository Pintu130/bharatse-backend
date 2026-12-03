import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

export type SessionPrincipal = 'user' | 'admin';

class RefreshSession extends Model {
  declare id: CreationOptional<string>;
  declare subjectId: string;
  declare subjectType: SessionPrincipal;
  declare jti: string;
  declare tokenHash: string;
  declare expiresAt: Date;
  declare revokedAt: Date | null;
  declare replacedByJti: string | null;
  declare ip: string | null;
  declare userAgent: string | null;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

RefreshSession.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    subjectId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    subjectType: {
      type: DataTypes.ENUM('user', 'admin'),
      allowNull: false,
    },
    jti: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    tokenHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    replacedByJti: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ip: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'RefreshSession',
    tableName: 'refresh_sessions',
    timestamps: true,
    indexes: [
      { unique: true, fields: ['jti'] },
      { fields: ['subjectId', 'subjectType'] },
    ],
  }
);

export default RefreshSession;
