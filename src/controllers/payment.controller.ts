import { Request, Response } from 'express';
import Order from '../models/order.model';
import OrderItem from '../models/orderItem.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { toOrder } from './order.controller';
import { incrementPromoUsage } from '../services/promo.service';
import {
  createGatewayOrder,
  createGatewayRefund,
  fetchGatewayPayment,
  getRazorpayKeyId,
  isRazorpayConfigured,
  toPaise,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpay.service';

type OrderRow = InstanceType<typeof Order> & { items?: InstanceType<typeof OrderItem>[] };

export const getPaymentConfig = asyncHandler(async (_req: Request, res: Response) => {
  res.json(new ApiResponse(200, 'Payment config', {
    keyId: isRazorpayConfigured() ? getRazorpayKeyId() : '',
    currency: 'INR',
    enabled: isRazorpayConfigured(),
  }));
});

async function markOrderPaid(order: InstanceType<typeof Order>, input: {
  paymentId: string;
  signature?: string;
  paidAt?: Date;
}) {
  if (order.status === 'Cancelled') return false;
  if (order.paymentStatus === 'Paid' && order.paymentProviderPaymentId === input.paymentId) return true;
  if (order.paymentStatus !== 'Pending' && order.paymentStatus !== 'Failed') return false;
  await order.update({
    paymentStatus: 'Paid',
    paymentProvider: 'razorpay',
    paymentProviderPaymentId: input.paymentId,
    ...(input.signature ? { paymentProviderSignature: input.signature } : {}),
    paidAt: input.paidAt || new Date(),
  });
  if (order.promoCode && Number(order.discount) > 0) {
    await incrementPromoUsage(order.promoCode);
  }
  return true;
}

export const verifyOrderPayment = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  const razorpayOrderId = String(body.razorpay_order_id || '').trim();
  const razorpayPaymentId = String(body.razorpay_payment_id || '').trim();
  const signature = String(body.razorpay_signature || '').trim();
  if (!razorpayOrderId || !razorpayPaymentId || !signature) {
    throw new ApiError(400, 'Invalid payment verification payload');
  }

  const order = req.userId
    ? await Order.findOne({ where: { id: String(req.params.id), userId: req.userId }, include: [{ model: OrderItem, as: 'items' }] })
    : null;
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentProviderOrderId !== razorpayOrderId) {
    throw new ApiError(400, 'Payment does not belong to this order');
  }
  if (!verifyPaymentSignature({ orderId: razorpayOrderId, paymentId: razorpayPaymentId, signature })) {
    throw new ApiError(400, 'Invalid payment signature');
  }

  if (order.paymentStatus === 'Paid' && order.paymentProviderPaymentId === razorpayPaymentId) {
    res.json(new ApiResponse(200, 'Payment verified', toOrder(order as OrderRow)));
    return;
  }

  const payment = await fetchGatewayPayment(razorpayPaymentId);
  if (payment.order_id !== razorpayOrderId || payment.currency !== 'INR' || payment.status !== 'captured' || payment.amount !== toPaise(Number(order.total))) {
    throw new ApiError(400, 'Payment could not be verified');
  }
  if (order.status === 'Cancelled') {
    throw new ApiError(400, 'Order was cancelled');
  }
  await markOrderPaid(order, { paymentId: razorpayPaymentId, signature, paidAt: new Date(payment.created_at * 1000) });
  const fresh = await Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }] });
  res.json(new ApiResponse(200, 'Payment verified', toOrder(fresh as OrderRow)));
});

export const retryOrderPayment = asyncHandler(async (req: Request, res: Response) => {
  const order = req.userId
    ? await Order.findOne({ where: { id: String(req.params.id), userId: req.userId }, include: [{ model: OrderItem, as: 'items' }] })
    : null;
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status === 'Cancelled') throw new ApiError(400, 'Cancelled orders cannot be paid');
  if (order.paymentStatus !== 'Pending' && order.paymentStatus !== 'Failed') {
    throw new ApiError(400, 'This order is already paid');
  }

  const gatewayOrder = await createGatewayOrder({
    amount: Number(order.total),
    receipt: order.orderNumber,
    notes: { orderNumber: order.orderNumber, userId: String(req.userId) },
  });
  await order.update({ paymentProviderOrderId: gatewayOrder.id, paymentStatus: 'Pending' });
  const fresh = await Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }] });
  res.json(new ApiResponse(200, 'Payment initiated', {
    order: toOrder(fresh as OrderRow),
    razorpay: {
      keyId: getRazorpayKeyId(),
      orderId: gatewayOrder.id,
      amount: toPaise(Number(order.total)),
      currency: 'INR',
    },
  }));
});

export const handlePaymentWebhook = asyncHandler(async (req: Request, res: Response) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  const signature = String(req.headers['x-razorpay-signature'] || '').trim();
  if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
    throw new ApiError(400, 'Invalid webhook signature');
  }

  let event: { event?: string; payload?: Record<string, any> };
  try {
    event = JSON.parse(rawBody) as { event?: string; payload?: Record<string, any> };
  } catch {
    throw new ApiError(400, 'Invalid webhook payload');
  }

  const payload = event.payload || {};
  if (event.event === 'payment.captured') {
    const payment = payload.payment?.entity;
    if (payment?.order_id && payment?.id && payment?.status === 'captured') {
      const order = await Order.findOne({ where: { paymentProviderOrderId: payment.order_id } });
      if (order && payment.amount === toPaise(Number(order.total)) && payment.currency === 'INR') {
        await markOrderPaid(order, { paymentId: payment.id, paidAt: new Date(Number(payment.created_at || 0) * 1000) });
      }
    }
  } else if (event.event === 'payment.failed') {
    const payment = payload.payment?.entity;
    if (payment?.order_id) {
      const order = await Order.findOne({ where: { paymentProviderOrderId: payment.order_id } });
      if (order && order.paymentStatus === 'Pending') {
        await order.update({ paymentStatus: 'Failed' });
      }
    }
  } else if (event.event === 'order.paid') {
    const payment = payload.payment?.entity;
    const gatewayOrder = payload.order?.entity;
    if (gatewayOrder?.id && payment?.id) {
      const order = await Order.findOne({ where: { paymentProviderOrderId: gatewayOrder.id } });
      if (order && Number(gatewayOrder.amount_paid) === toPaise(Number(order.total))) {
        await markOrderPaid(order, { paymentId: payment.id });
      }
    }
  } else if (event.event === 'refund.processed' || event.event === 'refund.failed') {
    const refund = payload.refund?.entity;
    if (refund?.payment_id && event.event === 'refund.processed') {
      const order = await Order.findOne({ where: { paymentProviderPaymentId: refund.payment_id } });
      if (order && order.refundId !== refund.id) {
        const amount = Number(refund.amount) / 100;
        const totalRefunded = Math.round((Number(order.refundAmount || 0) + amount) * 100) / 100;
        await order.update({
          refundId: refund.id,
          refundAmount: totalRefunded,
          refundedAt: new Date(),
          paymentStatus: totalRefunded >= Number(order.total) ? 'Refunded' : 'Partially Refunded',
        });
      }
    }
  }

  res.json(new ApiResponse(200, 'Webhook processed'));
});

export const refundAdminOrder = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.body || {}) as { amount?: number; note?: string };
  const order = await Order.findByPk(String(req.params.id), { include: [{ model: OrderItem, as: 'items' }] });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentStatus !== 'Paid' && order.paymentStatus !== 'Partially Refunded') {
    throw new ApiError(400, 'Only paid orders can be refunded');
  }
  if (!order.paymentProviderPaymentId) {
    throw new ApiError(400, 'No payment transaction found for this order');
  }

  const totalPaid = Number(order.total);
  const alreadyRefunded = Number(order.refundAmount || 0);
  const remaining = Math.round((totalPaid - alreadyRefunded) * 100) / 100;
  if (remaining <= 0) throw new ApiError(400, 'Order has already been fully refunded');

  const requested = body.amount === undefined ? remaining : Number(body.amount);
  if (!Number.isFinite(requested) || requested <= 0 || requested > remaining) {
    throw new ApiError(400, `Refund amount must be between 1 and ${remaining}`);
  }

  const note = String(body.note || '').trim().slice(0, 200) || undefined;
  const refund = await createGatewayRefund({
    paymentId: order.paymentProviderPaymentId,
    amount: requested,
    notes: note ? { reason: note, orderNumber: order.orderNumber } : { orderNumber: order.orderNumber },
  });

  const totalRefunded = Math.round((alreadyRefunded + requested) * 100) / 100;
  await order.update({
    refundId: refund.id,
    refundAmount: totalRefunded,
    refundedAt: new Date(),
    refundNote: note || null,
    paymentStatus: totalRefunded >= totalPaid ? 'Refunded' : 'Partially Refunded',
  });
  const fresh = await Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }] });
  res.json(new ApiResponse(200, 'Refund initiated', toOrder(fresh as OrderRow)));
});
