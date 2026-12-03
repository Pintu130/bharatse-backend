import { sequelize } from '../config/db';
import Admin from './admin.model';
import User from './user.model';
import Otp from './otp.model';

export { sequelize, Admin, User, Otp };
export { seedDefaultAdmin } from './admin.model';

export async function syncDatabase(force = false, alter = false): Promise<void> {
  await sequelize.sync({ force, alter });
  await sequelize.authenticate();
  console.log('[DB] Tables synced successfully');
}
