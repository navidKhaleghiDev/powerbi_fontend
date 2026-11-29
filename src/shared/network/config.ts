import { appEnv } from '@/shared/config/env';

import type { ApiConfig } from './type';

export const API_CONFIG: ApiConfig = {
  baseURL: appEnv.apiBaseUrl,
  timeout: 30_000,
  headers: { Accept: 'application/json' },
};

export const TOKEN_STORAGE_KEYS = {
  ACCESS_TOKEN: 'control-center.access-token',
  REFRESH_TOKEN: 'control-center.refresh-token',
} as const;

export const TOKEN_CONFIG = {
  accessTokenKey: TOKEN_STORAGE_KEYS.ACCESS_TOKEN,
  refreshTokenKey: TOKEN_STORAGE_KEYS.REFRESH_TOKEN,
} as const;

const fallbackMessage = (): string =>
  document.documentElement.lang === 'fa'
    ? 'خطای داخلی رخ داده است.'
    : 'Something went wrong. Please try again.';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const MAX_ERROR_DEPTH = 100;

const messageFromValue = (value: unknown, depth = 0): string | null => {
  if (depth > MAX_ERROR_DEPTH) return null;
  if (typeof value === 'string') return value.trim() || null;
  if (Array.isArray(value)) {
    const messages = value
      .map((item) => messageFromValue(item, depth + 1))
      .filter((message): message is string => Boolean(message));
    return messages.length ? messages.map((message) => `• ${message}`).join('\n') : null;
  }
  return null;
};

export const getApiErrorMessage = (error: unknown): string => {
  if (!isRecord(error)) return fallbackMessage();

  const response = isRecord(error.response) ? error.response : null;
  const data = response && isRecord(response.data) ? response.data : null;
  for (const value of [data?.error, data?.message, error.error, error.message]) {
    const message = messageFromValue(value);
    if (message) return message;
  }
  return fallbackMessage();
};
