import { ENV } from '../config/env';
import { ApiError } from '../utils/ApiError';

const BASE_URL = 'https://2factor.in/API/V1';
const TIMEOUT_MS = 8000;

interface TwoFactorResponse {
  Status?: string;
  Details?: unknown;
}

export function normalizePhone(input: string): string {
  const cleaned = input.replace(/[\s()\-]/g, '');
  const digits = cleaned.replace(/^\+/, '');
  const countryCode = ENV.SMS_COUNTRY_CODE.replace(/\D/g, '');

  let national = digits;
  if (digits.startsWith(countryCode) && digits.length > countryCode.length + 8) {
    national = digits.slice(countryCode.length);
  } else if (digits.startsWith('0')) {
    national = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(national)) {
    throw new ApiError(400, 'Invalid mobile number');
  }

  return `+${countryCode}${national}`;
}

export function maskPhone(phone: string): string {
  return `${phone.slice(0, 3)}******${phone.slice(-4)}`;
}

function ensureConfigured(): void {
  if (ENV.SMS_PROVIDER !== '2factor' || !ENV.TWO_FACTOR_API_KEY) {
    throw new ApiError(503, 'SMS service is not configured');
  }
}

async function callApi(path: string): Promise<TwoFactorResponse> {
  ensureConfigured();

  const url = `${BASE_URL}/${encodeURIComponent(ENV.TWO_FACTOR_API_KEY)}/${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(503, 'SMS service temporarily unavailable');
  }

  let data: TwoFactorResponse;
  try {
    data = (await response.json()) as TwoFactorResponse;
  } catch {
    throw new ApiError(502, 'Invalid response from SMS service');
  }

  if (!response.ok || !data || typeof data !== 'object') {
    throw new ApiError(502, 'SMS service request failed');
  }

  return data;
}

export async function requestSmsOtp(phone: string): Promise<string> {
  const destination = encodeURIComponent(phone.replace('+', ''));
  const template = ENV.TWO_FACTOR_OTP_TEMPLATE
    ? `/${encodeURIComponent(ENV.TWO_FACTOR_OTP_TEMPLATE)}`
    : '';
  const data = await callApi(`SMS/${destination}/AUTOGEN${template}`);

  if (data.Status !== 'Success' || typeof data.Details !== 'string' || !data.Details) {
    const detail = typeof data.Details === 'string' ? data.Details : 'Unknown provider error';
    console.error('[SMS] OTP send failed:', detail);
    throw new ApiError(
      502,
      ENV.NODE_ENV === 'production'
        ? 'Failed to send OTP. Please try again.'
        : `Failed to send OTP: ${detail}`
    );
  }

  return data.Details;
}

export async function verifySmsOtp(sessionId: string, otp: string): Promise<boolean> {
  const data = await callApi(
    `SMS/VERIFY/${encodeURIComponent(sessionId)}/${encodeURIComponent(otp)}`
  );

  return data.Status === 'Success' && String(data.Details || '').toLowerCase().includes('matched');
}
