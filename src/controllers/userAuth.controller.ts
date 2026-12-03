import { Request, Response } from 'express';
import User from '../models/user.model';
import { verifyOtp as verifyOtpCode, createAndSendOtp } from '../services/otp.service';
import { verifyGoogleIdToken } from '../services/google.service';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/token.service';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const sendAuthResponse = (user: User, res: Response) => {
  const accessToken = signAccessToken({ sub: user.id, type: 'user' });
  const refreshToken = signRefreshToken(user.id);
  res.json(
    new ApiResponse(200, 'Authenticated successfully', {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        profileImage: user.profileImage,
        role: user.role,
        isVerified: user.isVerified,
      },
      accessToken,
      refreshToken,
    })
  );
};

export const sendOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ where: { email: normalizedEmail } });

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

  if (!user.isVerified) await user.update({ isVerified: true });
  await user.update({ lastLoginAt: new Date() });

  sendAuthResponse(user, res);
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
    if (!user.googleId) await user.update({ googleId: googleUser.googleId });
    if (!user.name) await user.update({ name: googleUser.name });
    if (!user.profileImage) await user.update({ profileImage: googleUser.picture });
    if (!user.isVerified) await user.update({ isVerified: true });
  }

  await user.update({ lastLoginAt: new Date() });

  sendAuthResponse(user, res);
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body as { refreshToken: string };

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findByPk(payload.sub);
  if (!user) throw new ApiError(401, 'User not found');

  const accessToken = signAccessToken({ sub: user.id, type: 'user' });
  const newRefreshToken = signRefreshToken(user.id);

  res.json(new ApiResponse(200, 'Tokens refreshed', { accessToken, refreshToken: newRefreshToken }));
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findByPk(req.userId);
  if (!user) throw new ApiError(404, 'User not found');

  res.json(
    new ApiResponse(200, 'User profile', {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      profileImage: user.profileImage,
      role: user.role,
      isVerified: user.isVerified,
    })
  );
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.json(new ApiResponse(200, 'Logged out successfully'));
});
