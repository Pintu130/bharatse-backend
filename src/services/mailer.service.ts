import nodemailer, { type Transporter } from 'nodemailer';
import { ENV } from '../config/env';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: ENV.MAIL.HOST,
      port: ENV.MAIL.PORT,
      secure: ENV.MAIL.PORT === 465,
      auth: ENV.MAIL.USER && ENV.MAIL.PASS ? { user: ENV.MAIL.USER, pass: ENV.MAIL.PASS } : undefined,
      connectionTimeout: ENV.MAIL.TIMEOUT,
      greetingTimeout: ENV.MAIL.TIMEOUT,
      socketTimeout: ENV.MAIL.TIMEOUT,
    });
  }
  return transporter;
}

export async function sendMail(
  to: string,
  subject: string,
  html: string
): Promise<void> {
  await getTransporter().sendMail({
    from: ENV.MAIL.FROM,
    to,
    subject,
    html,
  });
  console.log(`[Mail] Email sent to ${to}`);
}

export function otpEmailTemplate(otp: string, expiresInMin: number): string {
  return `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:480px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;">
        <div style="background:#111827;color:#ffffff;padding:20px;text-align:center;">
          <h2 style="margin:0;font-size:20px;">bharatSe</h2>
        </div>
        <div style="padding:28px;">
          <p style="font-size:15px;color:#374151;margin:0 0 16px;">Your One-Time Password (OTP) is</p>
          <div style="text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:#111827;background:#f3f4f6;border-radius:8px;padding:16px;">${otp}</div>
          <p style="font-size:14px;color:#6b7280;margin:16px 0 0;">This OTP is valid for <b>${expiresInMin} minutes</b>. Do not share it with anyone.</p>
        </div>
      </div>
    </body>
  </html>
  `;
}
