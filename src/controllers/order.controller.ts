import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { sequelize } from '../config/db';
import Order, { type OrderStatus } from '../models/order.model';
import OrderItem from '../models/orderItem.model';
import Product from '../models/product.model';
import User from '../models/user.model';
import Address from '../models/address.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { quoteShipping, assertServiceableOrThrow } from '../services/shipping.service';
import { assertValidPromoCode } from '../services/promo.service';
import { createGatewayOrder, getRazorpayKeyId, toPaise } from '../services/razorpay.service';

type OrderRow = InstanceType<typeof Order> & { items?: InstanceType<typeof OrderItem>[]; user?: InstanceType<typeof User> | null };
type OrderItemRow = InstanceType<typeof OrderItem>;

const iso = (v: Date | null | undefined) => (v ? new Date(v).toISOString() : null);
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function makeOrderNumber() {
  const d = new Date();
  const y = d.getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BS-${y}-${rand}`;
}

function trackingFor(status: OrderStatus, placedAt: Date, deliveredAt: Date | null, paymentStatus?: string) {
  const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const steps = [
    { label: 'Order placed', date: fmt(placedAt) },
    paymentStatus === 'Paid' || paymentStatus === 'Refunded'
      ? { label: 'Payment confirmed', date: fmt(placedAt) }
      : { label: 'Payment pending', date: 'Awaiting payment' },
  ];
  if (status === 'Cancelled') {
    steps.push({ label: 'Order cancelled', date: fmt(new Date()) });
    return steps;
  }
  if (status === 'Processing') {
    steps.push({ label: 'Packed', date: 'Processing' });
    return steps;
  }
  steps.push({ label: 'Packed', date: fmt(placedAt) });
  steps.push({ label: 'Shipped', date: fmt(placedAt) });
  if (status === 'Out for delivery' || status === 'Delivered') {
    steps.push({ label: 'Out for delivery', date: fmt(placedAt) });
  }
  if (status === 'Delivered') {
    steps.push({ label: 'Delivered', date: fmt(deliveredAt || new Date()) });
  }
  return steps;
}

const toItem = (item: OrderItemRow) => ({
  id: item.id,
  productId: item.productId,
  slug: item.productSlug,
  name: item.productName,
  image: item.productImage,
  category: item.category,
  quantity: item.quantity,
  price: num(item.unitPrice),
  lineTotal: num(item.lineTotal),
});

export const toOrder = (order: OrderRow) => ({
  id: order.id,
  orderNumber: order.orderNumber,
  status: order.status,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  paymentProvider: order.paymentProvider ?? null,
  paymentProviderOrderId: order.paymentProviderOrderId ?? null,
  paymentProviderPaymentId: order.paymentProviderPaymentId ?? null,
  paidAt: iso(order.paidAt),
  refundId: order.refundId ?? null,
  refundAmount: order.refundAmount === null || order.refundAmount === undefined ? null : num(order.refundAmount),
  refundedAt: iso(order.refundedAt),
  refundNote: order.refundNote ?? null,
  customerName: order.customerName,
  customerPhone: order.customerPhone,
  customerEmail: order.customerEmail,
  address: {
    line1: order.addressLine1,
    line2: order.addressLine2,
    city: order.city,
    state: order.state,
    pincode: order.pincode,
  },
  subtotal: num(order.subtotal),
  discount: num(order.discount),
  promoCode: order.promoCode ?? null,
  shipping: num(order.shipping),
  tax: num(order.tax),
  total: num(order.total),
  placedAt: iso(order.placedAt),
  deliveredAt: iso(order.deliveredAt),
  createdAt: iso(order.createdAt),
  items: (order.items || []).map(toItem),
  tracking: trackingFor(order.status, order.placedAt || order.createdAt || new Date(), order.deliveredAt, order.paymentStatus),
  user: order.user ? { id: order.user.id, name: order.user.name, email: order.user.email, phone: order.user.phone } : undefined,
});

async function generateUniqueOrderNumber() {
  for (let i = 0; i < 8; i += 1) {
    const candidate = makeOrderNumber();
    const exists = await Order.findOne({ where: { orderNumber: candidate }, attributes: ['id'] });
    if (!exists) return candidate;
  }
  return `BS-${Date.now()}`;
}

function formatAddressLine1(addr: { houseNo?: string | null; street?: string | null; line1?: string | null }) {
  const line1 = String(addr.line1 || '').trim();
  if (line1) return line1;
  return [addr.houseNo, addr.street].map((v) => String(v || '').trim()).filter(Boolean).join(', ');
}

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const user = req.userId ? await User.findByPk(req.userId) : null;
  if (!user || !user.isActive) throw new ApiError(404, 'User not found');

  const body = req.body as {
    items?: Array<{ productId?: string; slug?: string; quantity?: number }>;
    addressId?: string;
    saveAddress?: boolean;
    address?: { name?: string; phone?: string; email?: string; line1?: string; line2?: string; houseNo?: string; street?: string; city?: string; state?: string; pincode?: string; label?: string };
    paymentMethod?: string;
    promoCode?: string | null;
  };

  const itemsInput = Array.isArray(body.items) ? body.items : [];
  if (itemsInput.length === 0) throw new ApiError(400, 'Cart is empty');

  const normalized = itemsInput.map((it) => ({
    productId: String(it.productId || '').trim() || null,
    slug: String(it.slug || '').trim().toLowerCase(),
    quantity: Math.min(10, Math.max(1, Number(it.quantity) || 1)),
  }));
  if (normalized.some((it) => !it.productId && !it.slug)) throw new ApiError(400, 'Invalid cart item');

  const ids = normalized.map((it) => it.productId).filter(Boolean) as string[];
  const slugs = normalized.map((it) => it.slug).filter(Boolean);
  const orConds = [] as any[];
  if (ids.length) orConds.push({ id: { [Op.in]: ids } });
  if (slugs.length) orConds.push({ slug: { [Op.in]: slugs } });
  const products = orConds.length ? await Product.findAll({ where: { [Op.or]: orConds } as any }) : [];
  const byId = new Map(products.map((p) => [p.id, p]));
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const orderItems = normalized.map((it) => {
    const product = (it.productId && byId.get(it.productId)) || (it.slug && bySlug.get(it.slug)) || null;
    if (!product || !product.isActive) throw new ApiError(400, `Product unavailable: ${it.slug || it.productId}`);
    const unitPrice = num(product.price);
    return {
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      productImage: (product.images && product.images[0]) || null,
      category: null as string | null,
      quantity: it.quantity,
      unitPrice,
      lineTotal: unitPrice * it.quantity,
    };
  });

  let address = null as InstanceType<typeof Address> | null;
  if (body.addressId) {
    address = await Address.findOne({ where: { id: body.addressId, userId: user.id } });
  }
  const addr = body.address || {};
  const line1 = formatAddressLine1({
    line1: addr.line1,
    houseNo: (address?.houseNo as string | undefined) || addr.houseNo,
    street: (address?.street as string | undefined) || addr.street,
  });
  const line2 = String((address?.label as string | undefined) || addr.line2 || '').trim() || null;
  const city = String((address?.city as string | undefined) || addr.city || '').trim();
  const state = String((address?.state as string | undefined) || addr.state || '').trim();
  const pincode = String((address?.pincode as string | undefined) || addr.pincode || '').trim();
  const customerName = String(addr.name || user.name || 'Customer').trim();
  const customerPhone = String(addr.phone || user.phone || '').trim() || null;
  const customerEmail = String(addr.email || user.email || '').trim() || null;

  if (!line1 || !city || !state || !pincode) throw new ApiError(400, 'Delivery address is required');

  const subtotal = orderItems.reduce((s, it) => s + it.lineTotal, 0);
  const promoInput = body.promoCode ? String(body.promoCode).trim() : '';
  const promo = promoInput ? await assertValidPromoCode(promoInput, subtotal) : null;
  const discount = promo ? promo.discount : 0;
  const quote = await quoteShipping(subtotal, pincode, discount);
  assertServiceableOrThrow(quote);
  const shipping = quote.shipping;
  const tax = quote.tax;
  const total = quote.total;
  const orderNumber = await generateUniqueOrderNumber();
  const gatewayOrder = await createGatewayOrder({
    amount: total,
    receipt: orderNumber,
    notes: { orderNumber, userId: user.id },
  });

  const created = await sequelize.transaction(async (tx) => {
    if (!body.addressId && body.saveAddress) {
      const count = await Address.count({ where: { userId: user.id }, transaction: tx });
      await Address.create({
        userId: user.id,
        label: String(addr.label || addr.line2 || 'Home').trim() || 'Home',
        houseNo: String(addr.line1 || line1).trim().slice(0, 120),
        street: String(addr.city ? `${addr.city}, ${addr.state}` : line1).trim().slice(0, 200),
        city,
        state,
        pincode,
        isDefault: count === 0,
      }, { transaction: tx });
    }
    const order = await Order.create(
      {
        orderNumber,
        userId: user.id,
        status: 'Processing',
        paymentMethod: 'Online',
        paymentStatus: 'Pending',
        paymentProvider: 'razorpay',
        paymentProviderOrderId: gatewayOrder.id,
        customerName,
        customerPhone,
        customerEmail,
        addressLine1: line1,
        addressLine2: line2,
        city,
        state,
        pincode,
        subtotal,
        discount,
        promoCode: promo ? promo.promo.code : null,
        shipping,
        tax,
        total,
        placedAt: new Date(),
        deliveredAt: null,
      },
      { transaction: tx }
    );
    const rows = await OrderItem.bulkCreate(orderItems.map((it) => ({ ...it, orderId: order.id })), { transaction: tx });
    (order as OrderRow).items = rows;
    return order as OrderRow;
  });

  res.status(201).json(new ApiResponse(201, 'Payment initiated', {
    order: toOrder(created),
    razorpay: {
      keyId: getRazorpayKeyId(),
      orderId: gatewayOrder.id,
      amount: toPaise(total),
      currency: 'INR',
    },
  }));
});

export const listMyOrders = asyncHandler(async (req: Request, res: Response) => {
  const user = req.userId ? await User.findByPk(req.userId, { attributes: ['id'] }) : null;
  if (!user) throw new ApiError(404, 'User not found');

  const rows = await Order.findAll({
    where: { userId: user.id },
    include: [{ model: OrderItem, as: 'items' }],
    order: [['createdAt', 'DESC']],
  });
  res.json(new ApiResponse(200, 'Orders fetched', { orders: rows.map((r) => toOrder(r as OrderRow)) }));
});

export const getMyOrder = asyncHandler(async (req: Request, res: Response) => {
  const user = req.userId ? await User.findByPk(req.userId, { attributes: ['id'] }) : null;
  if (!user) throw new ApiError(404, 'User not found');

  const row = await Order.findOne({
    where: { id: String(req.params.id), userId: user.id },
    include: [{ model: OrderItem, as: 'items' }],
  });
  if (!row) throw new ApiError(404, 'Order not found');
  res.json(new ApiResponse(200, 'Order fetched', toOrder(row as OrderRow)));
});

export const cancelMyOrder = asyncHandler(async (req: Request, res: Response) => {
  const user = req.userId ? await User.findByPk(req.userId, { attributes: ['id'] }) : null;
  if (!user) throw new ApiError(404, 'User not found');

  const row = await Order.findOne({ where: { id: String(req.params.id), userId: user.id }, include: [{ model: OrderItem, as: 'items' }] });
  if (!row) throw new ApiError(404, 'Order not found');
  if (row.status !== 'Processing') throw new ApiError(400, 'Only processing orders can be cancelled');
  await row.update({ status: 'Cancelled' });
  res.json(new ApiResponse(200, 'Order cancelled', toOrder(row as OrderRow)));
});

export const listAdminOrders = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || 'all');
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const where: any = {};
  if (status !== 'all') where.status = status;
  if (search) {
    const like = `%${search}%`;
    where[Op.or] = [
      { orderNumber: { [Op.iLike]: like } },
      { customerName: { [Op.iLike]: like } },
      { customerPhone: { [Op.iLike]: like } },
      { customerEmail: { [Op.iLike]: like } },
    ];
  }
  const { rows, count } = await Order.findAndCountAll({
    where,
    include: [{ model: OrderItem, as: 'items' }, { model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] }],
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Orders fetched', {
    orders: rows.map((r) => toOrder(r as OrderRow)),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});

export const getAdminOrder = asyncHandler(async (req: Request, res: Response) => {
  const row = await Order.findByPk(String(req.params.id), {
    include: [{ model: OrderItem, as: 'items' }, { model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] }],
  });
  if (!row) throw new ApiError(404, 'Order not found');
  res.json(new ApiResponse(200, 'Order fetched', toOrder(row as OrderRow)));
});

export const updateAdminOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const row = await Order.findByPk(String(req.params.id), { include: [{ model: OrderItem, as: 'items' }] });
  if (!row) throw new ApiError(404, 'Order not found');
  const status = String((req.body as any)?.status || '') as OrderStatus;
  const allowed: OrderStatus[] = ['Processing', 'Out for delivery', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) throw new ApiError(400, 'Invalid status');
  await row.update({ status, deliveredAt: status === 'Delivered' ? (row.deliveredAt || new Date()) : row.deliveredAt });
  res.json(new ApiResponse(200, 'Order updated', toOrder(row as OrderRow)));
});
