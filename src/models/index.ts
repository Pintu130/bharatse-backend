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
import BulkOrderEnquiry from './bulkOrderEnquiry.model';
import ContactEnquiry from './contactEnquiry.model';
import NewsletterSubscriber from './newsletterSubscriber.model';
import SiteSetting from './siteSetting.model';
import PromoCode, { toPromoCode, ensureDefaultPromoCodes } from './promoCode.model';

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

export { sequelize, Admin, User, Otp, Address, CmsPage, HeroSetting, Category, Size, Brand, Product, Review, Order, OrderItem, DeliveryZone, DeliveryPincode, DeliveryWeightSlab, DeliveryZoneRate, CartItem, BulkOrderEnquiry, ContactEnquiry, NewsletterSubscriber, SiteSetting, PromoCode, toPromoCode };
export { ensureDefaultPromoCodes };
export { seedDefaultAdmin } from './admin.model';
export { ensureDefaultCmsPages } from './cmsPage.model';
export { ensureDefaultHero } from './hero.model';
export { ensureDefaultSiteSettings, getSiteSettings } from './siteSetting.model';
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
  if (zoneCount === 0 || slabCount === 0) {
    const rate = await DeliveryZoneRate.findOne({ where: { zoneId: zone.id, weightSlabId: slab.id } });
    if (!rate) await DeliveryZoneRate.create({ zoneId: zone.id, weightSlabId: slab.id, baseCharge: 0, codCharge: 0, freeDeliveryAbove: null, isActive: true });
  }
}

export const syncDatabase = async (): Promise<void> => {
  await sequelize.sync({ alter: false });
  const qi = sequelize.getQueryInterface();
  const cols = (await qi.describeTable('products')) as Record<string, unknown>;
  const { DataTypes } = await import('sequelize');
  const ensure = async (name: string, spec: object) => { if (!(name in cols)) { await qi.addColumn('products', name, spec as never); console.log(`[DB] products.${name} column added`); } };
  await ensure('sku', { type: DataTypes.STRING(80), allowNull: true, unique: true });
  await ensure('short_description', { type: DataTypes.TEXT, allowNull: true });
  await ensure('product_details', { type: DataTypes.TEXT, allowNull: true });
  await ensure('material_care', { type: DataTypes.TEXT, allowNull: true });
  await ensure('size_fit', { type: DataTypes.TEXT, allowNull: true });
  await ensure('size_id', { type: DataTypes.UUID, allowNull: true });
  await ensure('weight', { type: DataTypes.DECIMAL(10, 3), allowNull: true });
  await ensure('length', { type: DataTypes.DECIMAL(10, 2), allowNull: true });
  await ensure('width', { type: DataTypes.DECIMAL(10, 2), allowNull: true });
  await ensure('height', { type: DataTypes.DECIMAL(10, 2), allowNull: true });
  await ensure('sale_price', { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: null });
  await ensure('meta_description', { type: DataTypes.TEXT, allowNull: true, defaultValue: null });
  await ensure('fabric', { type: DataTypes.STRING(120), allowNull: true, defaultValue: null });
  const userCols = (await qi.describeTable('users')) as Record<string, unknown>;
  if (!('avatar' in userCols)) { await qi.addColumn('users', 'avatar', { type: DataTypes.TEXT, allowNull: true, defaultValue: null } as never); console.log('[DB] users.avatar column added'); }
  if (!('avatar_public_id' in userCols)) { await qi.addColumn('users', 'avatar_public_id', { type: DataTypes.STRING(255), allowNull: true, defaultValue: null } as never); console.log('[DB] users.avatar_public_id column added'); }
  const reviewCols = (await qi.describeTable('reviews')) as Record<string, unknown>;
  if (!('title' in reviewCols)) { await qi.addColumn('reviews', 'title', { type: DataTypes.STRING(120), allowNull: true, defaultValue: null } as never); console.log('[DB] reviews.title column added'); }
  if (!('is_anonymous' in reviewCols)) { await qi.addColumn('reviews', 'is_anonymous', { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false } as never); console.log('[DB] reviews.is_anonymous column added'); }
  if (!('is_verified_purchase' in reviewCols)) { await qi.addColumn('reviews', 'is_verified_purchase', { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false } as never); console.log('[DB] reviews.is_verified_purchase column added'); }
  if (!('status' in reviewCols)) { await qi.addColumn('reviews', 'status', { type: DataTypes.ENUM('visible', 'hidden'), allowNull: false, defaultValue: 'visible' } as never); console.log('[DB] reviews.status column added'); }
  const orderItemCols = (await qi.describeTable('order_items')) as Record<string, unknown>;
  if (!('size' in orderItemCols)) { await qi.addColumn('order_items', 'size', { type: DataTypes.STRING(60), allowNull: true, defaultValue: null } as never); console.log('[DB] order_items.size column added'); }
  if (!('color' in orderItemCols)) { await qi.addColumn('order_items', 'color', { type: DataTypes.STRING(60), allowNull: true, defaultValue: null } as never); console.log('[DB] order_items.color column added'); }
  const orderCols = (await qi.describeTable('orders')) as Record<string, unknown>;
  if (!('payment_method' in orderCols)) { await qi.addColumn('orders', 'payment_method', { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'COD' } as never); console.log('[DB] orders.payment_method column added'); }
  if (!('payment_status' in orderCols)) { await qi.addColumn('orders', 'payment_status', { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'pending' } as never); console.log('[DB] orders.payment_status column added'); }
  if (!('payment_provider' in orderCols)) { await qi.addColumn('orders', 'payment_provider', { type: DataTypes.STRING(40), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.payment_provider column added'); }
  if (!('payment_provider_order_id' in orderCols)) { await qi.addColumn('orders', 'payment_provider_order_id', { type: DataTypes.STRING(120), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.payment_provider_order_id column added'); }
  if (!('payment_provider_payment_id' in orderCols)) { await qi.addColumn('orders', 'payment_provider_payment_id', { type: DataTypes.STRING(120), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.payment_provider_payment_id column added'); }
  if (!('payment_provider_signature' in orderCols)) { await qi.addColumn('orders', 'payment_provider_signature', { type: DataTypes.STRING(255), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.payment_provider_signature column added'); }
  if (!('paid_at' in orderCols)) { await qi.addColumn('orders', 'paid_at', { type: DataTypes.DATE, allowNull: true, defaultValue: null } as never); console.log('[DB] orders.paid_at column added'); }
  if (!('refund_id' in orderCols)) { await qi.addColumn('orders', 'refund_id', { type: DataTypes.STRING(120), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.refund_id column added'); }
  if (!('refund_amount' in orderCols)) { await qi.addColumn('orders', 'refund_amount', { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.refund_amount column added'); }
  if (!('refunded_at' in orderCols)) { await qi.addColumn('orders', 'refunded_at', { type: DataTypes.DATE, allowNull: true, defaultValue: null } as never); console.log('[DB] orders.refunded_at column added'); }
  if (!('refund_note' in orderCols)) { await qi.addColumn('orders', 'refund_note', { type: DataTypes.STRING(255), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.refund_note column added'); }
  if (!('promo_code' in orderCols)) { await qi.addColumn('orders', 'promo_code', { type: DataTypes.STRING(50), allowNull: true, defaultValue: null } as never); console.log('[DB] orders.promo_code column added'); }
  if (!('discount' in orderCols)) { await qi.addColumn('orders', 'discount', { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 } as never); console.log('[DB] orders.discount column added'); }
  const catCols = (await qi.describeTable('categories')) as Record<string, unknown>;
  if (!('image' in catCols)) { await qi.addColumn('categories', 'image', { type: DataTypes.TEXT, allowNull: true, defaultValue: null } as never); console.log('[DB] categories.image column added'); }
  if (!('banner' in catCols)) { await qi.addColumn('categories', 'banner', { type: DataTypes.TEXT, allowNull: true, defaultValue: null } as never); console.log('[DB] categories.banner column added'); }
  if (!('seo_title' in catCols)) { await qi.addColumn('categories', 'seo_title', { type: DataTypes.STRING(160), allowNull: true, defaultValue: null } as never); console.log('[DB] categories.seo_title column added'); }
  if (!('seo_description' in catCols)) { await qi.addColumn('categories', 'seo_description', { type: DataTypes.TEXT, allowNull: true, defaultValue: null } as never); console.log('[DB] categories.seo_description column added'); }
  if (!('sort_order' in catCols)) { await qi.addColumn('categories', 'sort_order', { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } as never); console.log('[DB] categories.sort_order column added'); }
  if (!('trending' in catCols)) { await qi.addColumn('categories', 'trending', { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false } as never); console.log('[DB] categories.trending column added'); }
  const brandCols = (await qi.describeTable('brands')) as Record<string, unknown>;
  if (!('logo' in brandCols)) { await qi.addColumn('brands', 'logo', { type: DataTypes.TEXT, allowNull: true, defaultValue: null } as never); console.log('[DB] brands.logo column added'); }
  if (!('seo_title' in brandCols)) { await qi.addColumn('brands', 'seo_title', { type: DataTypes.STRING(160), allowNull: true, defaultValue: null } as never); console.log('[DB] brands.seo_title column added'); }
  if (!('seo_description' in brandCols)) { await qi.addColumn('brands', 'seo_description', { type: DataTypes.TEXT, allowNull: true, defaultValue: null } as never); console.log('[DB] brands.seo_description column added'); }
  const sizeCols = (await qi.describeTable('sizes')) as Record<string, unknown>;
  if (!('sort_order' in sizeCols)) { await qi.addColumn('sizes', 'sort_order', { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } as never); console.log('[DB] sizes.sort_order column added'); }
  // hero_settings is now a key-value store (hero.model.ts owns its own sync in ensureDefaultHero)
  await BulkOrderEnquiry.sync();
  await ContactEnquiry.sync();
  await NewsletterSubscriber.sync();
  await PromoCode.sync();
  await ensureDefaultPromoCodes();
  const bulkOrderCols = (await qi.describeTable('bulk_order_enquiries')) as Record<string, unknown>;
  if (!('categories' in bulkOrderCols)) { await qi.addColumn('bulk_order_enquiries', 'categories', { type: DataTypes.JSONB, allowNull: false, defaultValue: [] } as never); console.log('[DB] bulk_order_enquiries.categories column added'); }
  console.log('[DB] Schema synced');
};

