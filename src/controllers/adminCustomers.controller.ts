import { Request, Response } from 'express';
import { Op, type WhereOptions } from 'sequelize';
import User from '../models/user.model';
import Address from '../models/address.model';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

type UserRow = InstanceType<typeof User>;

const iso = (value: Date | null | undefined): string | null =>
  value ? new Date(value).toISOString() : null;

const toCustomer = (user: UserRow) => ({
  id: user.id,
  email: user.email ?? '',
  name: user.name,
  phone: user.phone,
  profileImage: user.profileImage,
  role: user.role,
  isVerified: user.isVerified,
  isActive: user.isActive,
  lastLoginAt: iso(user.lastLoginAt),
  createdAt: iso(user.createdAt),
  updatedAt: iso(user.updatedAt),
});

export const listCustomers = asyncHandler(
  async (req: Request, res: Response) => {
    const search = String(req.query.search ?? '').trim();
    const status = String(req.query.status ?? 'all');
    const from = String(req.query.from ?? '').trim();
    const to = String(req.query.to ?? '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const where: WhereOptions = { role: 'user' };

    if (status === 'active') (where as Record<string, unknown>).isActive = true;
    if (status === 'inactive') (where as Record<string, unknown>).isActive = false;

    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range[Op.gte as unknown as string] = new Date(`${from}T00:00:00.000Z`);
      if (to) range[Op.lte as unknown as string] = new Date(`${to}T23:59:59.999Z`);
      (where as Record<string, unknown>).createdAt = range;
    }

    if (search) {
      const like = `%${search}%`;
      (where as Record<string, unknown>)[Op.or as unknown as string] = [
        { name: { [Op.iLike]: like } },
        { email: { [Op.iLike]: like } },
        { phone: { [Op.iLike]: like } },
      ];
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    const totalPages = Math.ceil(count / limit) || 0;

    res.json(
      new ApiResponse(200, 'Customers fetched', {
        customers: rows.map(toCustomer),
        pagination: {
          page,
          limit,
          total: count,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      })
    );
  }
);

export const getCustomer = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await User.findOne({
      where: { id: req.params.id, role: 'user' },
    });
    if (!user) throw new ApiError(404, 'Customer not found');

    const addresses = await Address.findAll({
      where: { userId: user.id },
      order: [
        ['isDefault', 'DESC'],
        ['createdAt', 'DESC'],
      ],
    });

    res.json(
      new ApiResponse(200, 'Customer fetched', {
        ...toCustomer(user),
        addresses,
      })
    );
  }
);

export const updateCustomerStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { isActive } = req.body as { isActive?: unknown };
    if (typeof isActive !== 'boolean') {
      throw new ApiError(400, 'isActive must be a boolean');
    }

    const user = await User.findOne({
      where: { id: req.params.id, role: 'user' },
    });
    if (!user) throw new ApiError(404, 'Customer not found');

    await user.update({ isActive });

    res.json(new ApiResponse(200, 'Customer status updated', {
      id: user.id,
      isActive: user.isActive,
    }));
  }
);

export const deleteCustomer = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await User.findOne({
      where: { id: req.params.id, role: 'user' },
    });
    if (!user) throw new ApiError(404, 'Customer not found');

    await Address.destroy({ where: { userId: user.id } });
    await user.destroy();

    res.json(new ApiResponse(200, 'Customer deleted', { id: req.params.id }));
  }
);
