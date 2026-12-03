import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const envLocalFile = path.resolve(process.cwd(), '.env.local');
const envFile =
  process.env.NODE_ENV === 'production'
    ? path.resolve(process.cwd(), '.env')
    : path.resolve(process.cwd(), 'local.env');

if (fs.existsSync(envLocalFile)) {
  dotenv.config({ path: envLocalFile });
}
dotenv.config({ path: envFile });

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || (nodeEnv === 'production' ? '' : 'dev-secret');
const jwtRefreshSecret =
  process.env.JWT_REFRESH_SECRET || (nodeEnv === 'production' ? '' : 'dev-refresh-secret');
const smsProvider = process.env.SMS_PROVIDER || '2factor';
const twoFactorApiKey = process.env.TWO_FACTOR_API_KEY || '';

if (nodeEnv === 'production' && (jwtSecret.length < 32 || jwtRefreshSecret.length < 32)) {
  throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be at least 32 characters in production');
}

if (nodeEnv === 'production' && smsProvider === '2factor' && !twoFactorApiKey) {
  throw new Error('TWO_FACTOR_API_KEY is required when SMS_PROVIDER=2factor');
}

export const ENV = {
  NODE_ENV: nodeEnv,
  PORT: parseInt(process.env.PORT || '7000', 10),
  APP_BASE_URL: process.env.APP_BASE_URL || 'http://localhost:7000',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  ADMIN_URL: process.env.ADMIN_URL || 'http://localhost:3001',

  SMS_PROVIDER: smsProvider,
  TWO_FACTOR_API_KEY: twoFactorApiKey,
  TWO_FACTOR_OTP_TEMPLATE: process.env.TWO_FACTOR_OTP_TEMPLATE || '',
  SMS_COUNTRY_CODE: process.env.SMS_COUNTRY_CODE || '91',

  DATABASE_URL: process.env.DATABASE_URL || '',

  DB: {
    HOST: process.env.DB_HOST || 'localhost',
    USER: process.env.DB_USER || 'postgres',
    PASS: process.env.DB_PASS || '',
    NAME: process.env.DB_NAME || 'bharatse',
    PORT: parseInt(process.env.DB_PORT || '5432', 10),
    SSL: process.env.DB_SSL === 'true',
  },

  JWT: {
    SECRET: jwtSecret,
    REFRESH_SECRET: jwtRefreshSecret,
    ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY || '15m',
    REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  OTP_EXPIRY_MINUTES: parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10),

  NEWSLETTER_NOTIFY_EMAIL: process.env.NEWSLETTER_NOTIFY_EMAIL || '',
  CONTACT_NOTIFY_EMAIL: process.env.CONTACT_NOTIFY_EMAIL || '',

  MAIL: {
    HOST: process.env.MAIL_HOST || 'smtp.ethereal.email',
    PORT: parseInt(process.env.MAIL_PORT || '587', 10),
    USER: process.env.MAIL_USERNAME || process.env.MAIL_USER || '',
    PASS: process.env.MAIL_PASSWORD || '',
    FROM: process.env.MAIL_FROM_NAME || 'noreply@bharatse.com',
    TIMEOUT: parseInt(process.env.MAIL_TIMEOUT || '30000', 10),
  },

  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',

  CLOUDINARY: {
    CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
    API_KEY: process.env.CLOUDINARY_API_KEY || '',
    API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  },

  RAZORPAY: {
    KEY_ID: process.env.RAZORPAY_KEY_ID || '',
    KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
    WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },

  ADMIN: {
    EMAIL: process.env.ADMIN_EMAIL || 'admin@bharatse.com',
    PASSWORD: process.env.ADMIN_PASSWORD || '',
  },
};
