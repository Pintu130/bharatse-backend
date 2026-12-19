import { Request, Response } from 'express';
import { Op } from 'sequelize';
import NewsletterSubscriber from '../models/newsletterSubscriber.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { sendMail } from '../services/mailer.service';

type Row = InstanceType<typeof NewsletterSubscriber>;
const iso = (value: Date | null | undefined) => (value ? new Date(value).toISOString() : null);
const toDto = (row: Row) => ({ id: row.id, email: row.email, createdAt: iso(row.createdAt), updatedAt: iso(row.updatedAt) });

export const subscribeNewsletter = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const [row] = await NewsletterSubscriber.findOrCreate({ where: { email }, defaults: { email } });
  res.status(201).json(new ApiResponse(201, 'Subscribed successfully', toDto(row)));
});

export const listNewsletterSubscribers = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search || '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const where: Record<string | symbol, unknown> = {};
  if (search) where.email = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await NewsletterSubscriber.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Newsletter subscribers fetched', {
    items: rows.map(toDto),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});

export const deleteNewsletterSubscriber = asyncHandler(async (req: Request, res: Response) => {
  const row = await NewsletterSubscriber.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Subscriber not found');
  await row.destroy();
  res.json(new ApiResponse(200, 'Subscriber removed', { id: req.params.id }));
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function newsletterTemplate(subject: string, message: string): string {
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');
  return `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:640px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;">
        <div style="background:#111827;color:#ffffff;padding:20px;text-align:center;">
          <h2 style="margin:0;font-size:20px;">bharatSe</h2>
        </div>
        <div style="padding:28px;">
          <h3 style="margin:0 0 16px;font-size:20px;color:#111827;">${escapeHtml(subject)}</h3>
          <div style="font-size:15px;line-height:1.7;color:#374151;">${safeMessage}</div>
        </div>
      </div>
    </body>
  </html>`;
}

export const sendNewsletter = asyncHandler(async (req: Request, res: Response) => {
  const { subject, message, subscriberIds } = req.body as { subject: string; message: string; subscriberIds: string[] };
  const uniqueIds = [...new Set(subscriberIds)];
  const subscribers = await NewsletterSubscriber.findAll({ where: { id: { [Op.in]: uniqueIds } } });
  const byId = new Map(subscribers.map((s) => [s.id, s]));

  let sent = 0;
  let failed = 0;
  const html = newsletterTemplate(subject, message);

  for (const id of uniqueIds) {
    const sub = byId.get(id);
    if (!sub) { failed += 1; continue; }
    try {
      await sendMail(sub.email, subject, html);
      sent += 1;
    } catch {
      failed += 1;
    }
  }

  res.json(new ApiResponse(200, `Newsletter sent to ${sent} subscriber${sent === 1 ? '' : 's'}${failed ? `, ${failed} failed` : ''}.`, {
    total: uniqueIds.length,
    sent,
    failed,
  }));
});
