import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';

const JWT_ISSUER = 'bharatse-api';
const JWT_AUDIENCE = 'bharatse-client';

export interface AccessTokenPayload {
  sub: string;
  type: 'user' | 'admin';
}

export type SessionPrincipal = 'user' | 'admin';

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
  principal: SessionPrincipal;
}

export interface SignedRefreshToken {
  token: string;
  jti: string;
  expiresAt: Date;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, ENV.JWT.SECRET, {
    expiresIn: ENV.JWT.ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

export function signRefreshToken(
  sub: string,
  principal: SessionPrincipal = 'user'
): SignedRefreshToken {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub, jti, type: 'refresh', principal },
    ENV.JWT.REFRESH_SECRET,
    {
      expiresIn: ENV.JWT.REFRESH_EXPIRY as jwt.SignOptions['expiresIn'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
  const decoded = jwt.decode(token) as { exp: number };

  return { token, jti, expiresAt: new Date(decoded.exp * 1000) };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, ENV.JWT.SECRET, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  }) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, ENV.JWT.REFRESH_SECRET, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  }) as RefreshTokenPayload;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function safeHashMatch(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function getAccessExpiresIn(): number {
  const match = /^(\d+)([smhd])$/.exec(ENV.JWT.ACCESS_EXPIRY);
  if (!match) return 900;

  const value = parseInt(match[1], 10);
  const multiplier = { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as 's' | 'm' | 'h' | 'd'];
  return value * multiplier;
}
