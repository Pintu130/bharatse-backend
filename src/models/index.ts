import { sequelize } from '../config/db';
import Admin from './admin.model';
import User from './user.model';
import Otp from './otp.model';
import Address from './address.model';
import CmsPage from './cmsPage.model';
import HeroSetting from './hero.model';
import Category from './category.model';
import Size from './size.model';
import Brand from './brand.model';
import Product from './product.model';

User.hasMany(Address, {
  foreignKey: 'userId',
  as: 'addresses',
  onDelete: 'CASCADE',
});
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

export { sequelize, Admin, User, Otp, Address, CmsPage, HeroSetting, Category, Size, Brand, Product };
export { seedDefaultAdmin } from './admin.model';
export { ensureDefaultCmsPages } from './cmsPage.model';
export { ensureDefaultHero } from './hero.model';
export { } from './category.model';

export async function syncDatabase(force = false, alter = false): Promise<void> {
  await sequelize.sync({ force, alter });
  await sequelize.authenticate();
  console.log('[DB] Tables synced successfully');
}





