import { appEnv } from '@/shared/config/env';

import type { CreateAxiosDefaults } from 'axios';

export const API_CONFIG = {
  baseURL: appEnv.apiBaseUrl,
  timeout: 30_000,
  headers: { Accept: 'application/json' },
} satisfies CreateAxiosDefaults;

export const TOKEN_CONFIG = {
  accessTokenKey: 'AT',
  refreshTokenKey: 'RF',
} as const;
