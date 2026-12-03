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

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(80, 'Name is too long'),
});

export const requestEmailChangeSchema = z.object({
  email: emailSchema,
});

export const verifyEmailChangeSchema = z.object({
  email: emailSchema,
  requestId: z.string().min(1, 'requestId is required'),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

export const requestPhoneChangeSchema = z.object({
  phone: z.string().min(10, 'Invalid mobile number'),
});

export const verifyPhoneChangeSchema = z.object({
  phone: z.string().min(10, 'Invalid mobile number'),
  requestId: z.string().min(1, 'requestId is required'),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

const addressFields = {
  label: z.string().trim().max(40, 'Label is too long').optional(),
  houseNo: z.string().trim().min(1, 'House / flat number is required').max(120),
  street: z.string().trim().min(1, 'Street / area is required').max(200),
  city: z.string().trim().min(1, 'City is required').max(80),
  state: z.string().trim().min(1, 'State is required').max(80),
  pincode: z.string().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
};

export const createAddressSchema = z.object({
  ...addressFields,
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = z
  .object({
    ...addressFields,
    isDefault: z.boolean().optional(),
  })
  .partial();
