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
import Review from './review.model';
import Order from './order.model';
import OrderItem from './orderItem.model';
import DeliveryZone from './deliveryZone.model';
import DeliveryPincode from './deliveryPincode.model';
import DeliveryWeightSlab from './deliveryWeightSlab.model';
import DeliveryZoneRate from './deliveryZoneRate.model';
import CartItem from './cartItem.model';

User.hasMany(Address, { foreignKey: 'userId', as: 'addresses', onDelete: 'CASCADE' });
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
User.hasMany(Review, { foreignKey: 'userId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews', onDelete: 'SET NULL' });
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
User.hasMany(Order, { foreignKey: 'userId', as: 'orders', onDelete: 'CASCADE' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems', onDelete: 'SET NULL' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
DeliveryZone.hasMany(DeliveryPincode, { foreignKey: 'zoneId', as: 'pincodes', onDelete: 'SET NULL' });
DeliveryPincode.belongsTo(DeliveryZone, { foreignKey: 'zoneId', as: 'zone' });
DeliveryZone.hasMany(DeliveryZoneRate, { foreignKey: 'zoneId', as: 'rates', onDelete: 'CASCADE' });
DeliveryZoneRate.belongsTo(DeliveryZone, { foreignKey: 'zoneId', as: 'zone' });
DeliveryWeightSlab.hasMany(DeliveryZoneRate, { foreignKey: 'weightSlabId', as: 'rates', onDelete: 'CASCADE' });
DeliveryZoneRate.belongsTo(DeliveryWeightSlab, { foreignKey: 'weightSlabId', as: 'slab' });
User.hasMany(CartItem, { foreignKey: 'userId', as: 'cartItems', onDelete: 'CASCADE' });
CartItem.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Product.hasMany(CartItem, { foreignKey: 'productId', as: 'cartItems', onDelete: 'CASCADE' });
CartItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

export { sequelize, Admin, User, Otp, Address, CmsPage, HeroSetting, Category, Size, Brand, Product, Review, Order, OrderItem, DeliveryZone, DeliveryPincode, DeliveryWeightSlab, DeliveryZoneRate, CartItem };
export { seedDefaultAdmin } from './admin.model';
export { ensureDefaultCmsPages } from './cmsPage.model';
export { ensureDefaultHero } from './hero.model';
export async function ensureDefaultDeliverySetup(): Promise<void> {
  const zoneCount = await DeliveryZone.count();
  let zone = await DeliveryZone.findOne({ where: { code: 'ALL' } });
  if (!zone) {
    zone = await DeliveryZone.create({ code: 'ALL', name: 'All India', estimatedDays: 5, isActive: true });
  }
  const slabCount = await DeliveryWeightSlab.count();
  let slab = await DeliveryWeightSlab.findOne({ order: [['sortOrder', 'ASC']] });
  if (!slab) {
    slab = await DeliveryWeightSlab.create({ minWeightKg: 0, maxWeightKg: null, label: 'Standard', sortOrder: 1, isActive: true });
  }
  const rate = await DeliveryZoneRate.findOne({ where: { zoneId: zone.id, weightSlabId: slab.id } });
  if (!rate) {
    await DeliveryZoneRate.create({ zoneId: zone.id, weightSlabId: slab.id, baseRate: 49, additionalRatePerHalfKg: 0 });
  } else if (zoneCount === 0 || slabCount === 0) {
    await rate.update({ baseRate: 49, additionalRatePerHalfKg: 0 });
  }
}

export async function syncDatabase(force = false, alter = false): Promise<void> {
  await sequelize.sync({ force, alter });
  await sequelize.authenticate();
  console.log('[DB] Tables synced successfully');
}
