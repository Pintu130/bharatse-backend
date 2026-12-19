import { DataTypes, Model, type CreationOptional } from 'sequelize';
import { sequelize } from '../config/db';

class NewsletterSubscriber extends Model {
  declare id: CreationOptional<string>;
  declare email: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

NewsletterSubscriber.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    modelName: 'NewsletterSubscriber',
    tableName: 'newsletter_subscribers',
    timestamps: true,
    underscored: true,
    indexes: [{ unique: true, fields: ['email'] }, { fields: ['created_at'] }],
  }
);

export default NewsletterSubscriber;
