import { useMutation } from '@tanstack/react-query';

import { saveTokens } from '@/features/auth/api/auth-session';
import { API_LOGIN } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export { clearAuthTokens, getAccessToken, hasAccessToken } from './auth-session';

export interface LoginCredentials {
  username: string;
  password: string;
}

export async function login(credentials: LoginCredentials): Promise<void> {
  const tokens: unknown = await http.post<unknown>(API_LOGIN, credentials, {
    skipAuthRefresh: true,
  });
  if (
    !tokens ||
    typeof tokens !== 'object' ||
    !('access' in tokens) ||
    typeof tokens.access !== 'string' ||
    !('refresh' in tokens) ||
    typeof tokens.refresh !== 'string'
  ) {
    throw new Error('The login response did not contain valid tokens');
  }
  saveTokens({ access: tokens.access, refresh: tokens.refresh });
}

export function usePostLogin() {
  return useMutation({ mutationKey: ['login'], mutationFn: login });
}
