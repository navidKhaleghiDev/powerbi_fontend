import { clearAuthTokens, getAccessToken } from '@/features/auth/api/auth-session';

import { API_LOGIN, API_TOKEN_REFRESH } from '../endpoints';
import { messageFromErrorBody } from '../utils/error-body';
import { ApiRequestError, normalizeError } from '../utils/normalize-error';

import type { AxiosInstance, AxiosResponse } from 'axios';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Public requests may opt out of access-token refresh. */
    skipAuthRefresh?: boolean;
    /** Internal compatibility call that needs an HTTP response even for error statuses. */
    rawResponse?: boolean;
    /** Internal marker: a refreshed request must not retry again. */
    authRetried?: boolean;
  }
}

export const responseError = async (response: AxiosResponse): Promise<ApiRequestError> => {
  let body: unknown = response.data;
  if (body instanceof Blob) {
    const text = await body.text();
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  return new ApiRequestError(messageFromErrorBody(body) ?? `Request failed (${response.status})`, {
    status: response.status,
    code:
      body && typeof body === 'object' && 'code' in body && typeof body.code === 'string'
        ? body.code
        : undefined,
    details: body,
  });
};

/** Normalize terminal HTTP and transport failures without consuming the first refreshable 401. */
export const installResponseInterceptor = (client: AxiosInstance): void => {
  client.interceptors.response.use(
    async (response) => {
      if (response.config.rawResponse || (response.status >= 200 && response.status < 300))
        return response;
      if (
        response.status === 401 &&
        !response.config.authRetried &&
        !response.config.skipAuthRefresh &&
        response.config.url !== API_LOGIN &&
        response.config.url !== API_TOKEN_REFRESH
      )
        return response;
      if (response.status === 401 && response.config.authRetried) {
        const access = getAccessToken();
        if (access && response.config.headers.get('Authorization') === `Bearer ${access}`)
          clearAuthTokens();
      }
      throw await responseError(response);
    },
    async (error: unknown) => Promise.reject(await normalizeError(error)),
  );
};
