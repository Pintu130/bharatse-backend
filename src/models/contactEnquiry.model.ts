import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';

class ContactEnquiry extends Model<
  InferAttributes<ContactEnquiry>,
  InferCreationAttributes<ContactEnquiry>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare email: string;
  declare phone: string | null;
  declare subject: string | null;
  declare message: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ContactEnquiry.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false },
    phone: { type: DataTypes.STRING(30), allowNull: true, defaultValue: null },
    subject: { type: DataTypes.STRING(200), allowNull: true, defaultValue: null },
    message: { type: DataTypes.TEXT, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    modelName: 'ContactEnquiry',
    tableName: 'contact_enquiries',
    timestamps: true,
    underscored: true,
    indexes: [{ fields: ['created_at'] }, { fields: ['email'] }],
  }
);

export default ContactEnquiry;

