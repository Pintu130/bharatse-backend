import { DataTypes, Model, type CreationOptional } from 'sequelize';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { sequelize } from '../config/db';
import { ENV } from '../config/env';

export type AdminRole = 'super_admin' | 'admin';

class Admin extends Model {
  declare id: CreationOptional<string>;
  declare email: string;
  declare passwordHash: string;
  declare name: string;
  declare role: CreationOptional<AdminRole>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;

  async comparePassword(plain: string): Promise<boolean> {
    return bcrypt.compare(plain, this.passwordHash);
  }
}

Admin.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Admin',
    },
    role: {
      type: DataTypes.ENUM('super_admin', 'admin'),
      allowNull: false,
      defaultValue: 'admin',
    },
  },
  {
    sequelize,
    modelName: 'Admin',
    tableName: 'admins',
    timestamps: true,
    hooks: {
      beforeCreate: async (admin: Admin) => {
        admin.passwordHash = await bcrypt.hash(admin.passwordHash, 10);
      },
      beforeUpdate: async (admin: Admin) => {
        if (admin.changed('passwordHash')) {
          admin.passwordHash = await bcrypt.hash(admin.passwordHash, 10);
        }
      },
    },
  }
);

export async function seedDefaultAdmin(): Promise<void> {
  const count = await Admin.count();
  if (count > 0) return;

  const generatedPassword = randomBytes(12).toString('base64url');
  await Admin.create({
    email: ENV.ADMIN.EMAIL,
    passwordHash: generatedPassword,
    name: 'Super Admin',
    role: 'super_admin',
  });
  console.log(
    `[Seed] Default admin created: ${ENV.ADMIN.EMAIL}. Generated password (note it down, change it after first login): ${generatedPassword}`
  );
}

export default Admin;
