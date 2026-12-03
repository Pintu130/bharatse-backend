import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { Op } from 'sequelize';
import Otp from '../models/otp.model';
import type { OtpPurpose } from '../models/otp.model';
import { ENV } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { sendMail, otpEmailTemplate } from './mailer.service';
import { requestSmsOtp, verifySmsOtp as verifyWithProvider } from './sms.service';

const SMS_RESEND_COOLDOWN_MS = 30 * 1000;
const SMS_REQUEST_WINDOW_MS = 10 * 60 * 1000;
const SMS_MAX_REQUESTS_PER_WINDOW = 3;
const SMS_MAX_ATTEMPTS = 5;

export function generateOtp(): string {
  const bytes = crypto.randomBytes(4).readUInt32BE(0);
  return String(100000 + (bytes % 900000));
}

export async function createAndSendOtp(
  email: string,
  purpose: OtpPurpose
): Promise<void> {
  await Otp.update({ consumedAt: new Date() }, { where: { email, purpose, consumedAt: null } });

  const code = generateOtp();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + ENV.OTP_EXPIRY_MINUTES * 60 * 1000);

  await Otp.create({ email, purpose, codeHash, expiresAt });

  await sendMail(email, 'bharatSe - Login OTP', otpEmailTemplate(code, ENV.OTP_EXPIRY_MINUTES));
}

export async function verifyOtp(email: string, purpose: OtpPurpose, code: string): Promise<boolean> {
  const otp = await Otp.findOne({
    where: {
      email,
      purpose,
      consumedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
  });

  if (!otp) return false;

  const matches = await bcrypt.compare(code, otp.codeHash || '');
  if (matches) {
    await otp.update({ consumedAt: new Date() });
  }
  return matches;
}

export async function createAndSendSmsOtp(
  phone: string,
  purpose: OtpPurpose = 'user_login',
  email: string | null = null
): Promise<{ requestId: string; expiresIn: number; resendAfterSeconds: number }> {
  const now = new Date();
  const recent = await Otp.findAll({
    where: {
      phone,
      purpose,
      createdAt: { [Op.gte]: new Date(now.getTime() - SMS_REQUEST_WINDOW_MS) },
    },
    order: [['createdAt', 'DESC']],
  });

  if (recent.length >= SMS_MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[recent.length - 1];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(
        (SMS_REQUEST_WINDOW_MS - (now.getTime() - oldest.createdAt.getTime())) / 1000
      )
    );
    throw new ApiError(429, 'Too many OTP requests. Please try again later.', {
      retryAfterSeconds,
    });
  }

  const latest = recent[0];
  if (latest && now.getTime() - latest.createdAt.getTime() < SMS_RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(
        (SMS_RESEND_COOLDOWN_MS - (now.getTime() - latest.createdAt.getTime())) / 1000
      )
    );
    throw new ApiError(429, 'Please wait before requesting a new OTP.', {
      retryAfterSeconds,
    });
  }

  const sessionId = await requestSmsOtp(phone);

  await Otp.update(
    { consumedAt: now },
    { where: { phone, purpose, consumedAt: null } }
  );

  const otp = await Otp.create({
    phone,
    purpose,
    email,
    sessionId,
    expiresAt: new Date(now.getTime() + ENV.OTP_EXPIRY_MINUTES * 60 * 1000),
  });

  return {
    requestId: otp.id,
    expiresIn: ENV.OTP_EXPIRY_MINUTES * 60,
    resendAfterSeconds: SMS_RESEND_COOLDOWN_MS / 1000,
  };
}

export async function verifySmsOtp(
  requestId: string,
  phone: string,
  code: string,
  purpose: OtpPurpose = 'user_login',
  email: string | null = null
): Promise<boolean> {
  const otp = await Otp.findOne({
    where: {
      id: requestId,
      phone,
      purpose,
      ...(email ? { email } : {}),
      consumedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
  });

  if (!otp?.sessionId) return false;

  const attempts = otp.attempts + 1;
  if (attempts > SMS_MAX_ATTEMPTS) {
    await otp.update({ consumedAt: new Date() });
    return false;
  }

  await otp.update({ attempts });

  const matches = await verifyWithProvider(otp.sessionId, code);
  if (matches || attempts >= SMS_MAX_ATTEMPTS) {
    await otp.update({ consumedAt: new Date() });
  }

  return matches;
}
