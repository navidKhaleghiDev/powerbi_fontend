import { create, type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';

import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
} from '@/features/auth/api/auth-session';

import { API_CONFIG } from '../config';
import { API_LOGIN, API_TOKEN_REFRESH } from '../endpoints';
import { requestRawResponse } from './legacy-response';
import { readError, messageFromErrorBody } from '../utils/error-body';
import { ApiRequestError, normalizeError } from '../utils/normalize-error';

import type { HttpRequestConfig } from '../type';

export class Http {
  private readonly api: AxiosInstance;
  private refreshInProgress: Promise<string | null> | null = null;

  constructor(config: AxiosRequestConfig = {}) {
    this.api = create({
      ...API_CONFIG,
      ...config,
    });

    this.api.interceptors.request.use((request) => {
      if (request.url !== API_LOGIN && request.url !== API_TOKEN_REFRESH) {
        const access = this.readAccessToken();
        if (access && !request.headers.has('Authorization'))
          request.headers.set('Authorization', `Bearer ${access}`);
      }
      return request;
    });

    this.api.interceptors.response.use(
      async (response) => {
        if (
          response.status === 401 &&
          !response.config.authRetried &&
          !response.config.skipAuthRefresh &&
          response.config.url !== API_LOGIN &&
          response.config.url !== API_TOKEN_REFRESH
        ) {
          const authorization = response.config.headers.get('Authorization');
          const access =
            typeof authorization === 'string' && authorization.startsWith('Bearer ')
              ? authorization.slice(7)
              : null;
          const refreshed =
            access && this.readAccessToken() !== access
              ? this.readAccessToken()
              : await this.refreshOnce();
          if (refreshed) {
            response.config.headers.set('Authorization', `Bearer ${refreshed}`);
            return this.api.request({ ...response.config, authRetried: true });
          }
        }
        if (response.status === 401 && response.config.authRetried) {
          const access = this.readAccessToken();
          if (access && response.config.headers.get('Authorization') === `Bearer ${access}`)
            this.removeAuthTokens();
        }
        if (response.config.rawResponse || (response.status >= 200 && response.status < 300))
          return response;
        throw await this.responseError(response);
      },
      async (error: unknown) => Promise.reject(await normalizeError(error)),
    );
  }

  /** Concurrent 401s on this client share one refresh request. */
  private refreshOnce(): Promise<string | null> {
    this.refreshInProgress ??= this.refreshAccessToken().finally(() => {
      this.refreshInProgress = null;
    });
    return this.refreshInProgress;
  }

  private async refreshAccessToken(): Promise<string | null> {
    const refresh = getRefreshToken();
    if (!refresh) {
      if (getAccessToken()) clearAuthTokens();
      return null;
    }

    const response = await this.requestRaw(API_TOKEN_REFRESH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (getRefreshToken() !== refresh) return getAccessToken();
    if (!response.ok) {
      if (response.status === 401) clearAuthTokens();
      throw new ApiRequestError(await readError(response), { status: response.status });
    }

    const result: unknown = await response.json();
    if (
      !result ||
      typeof result !== 'object' ||
      !('access' in result) ||
      typeof result.access !== 'string'
    ) {
      clearAuthTokens();
      throw new Error('The token refresh response did not contain a valid access token');
    }
    saveAccessToken(result.access);
    return result.access;
  }

  private async responseError(response: AxiosResponse): Promise<ApiRequestError> {
    let body: unknown = response.data;
    if (body instanceof Blob) {
      const text = await body.text();
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    }
    return new ApiRequestError(
      messageFromErrorBody(body) ?? `Request failed (${response.status})`,
      {
        status: response.status,
        code:
          body && typeof body === 'object' && 'code' in body && typeof body.code === 'string'
            ? body.code
            : undefined,
        details: body,
      },
    );
  }

  public readAccessToken(): string | null {
    return getAccessToken();
  }

  /** Clear the access and refresh tokens together, as logout and failed refresh already do. */
  public removeAuthTokens(): void {
    clearAuthTokens();
  }

  private async axiosResponse<T>(
    endpoint: string,
    config: HttpRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.api.request<T>({ ...config, url: endpoint });
  }

  /** Full response for status, headers, text, ArrayBuffer, and other Axios response types. */
  public getResponse<T>(
    endpoint: string,
    config: HttpRequestConfig = {},
  ): Promise<AxiosResponse<T>> {
    return this.axiosResponse<T>(endpoint, { ...config, method: 'GET' });
  }

  /** Upload FormData with optional progress, custom headers, timeout, and cancellation. */
  public async upload<T>(
    endpoint: string,
    formData: FormData,
    config: HttpRequestConfig = {},
  ): Promise<T> {
    const response = await this.axiosResponse<T>(endpoint, {
      ...config,
      method: 'POST',
      data: formData,
      timeout: config.timeout ?? API_CONFIG.timeout * 4,
    });
    return response.data;
  }

  /** Return binary data without manipulating the DOM. */
  public async download(endpoint: string, config: HttpRequestConfig = {}): Promise<Blob> {
    const response = await this.axiosResponse<Blob>(endpoint, {
      ...config,
      method: 'GET',
      responseType: 'blob',
      timeout: config.timeout ?? API_CONFIG.timeout * 4,
    });
    return response.data;
  }

  public async request(
    endpoint: string,
    init: RequestInit & { skipAuthRefresh?: boolean; axiosConfig?: HttpRequestConfig } = {},
  ): Promise<Response> {
    const response = await this.requestRaw(endpoint, init, {
      ...init.axiosConfig,
      skipAuthRefresh: init.skipAuthRefresh ?? init.axiosConfig?.skipAuthRefresh,
    });
    if (!response.ok) throw new Error(await readError(response));
    return response;
  }

  public async get<T>(endpoint: string, options: HttpRequestConfig = {}): Promise<T> {
    return this.responseData<T>(endpoint, { ...options, method: 'GET' });
  }

  public async post<T>(
    endpoint: string,
    data: unknown,
    options: HttpRequestConfig = {},
  ): Promise<T> {
    return this.responseData<T>(endpoint, { ...options, method: 'POST', data });
  }

  public async put<T>(
    endpoint: string,
    data: unknown,
    options: HttpRequestConfig = {},
  ): Promise<T> {
    return this.responseData<T>(endpoint, { ...options, method: 'PUT', data });
  }

  public async patch<T>(
    endpoint: string,
    data: unknown,
    options: HttpRequestConfig = {},
  ): Promise<T> {
    return this.responseData<T>(endpoint, { ...options, method: 'PATCH', data });
  }

  public async delete<T>(endpoint: string, options: HttpRequestConfig = {}): Promise<T> {
    return this.responseData<T>(endpoint, { ...options, method: 'DELETE' });
  }

  private async responseData<T>(endpoint: string, config: HttpRequestConfig): Promise<T> {
    // JSON decoding is method-specific: raw, text, and binary callers retain their response types.
    const response = await this.axiosResponse<T>(endpoint, {
      ...config,
      responseType: config.responseType ?? 'json',
      transitional: { ...config.transitional, silentJSONParsing: false },
    });
    if (response.status === 204 || response.status === 205 || response.data === '')
      return undefined as T;
    return response.data;
  }

  public requestRaw(
    endpoint: string,
    init: RequestInit = {},
    options: HttpRequestConfig = {},
  ): Promise<Response> {
    return requestRawResponse(this.api, endpoint, init, options);
  }
}

/** Shared application HTTP facade. Feature API modules use this instance. */
export const http = new Http();

/** Compatibility wrapper for callers that still use the Fetch Response API. */
const createApiRequest =
  (client: Pick<Http, 'request'>) =>
  (endpoint: string, init: RequestInit = {}): Promise<Response> =>
    client.request(endpoint, init);

export const apiRequest = createApiRequest(http);

export { readError } from '../utils/error-body';
