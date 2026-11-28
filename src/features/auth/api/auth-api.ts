import { saveTokens } from '@/features/auth/api/auth-session';
import { http } from '@/shared/network/api';
import { API_LOGIN } from '@/shared/network/endpoints';
import { readError } from '@/shared/network/http';

export { clearAuthTokens, getAccessToken, hasAccessToken } from './auth-session';

export interface LoginCredentials {
  username: string;
  password: string;
}

export const login = async (credentials: LoginCredentials): Promise<void> => {
  const response = await http.requestRaw(API_LOGIN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  if (!response.ok) throw new Error(await readError(response));

  const tokens: unknown = await response.json();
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
};
