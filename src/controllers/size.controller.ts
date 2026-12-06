import { Request, Response } from 'express';
import { Op, type WhereOptions } from 'sequelize';
import Size from '../models/size.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type Row = InstanceType<typeof Size>;
const toDto = (s: Row) => ({ id: s.id, name: s.name, isActive: s.isActive, createdAt: s.createdAt, updatedAt: s.updatedAt });
const normName = (v: unknown) => String(v ?? '').trim().toUpperCase();

export const listSizes = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search ?? '').trim();
  const status = String(req.query.status ?? 'all');
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const where: WhereOptions = {};
  if (status === 'active') (where as any).isActive = true;
  if (status === 'inactive') (where as any).isActive = false;
  if (search) (where as any).name = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await Size.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Sizes fetched', {
    sizes: rows.map(toDto),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});

export const getSize = asyncHandler(async (req: Request, res: Response) => {
  const row = await Size.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Size not found');
  res.json(new ApiResponse(200, 'Size fetched', toDto(row)));
});

export const createSize = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const name = normName(body.name);
  if (!name) throw new ApiError(400, 'Size name is required');
  const existing = await Size.findOne({ where: { name } });
  if (existing) throw new ApiError(409, 'Size already exists');
  const row = await Size.create({ name, isActive: typeof body.isActive === 'boolean' ? body.isActive : true });
  res.status(201).json(new ApiResponse(201, 'Size created', toDto(row)));
});

export const updateSize = asyncHandler(async (req: Request, res: Response) => {
  const row = await Size.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Size not found');
  const body = req.body as Record<string, unknown>;
  const name = body.name !== undefined ? normName(body.name) : row.name;
  if (!name) throw new ApiError(400, 'Size name is required');
  if (name !== row.name) {
    const dup = await Size.findOne({ where: { name, id: { [Op.ne]: row.id } } });
    if (dup) throw new ApiError(409, 'Size already exists');
  }
  await row.update({
    name,
    ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
  });
  res.json(new ApiResponse(200, 'Size updated', toDto(row)));
});

export const updateSizeStatus = asyncHandler(async (req: Request, res: Response) => {
  const row = await Size.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Size not found');
  const { isActive } = req.body as { isActive?: unknown };
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'isActive must be a boolean');
  await row.update({ isActive });
  res.json(new ApiResponse(200, 'Size status updated', { id: row.id, isActive: row.isActive }));
});

export const deleteSize = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Size.findByPk(id);
  if (!row) throw new ApiError(404, 'Size not found');
  await row.destroy();
  res.json(new ApiResponse(200, 'Size deleted', { id }));
});
