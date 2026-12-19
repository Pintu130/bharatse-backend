import { Request, Response } from 'express';
import { Op } from 'sequelize';
import BulkOrderEnquiry from '../models/bulkOrderEnquiry.model';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type Row = InstanceType<typeof BulkOrderEnquiry>;

const iso = (value: Date | null | undefined) => (value ? new Date(value).toISOString() : null);

const toDto = (row: Row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  role: row.role,
  quantity: row.quantity,
  categories: Array.isArray(row.categories) ? row.categories : [],
  message: row.message,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

export const createBulkOrderEnquiry = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as { name: string; email: string; phone: string; role?: string | null; quantity: string; message?: string | null; categories?: string[] };
  const categories = Array.isArray(body.categories)
    ? body.categories.map((c) => String(c).trim()).filter(Boolean).slice(0, 50)
    : [];
  const row = await BulkOrderEnquiry.create({
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    phone: body.phone.trim(),
    role: body.role?.trim() || null,
    quantity: body.quantity.trim(),
    categories,
    message: body.message?.trim() || null,
  });
  res.status(201).json(new ApiResponse(201, 'Bulk order enquiry submitted', toDto(row)));
});

export const listBulkOrderEnquiries = asyncHandler(async (req: Request, res: Response) => {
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
      { role: { [Op.iLike]: like } },
      { quantity: { [Op.iLike]: like } },
      { message: { [Op.iLike]: like } },
    ];
  }
  if (startDate || endDate) {
    const range: Record<symbol, Date> = {};
    if (startDate) range[Op.gte] = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) range[Op.lte] = new Date(`${endDate}T23:59:59.999Z`);
    where.createdAt = range;
  }

  const { rows, count } = await BulkOrderEnquiry.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Bulk order enquiries fetched', {
    items: rows.map(toDto),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});
