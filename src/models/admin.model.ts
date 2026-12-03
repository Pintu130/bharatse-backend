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
  const email = ENV.ADMIN.EMAIL.toLowerCase().trim();
  const configuredPassword = ENV.ADMIN.PASSWORD;

  if (configuredPassword && configuredPassword.length < 6) {
    throw new Error('ADMIN_PASSWORD must be at least 6 characters');
  }

  let admin = await Admin.findOne({ where: { email } });
  if (!admin) {
    admin = await Admin.findOne({ where: { role: 'super_admin' } });
  }

  if (!admin) {
    const password = configuredPassword || randomBytes(12).toString('base64url');
    await Admin.create({
      email,
      passwordHash: password,
      name: 'Super Admin',
      role: 'super_admin',
    });
    if (configuredPassword) {
      console.log(`[Seed] Default admin created from env: ${email}`);
    } else {
      console.log(
        `[Seed] Default admin created: ${email}. Generated password (note it down, change it after first login): ${password}`
      );
    }
    return;
  }

  const changes: string[] = [];
  if (admin.email !== email) {
    admin.email = email;
    changes.push('email');
  }
  if (admin.role !== 'super_admin') {
    admin.role = 'super_admin';
    changes.push('role');
  }
  if (
    configuredPassword &&
    !(await admin.comparePassword(configuredPassword))
  ) {
    admin.passwordHash = configuredPassword;
    changes.push('password');
  }

  if (changes.length > 0) {
    await admin.save();
    console.log(`[Seed] Default admin updated from env (${changes.join(', ')}): ${email}`);
  }
}

export default Admin;
