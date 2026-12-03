import { Request, Response } from 'express';
import User from '../models/user.model';
import RefreshSession from '../models/refreshSession.model';
import {
  verifyOtp as verifyOtpCode,
  createAndSendOtp,
  createAndSendSmsOtp,
  verifySmsOtp as verifySmsOtpCode,
} from '../services/otp.service';
import { normalizePhone, maskPhone } from '../services/sms.service';
import { verifyGoogleIdToken } from '../services/google.service';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  safeHashMatch,
  getAccessExpiresIn,
} from '../services/token.service';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const publicUser = (user: User) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  phone: user.phone,
  profileImage: user.profileImage,
  role: user.role,
  isVerified: user.isVerified,
});

const createSession = async (user: User, req: Request) => {
  const { token, jti, expiresAt } = signRefreshToken(user.id, 'user');

  await RefreshSession.create({
    subjectId: user.id,
    subjectType: 'user',
    jti,
    tokenHash: hashToken(token),
    expiresAt,
    ip: req.ip || null,
    userAgent: req.get('user-agent')?.slice(0, 255) || null,
  });

  return token;
};

const sendAuthResponse = async (user: User, req: Request, res: Response) => {
  const accessToken = signAccessToken({ sub: user.id, type: 'user' });
  const refreshToken = await createSession(user, req);

  await user.update({ lastLoginAt: new Date() });

  res.json(
    new ApiResponse(200, 'Authenticated successfully', {
      user: publicUser(user),
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: getAccessExpiresIn(),
    })
  );
};

export const sendOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ where: { email: normalizedEmail } });

  if (existing && !existing.isActive) throw new ApiError(403, 'Account is deactivated');

  await createAndSendOtp(normalizedEmail, 'user_login');

  const message = !existing?.isVerified
    ? 'OTP sent. A new account will be created once verified.'
    : 'OTP sent successfully.';

  res.json(new ApiResponse(200, message));
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email, otp } = req.body as { email: string; otp: string };
  const normalizedEmail = email.toLowerCase().trim();

  const valid = await verifyOtpCode(normalizedEmail, 'user_login', otp);
  if (!valid) throw new ApiError(400, 'Invalid or expired OTP');

  let user = await User.findOne({ where: { email: normalizedEmail } });
  if (!user) {
    user = await User.create({
      email: normalizedEmail,
      isVerified: true,
    });
  }

  if (!user.isActive) throw new ApiError(403, 'Account is deactivated');
  if (!user.isVerified) await user.update({ isVerified: true });

  await sendAuthResponse(user, req, res);
});

export const sendSmsOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: rawPhone } = req.body as { phone: string };
  const phone = normalizePhone(rawPhone);

  const existing = await User.findOne({ where: { phone } });
  if (existing && !existing.isActive) throw new ApiError(403, 'Account is deactivated');

  const { requestId, expiresIn, resendAfterSeconds } = await createAndSendSmsOtp(phone);

  res.json(
    new ApiResponse(200, 'OTP sent successfully', {
      requestId,
      expiresIn,
      resendAfterSeconds,
      phone: maskPhone(phone),
    })
  );
});

export const verifySmsOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: rawPhone, otp, requestId } = req.body as {
    phone: string;
    otp: string;
    requestId: string;
  };
  const phone = normalizePhone(rawPhone);

  const valid = await verifySmsOtpCode(requestId, phone, otp);
  if (!valid) throw new ApiError(400, 'Invalid or expired OTP');

  let user = await User.findOne({ where: { phone } });
  if (!user) {
    user = await User.create({ email: null, phone, isVerified: true });
  }

  if (!user.isActive) throw new ApiError(403, 'Account is deactivated');
  if (!user.isVerified) await user.update({ isVerified: true });

  await sendAuthResponse(user, req, res);
});

export const googleAuth = asyncHandler(async (req: Request, res: Response) => {
  const { idToken } = req.body as { idToken: string };
  const googleUser = await verifyGoogleIdToken(idToken);

  const email = googleUser.email.toLowerCase().trim();

  let user = await User.findOne({ where: { email } });
  if (!user) {
    user = await User.create({
      email,
      googleId: googleUser.googleId,
      name: googleUser.name,
      profileImage: googleUser.picture,
      isVerified: true,
    });
  } else {
    if (!user.isActive) throw new ApiError(403, 'Account is deactivated');
    if (!user.googleId) await user.update({ googleId: googleUser.googleId });
    if (!user.name) await user.update({ name: googleUser.name });
    if (!user.profileImage) await user.update({ profileImage: googleUser.picture });
    if (!user.isVerified) await user.update({ isVerified: true });
  }

  await sendAuthResponse(user, req, res);
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken: token } = req.body as { refreshToken: string };

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  if (payload.principal !== 'user') {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const session = await RefreshSession.findOne({
    where: { jti: payload.jti, subjectId: payload.sub, subjectType: 'user' },
  });

  if (!session) throw new ApiError(401, 'Invalid or expired refresh token');

  if (session.revokedAt) {
    await RefreshSession.update(
      { revokedAt: new Date() },
      { where: { subjectId: payload.sub, subjectType: 'user', revokedAt: null } }
    );
    throw new ApiError(401, 'Refresh token has been revoked');
  }

  if (
    session.expiresAt.getTime() <= Date.now() ||
    !safeHashMatch(session.tokenHash, hashToken(token))
  ) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findByPk(payload.sub);
  if (!user || !user.isActive) throw new ApiError(401, 'Invalid or expired refresh token');

  const next = signRefreshToken(user.id, 'user');
  await RefreshSession.create({
    subjectId: user.id,
    subjectType: 'user',
    jti: next.jti,
    tokenHash: hashToken(next.token),
    expiresAt: next.expiresAt,
    ip: req.ip || null,
    userAgent: req.get('user-agent')?.slice(0, 255) || null,
  });
  await session.update({ revokedAt: new Date(), replacedByJti: next.jti });

  const accessToken = signAccessToken({ sub: user.id, type: 'user' });

  res.json(
    new ApiResponse(200, 'Tokens refreshed', {
      accessToken,
      refreshToken: next.token,
      tokenType: 'Bearer',
      expiresIn: getAccessExpiresIn(),
    })
  );
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findByPk(req.userId);
  if (!user || !user.isActive) throw new ApiError(404, 'User not found');

  res.json(new ApiResponse(200, 'User profile', publicUser(user)));
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken: token } = (req.body || {}) as { refreshToken?: string };

  if (typeof token === 'string' && token) {
    try {
      const payload = verifyRefreshToken(token);
      await RefreshSession.update(
        { revokedAt: new Date() },
        { where: { jti: payload.jti, subjectId: payload.sub, revokedAt: null } }
      );
    } catch {
      // Ignore invalid refresh tokens on logout.
    }
  } else if (req.userId) {
    await RefreshSession.update(
      { revokedAt: new Date() },
      { where: { subjectId: req.userId, subjectType: 'user', revokedAt: null } }
    );
  }

  res.json(new ApiResponse(200, 'Logged out successfully'));
});
