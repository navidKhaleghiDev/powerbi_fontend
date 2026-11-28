import { TOKEN_STORAGE_KEYS } from '@/shared/network/config';

const ACCESS_TOKEN_KEY = TOKEN_STORAGE_KEYS.ACCESS_TOKEN;
const REFRESH_TOKEN_KEY = TOKEN_STORAGE_KEYS.REFRESH_TOKEN;

const readToken = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const saveTokens = (tokens: { access: string; refresh: string }): void => {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
  window.dispatchEvent(new Event('control-center:session-change'));
};

export const clearAuthTokens = (): void => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event('control-center:session-change'));
};

export const getAccessToken = (): string | null => readToken(ACCESS_TOKEN_KEY);
export const getRefreshToken = (): string | null => readToken(REFRESH_TOKEN_KEY);
export const hasAccessToken = (): boolean => Boolean(getAccessToken());

export const saveAccessToken = (access: string): void => {
  localStorage.setItem(ACCESS_TOKEN_KEY, access);
};
