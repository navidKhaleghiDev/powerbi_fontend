import { TOKEN_CONFIG } from '@/shared/network/config';

const ACCESS_TOKEN_KEY = TOKEN_CONFIG.accessTokenKey;
const REFRESH_TOKEN_KEY = TOKEN_CONFIG.refreshTokenKey;

const cookieAttributes = (): string =>
  `Path=/; SameSite=Strict${typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : ''}`;

const readToken = (key: string): string | null => {
  if (typeof document === 'undefined') return null;
  const prefix = `${encodeURIComponent(key)}=`;
  const cookie = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!cookie) return null;
  try {
    return decodeURIComponent(cookie.slice(prefix.length));
  } catch {
    return null;
  }
};

const writeToken = (key: string, value: string): void => {
  document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; ${cookieAttributes()}`;
};

const removeToken = (key: string): void => {
  document.cookie = `${encodeURIComponent(key)}=; Max-Age=0; ${cookieAttributes()}`;
};

const clearLegacyStorage = (): void => {
  try {
    for (const key of [
      ACCESS_TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      'control-center.access-token',
      'control-center.refresh-token',
    ]) {
      localStorage.removeItem(key);
    }
  } catch {
    // Storage may be disabled; cookie-based authentication still works.
  }
};

clearLegacyStorage();

export const saveTokens = (tokens: { access: string; refresh: string }): void => {
  clearLegacyStorage();
  writeToken(ACCESS_TOKEN_KEY, tokens.access);
  writeToken(REFRESH_TOKEN_KEY, tokens.refresh);
  window.dispatchEvent(new Event('control-center:session-change'));
};

export const clearAuthTokens = (): void => {
  clearLegacyStorage();
  removeToken(ACCESS_TOKEN_KEY);
  removeToken(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event('control-center:session-change'));
};

export const getAccessToken = (): string | null => readToken(ACCESS_TOKEN_KEY);
export const getRefreshToken = (): string | null => readToken(REFRESH_TOKEN_KEY);
export const hasAccessToken = (): boolean => Boolean(getAccessToken());

export const saveAccessToken = (access: string): void => {
  writeToken(ACCESS_TOKEN_KEY, access);
};
