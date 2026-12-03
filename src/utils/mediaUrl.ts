import { ENV } from '../config/env';

const STOREFRONT_BASE = ENV.FRONTEND_URL.replace(/\/+$/, '');

export function resolveMediaUrl(value: string | null | undefined): string | null | undefined {
  if (!value) return value;
  if (!STOREFRONT_BASE) return value;
  if (value.startsWith('//')) return value;
  if (/^\/(images|uploads)\//.test(value)) {
    return `${STOREFRONT_BASE}${value}`;
  }
  return value;
}
