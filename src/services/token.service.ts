import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';

export interface AccessTokenPayload {
  sub: string;
  type: 'user' | 'admin';
}

export interface RefreshTokenPayload {
  sub: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, ENV.JWT.SECRET, {
    expiresIn: ENV.JWT.ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
  });
}

export function signRefreshToken(sub: string): string {
  return jwt.sign({ sub }, ENV.JWT.REFRESH_SECRET, {
    expiresIn: ENV.JWT.REFRESH_EXPIRY as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, ENV.JWT.SECRET) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, ENV.JWT.REFRESH_SECRET) as RefreshTokenPayload;
}
