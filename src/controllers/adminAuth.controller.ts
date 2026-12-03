import { Request, Response } from 'express';
import Admin, { type AdminRole } from '../models/admin.model';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/token.service';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const ALLOWED_LOGIN_ROLES: AdminRole[] = ['super_admin', 'admin'];

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };
  const normalizedEmail = email.toLowerCase().trim();

  const admin = await Admin.findOne({ where: { email: normalizedEmail } });
  if (!admin) throw new ApiError(401, 'Invalid email or password');

  const passwordMatches = await admin.comparePassword(password);
  if (!passwordMatches) throw new ApiError(401, 'Invalid email or password');

  if (!ALLOWED_LOGIN_ROLES.includes(admin.role)) {
    throw new ApiError(403, 'You do not have permission to access the admin panel');
  }

  const accessToken = signAccessToken({ sub: admin.id, type: 'admin' });
  const { token: refreshToken } = signRefreshToken(admin.id, 'admin');

  res.json(
    new ApiResponse(200, 'Admin logged in successfully', {
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
      accessToken,
      refreshToken,
    })
  );
});

export const adminRefreshToken = asyncHandler(
  async (req: Request, res: Response) => {
    const { refreshToken } = req.body as { refreshToken: string };

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    if (payload.principal !== 'admin') {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    const admin = await Admin.findByPk(payload.sub);
    if (!admin) throw new ApiError(401, 'Admin not found');

    if (!ALLOWED_LOGIN_ROLES.includes(admin.role)) {
      throw new ApiError(403, 'You do not have permission to access the admin panel');
    }

    const accessToken = signAccessToken({ sub: admin.id, type: 'admin' });
    const { token: newRefreshToken } = signRefreshToken(admin.id, 'admin');

    res.json(
      new ApiResponse(200, 'Tokens refreshed', {
        accessToken,
        refreshToken: newRefreshToken,
      })
    );
  }
);

export const getAdminProfile = asyncHandler(async (req: Request, res: Response) => {
  const admin = await Admin.findByPk(req.adminId);
  if (!admin) throw new ApiError(404, 'Admin not found');

  res.json(
    new ApiResponse(200, 'Admin profile', {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    })
  );
});

export const changeAdminPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { newPassword } = req.body as { newPassword: string };

    const admin = await Admin.findByPk(req.adminId);
    if (!admin) throw new ApiError(404, 'Admin not found');

    admin.passwordHash = newPassword;
    await admin.save();

    res.json(new ApiResponse(200, 'Password changed successfully', null));
  }
);
