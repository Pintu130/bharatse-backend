import crypto from 'crypto';
import Razorpay, { type RazorpayOrder, type RazorpayPayment, type RazorpayRefund } from 'razorpay';
import { ENV } from '../config/env';
import { ApiError } from '../utils/ApiError';

let client: Razorpay | null = null;

export function getRazorpayClient(): Razorpay {
  const { KEY_ID, KEY_SECRET } = ENV.RAZORPAY;
  if (!KEY_ID || !KEY_SECRET) {
    throw new ApiError(503, 'Payment gateway is not configured');
  }
  if (!client || client.key_id !== KEY_ID) {
    client = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });
  }
  return client;
}

export function getRazorpayKeyId(): string {
  return ENV.RAZORPAY.KEY_ID;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(ENV.RAZORPAY.KEY_ID && ENV.RAZORPAY.KEY_SECRET);
}

export function toPaise(amount: number): number {
  return Math.round(Number(amount) * 100);
}

function safeCompareHex(expected: string, actual: string): boolean {
  if (!/^[a-f0-9]+$/i.test(actual) || expected.length !== actual.length) return false;
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(actual, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyPaymentSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = ENV.RAZORPAY.KEY_SECRET;
  if (!secret) throw new ApiError(503, 'Payment gateway is not configured');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest('hex');
  return safeCompareHex(expected, input.signature || '');
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = ENV.RAZORPAY.WEBHOOK_SECRET;
  if (!secret) throw new ApiError(503, 'Payment webhook is not configured');
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeCompareHex(expected, signature || '');
}

export async function createGatewayOrder(input: {
  amount: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrder> {
  try {
    return await getRazorpayClient().orders.create({
      amount: toPaise(input.amount),
      currency: 'INR',
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    });
  } catch (err) {
    throw new ApiError(502, err instanceof Error ? err.message : 'Could not initiate payment');
  }
}

export async function fetchGatewayPayment(paymentId: string): Promise<RazorpayPayment> {
  try {
    return await getRazorpayClient().payments.fetch(paymentId);
  } catch (err) {
    throw new ApiError(502, err instanceof Error ? err.message : 'Could not verify payment with gateway');
  }
}

export async function createGatewayRefund(input: {
  paymentId: string;
  amount?: number;
  notes?: Record<string, string>;
}): Promise<RazorpayRefund> {
  try {
    return await getRazorpayClient().payments.refund(input.paymentId, {
      ...(input.amount !== undefined ? { amount: toPaise(input.amount) } : {}),
      ...(input.notes ? { notes: input.notes } : {}),
      speed: 'normal',
    });
  } catch (err) {
    throw new ApiError(502, err instanceof Error ? err.message : 'Could not initiate refund');
  }
}
