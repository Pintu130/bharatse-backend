import { Request, Response } from 'express';
import { Op } from 'sequelize';
import ContactEnquiry from '../models/contactEnquiry.model';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type Row = InstanceType<typeof ContactEnquiry>;
const iso = (value: Date | null | undefined) => (value ? new Date(value).toISOString() : null);

const toDto = (row: Row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  subject: row.subject,
  message: row.message,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

export const createContactEnquiry = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as { name: string; email: string; phone?: string | null; subject?: string | null; message: string };
  const row = await ContactEnquiry.create({
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    phone: body.phone?.trim() || null,
    subject: body.subject?.trim() || null,
    message: body.message.trim(),
  });
  res.status(201).json(new ApiResponse(201, 'Contact enquiry submitted', toDto(row)));
});

export const listContactEnquiries = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search || '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const startDate = String(req.query.startDate || '').trim();
  const endDate = String(req.query.endDate || '').trim();

  const where: Record<string | symbol, unknown> = {};
  if (search) {
    const like = `%${search}%`;
    where[Op.or] = [
      { name: { [Op.iLike]: like } },
      { email: { [Op.iLike]: like } },
      { phone: { [Op.iLike]: like } },
      { subject: { [Op.iLike]: like } },
      { message: { [Op.iLike]: like } },
    ];
  }
  if (startDate || endDate) {
    const range: Record<symbol, Date> = {};
    if (startDate) range[Op.gte] = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) range[Op.lte] = new Date(`${endDate}T23:59:59.999Z`);
    where.createdAt = range;
  }

  const { rows, count } = await ContactEnquiry.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Contact enquiries fetched', {
    items: rows.map(toDto),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});
