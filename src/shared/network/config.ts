import type { CreateAxiosDefaults } from 'axios';

export const API_CONFIG = {
  // TODO : Check this i did not get that
  baseURL: import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_BASE_URL?.trim() ?? ''),
  timeout: Number(import.meta.env.VITE_API_TIMEOUT_MS),
  withCredentials: true,
  validateStatus: () => true,
  headers: { Accept: 'application/json' },
} satisfies CreateAxiosDefaults;

export const TOKEN_CONFIG = {
  accessTokenKey: 'AT',
  refreshTokenKey: 'RF',
} as const;

export const AUTHORIZATION_HEADER = 'Authorization';
export const BEARER_PREFIX = 'Bearer ';
