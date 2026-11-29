
import type { CreateAxiosDefaults } from 'axios';

export const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "https://localhost/api",
  timeout: Number(import.meta.env.VITE_API_TIMEOUT_MS) ?? 30_000,
  withCredentials : true,
  headers: { Accept: 'application/json' },
} satisfies CreateAxiosDefaults

export const TOKEN_CONFIG = {
  accessTokenKey: 'AT',
  refreshTokenKey: 'RF',
} as const;


