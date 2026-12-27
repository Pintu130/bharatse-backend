declare module "razorpay" {
  export type RazorpayNotes = Record<string, string>;

  export interface RazorpayOrder {
    id: string;
    entity: string;
    amount: number;
    amount_paid: number;
    amount_due: number;
    currency: string;
    receipt: string | null;
    status: string;
    notes: RazorpayNotes | null;
    created_at: number;
  }

  export interface RazorpayPayment {
    id: string;
    entity: string;
    amount: number;
    currency: string;
    status: string;
    order_id: string | null;
    method: string | null;
    captured: boolean;
    created_at: number;
  }

  export interface RazorpayRefund {
    id: string;
    entity: string;
    amount: number;
    currency: string;
    status: string;
    payment_id: string;
    notes: RazorpayNotes | null;
    created_at: number;
  }

  export default class Razorpay {
    key_id: string;
    constructor(options: { key_id: string; key_secret: string });
    orders: {
      create(input: {
        amount: number;
        currency: string;
        receipt: string;
        notes?: RazorpayNotes;
      }): Promise<RazorpayOrder>;
    };
    payments: {
      fetch(id: string): Promise<RazorpayPayment>;
      refund(
        id: string,
        input?: { amount?: number; notes?: RazorpayNotes; speed?: string }
      ): Promise<RazorpayRefund>;
    };
  }
}
