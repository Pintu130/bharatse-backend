import { sequelize } from '../config/db';
import Admin from './admin.model';
import User from './user.model';
import Otp from './otp.model';
import Address from './address.model';

User.hasMany(Address, {
  foreignKey: 'userId',
  as: 'addresses',
  onDelete: 'CASCADE',
});
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export { sequelize, Admin, User, Otp, Address };
export { seedDefaultAdmin } from './admin.model';

export async function syncDatabase(force = false, alter = false): Promise<void> {
  await sequelize.sync({ force, alter });
  await sequelize.authenticate();
  console.log('[DB] Tables synced successfully');
}
