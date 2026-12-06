import { Request, Response } from 'express';
import { Op, type WhereOptions } from 'sequelize';
import Brand from '../models/brand.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type Row = InstanceType<typeof Brand>;
const toDto = (b: Row) => ({ id: b.id, name: b.name, isActive: b.isActive, createdAt: b.createdAt, updatedAt: b.updatedAt });
const normName = (v: unknown) => String(v ?? '').trim();

export const listBrands = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.search ?? '').trim();
  const status = String(req.query.status ?? 'all');
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const where: WhereOptions = {};
  if (status === 'active') (where as any).isActive = true;
  if (status === 'inactive') (where as any).isActive = false;
  if (search) (where as any).name = { [Op.iLike]: `%${search}%` };

  const { rows, count } = await Brand.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  const totalPages = Math.ceil(count / limit) || 0;
  res.json(new ApiResponse(200, 'Brands fetched', {
    brands: rows.map(toDto),
    pagination: { page, limit, total: count, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }));
});

export const getBrand = asyncHandler(async (req: Request, res: Response) => {
  const row = await Brand.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Brand not found');
  res.json(new ApiResponse(200, 'Brand fetched', toDto(row)));
});

export const createBrand = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const name = normName(body.name);
  if (!name) throw new ApiError(400, 'Brand name is required');
  const existing = await Brand.findOne({ where: { name: { [Op.iLike]: name } } });
  if (existing) throw new ApiError(409, 'Brand already exists');
  const row = await Brand.create({ name, isActive: typeof body.isActive === 'boolean' ? body.isActive : true });
  res.status(201).json(new ApiResponse(201, 'Brand created', toDto(row)));
});

export const updateBrand = asyncHandler(async (req: Request, res: Response) => {
  const row = await Brand.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Brand not found');
  const body = req.body as Record<string, unknown>;
  const name = body.name !== undefined ? normName(body.name) : row.name;
  if (!name) throw new ApiError(400, 'Brand name is required');
  if (name.toLowerCase() !== row.name.toLowerCase()) {
    const dup = await Brand.findOne({ where: { name: { [Op.iLike]: name }, id: { [Op.ne]: row.id } } });
    if (dup) throw new ApiError(409, 'Brand already exists');
  }
  await row.update({
    name,
    ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
  });
  res.json(new ApiResponse(200, 'Brand updated', toDto(row)));
});

export const updateBrandStatus = asyncHandler(async (req: Request, res: Response) => {
  const row = await Brand.findByPk(String(req.params.id));
  if (!row) throw new ApiError(404, 'Brand not found');
  const { isActive } = req.body as { isActive?: unknown };
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'isActive must be a boolean');
  await row.update({ isActive });
  res.json(new ApiResponse(200, 'Brand status updated', { id: row.id, isActive: row.isActive }));
});

export const deleteBrand = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const row = await Brand.findByPk(id);
  if (!row) throw new ApiError(404, 'Brand not found');
  await row.destroy();
  res.json(new ApiResponse(200, 'Brand deleted', { id }));
});
