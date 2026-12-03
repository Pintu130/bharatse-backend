import { z } from 'zod';

const emailSchema = z.email({ message: 'Invalid email address' });
const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{10,13}$/, 'Invalid mobile number');
const otpSchema = z
  .string()
  .length(6, 'OTP must be 6 digits')
  .regex(/^\d{6}$/, 'OTP must be 6 digits');

export const sendOtpSchema = z.object({
  email: emailSchema,
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  otp: otpSchema,
});

export const sendSmsOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifySmsOtpSchema = z.object({
  phone: phoneSchema,
  otp: z
    .string()
    .regex(/^\d{4,6}$/, 'OTP must be 4 to 6 digits'),
  requestId: z.uuid('Invalid OTP request'),
});

export const googleAuthSchema = z.object({
  idToken: z.string().min(1, 'idToken is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken is required'),
});

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const adminChangePasswordSchema = z.object({
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});
