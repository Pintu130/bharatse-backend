import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken, AccessTokenPayload } from '../services/token.service';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      adminId?: string;
      userType?: AccessTokenPayload['type'];
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export const authenticateUser = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) throw new ApiError(401, 'Access token is required');

    let payload: AccessTokenPayload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new ApiError(401, 'Invalid or expired access token');
    }

    if (payload.type !== 'user') throw new ApiError(403, 'Forbidden');
    req.userId = payload.sub;
    req.userType = payload.type;
    next();
  }
);

export const authenticateAdmin = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) throw new ApiError(401, 'Access token is required');

    let payload: AccessTokenPayload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new ApiError(401, 'Invalid or expired access token');
    }

    if (payload.type !== 'admin') throw new ApiError(403, 'Forbidden');
    req.adminId = payload.sub;
    req.userType = payload.type;
    next();
  }
);

export function verifyJwt<T>(token: string, secret: string): T {
  return jwt.verify(token, secret) as T;
}
