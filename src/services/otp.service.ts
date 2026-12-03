import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { Op } from 'sequelize';
import Otp from '../models/otp.model';
import type { OtpPurpose } from '../models/otp.model';
import { ENV } from '../config/env';
import { sendMail, otpEmailTemplate } from './mailer.service';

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

  const matches = await bcrypt.compare(code, otp.codeHash);
  if (matches) {
    await otp.update({ consumedAt: new Date() });
  }
  return matches;
}
