import type { CreateAxiosDefaults } from 'axios';

const timeoutFromEnv = Number(import.meta.env.VITE_API_TIMEOUT_MS);

export const API_CONFIG = {
  baseURL: import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_BASE_URL?.trim() ?? ''),
  timeout: Number.isFinite(timeoutFromEnv) && timeoutFromEnv > 0 ? timeoutFromEnv : 30_000,
  withCredentials: true,
  validateStatus: () => true,
  headers: { Accept: 'application/json' },
} satisfies CreateAxiosDefaults;

export const TOKEN_CONFIG = {
  accessTokenKey: 'AT',
  refreshTokenKey: 'RF',
} as const;
