import {
  create,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

import { API_CONFIG, AUTHORIZATION_HEADER, BEARER_PREFIX, TOKEN_CONFIG } from '../config';
import { API_TOKEN_REFRESH } from '../endpoints';
import { messageFromErrorBody } from '../utils/error-body';
import { ApiRequestError, normalizeError } from '../utils/normalize-error';

import type { HttpRequestConfig } from '../type';

// Technical depth : what is the use cas of this in hole our application

export class Http {
  private readonly api: AxiosInstance;
  private refreshInProgress: Promise<string | null> | null = null;

  constructor(config: AxiosRequestConfig = {}) {
    this.api = create({
      ...API_CONFIG,
      ...config,
    });
    this.api.interceptors.request.use((request) => this.applyAccessToken(request));
    this.api.interceptors.response.use(
      async (response) => {
        if (
          response.status === 401 &&
          !response.config.authRetried &&
          !response.config.skipAuthRefresh
        ) {
          const authorization = response.config.headers.get(AUTHORIZATION_HEADER);
          const access =
            typeof authorization === 'string' && authorization.startsWith(BEARER_PREFIX)
              ? authorization.slice(BEARER_PREFIX.length)
              : null;
          const refreshed =
            access && this.readAccessToken() !== access
              ? this.readAccessToken()
              : await this.refreshOnce();
          if (refreshed) {
            response.config.headers.set(AUTHORIZATION_HEADER, `${BEARER_PREFIX}${refreshed}`);
            return this.api.request({ ...response.config, authRetried: true });
          }
        }
        if (response.status === 401 && response.config.authRetried) {
          const access = this.readAccessToken();
          if (
            access &&
            response.config.headers.get(AUTHORIZATION_HEADER) === `${BEARER_PREFIX}${access}`
          )
            this.removeAuthTokens();
        }
        if (response.status >= 200 && response.status < 300) return response;
        throw await this.responseError(response);
      },
      async (error: unknown) => Promise.reject(await normalizeError(error)),
    );
  }

  private applyAccessToken(request: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
    const access = this.readAccessToken();
    if (access && !request.headers.has(AUTHORIZATION_HEADER))
      request.headers.set(AUTHORIZATION_HEADER, `${BEARER_PREFIX}${access}`);
    return request;
  }

  /** Concurrent 401s on this client share one refresh request. */
  private refreshOnce(): Promise<string | null> {
    this.refreshInProgress ??= this.refreshAccessToken().finally(() => {
      this.refreshInProgress = null;
    });
    return this.refreshInProgress;
  }

  private async refreshAccessToken(): Promise<string | null> {
    const refresh = localStorage.getItem(TOKEN_CONFIG.refreshTokenKey);
    if (!refresh) {
      if (this.readAccessToken()) this.removeAuthTokens();
      return null;
    }

    let result: unknown;
    try {
      result = await this.post<unknown>(API_TOKEN_REFRESH, { refresh }, { skipAuthRefresh: true });
    } catch (error) {
      if (localStorage.getItem(TOKEN_CONFIG.refreshTokenKey) !== refresh)
        return this.readAccessToken();
      if (error instanceof ApiRequestError && error.status === 401) this.removeAuthTokens();
      throw error;
    }
    if (localStorage.getItem(TOKEN_CONFIG.refreshTokenKey) !== refresh)
      return this.readAccessToken();
    if (
      !result ||
      typeof result !== 'object' ||
      !('access' in result) ||
      typeof result.access !== 'string'
    ) {
      this.removeAuthTokens();
      throw new Error('The token refresh response did not contain a valid access token');
    }
    localStorage.setItem(TOKEN_CONFIG.accessTokenKey, result.access);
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
    return localStorage.getItem(TOKEN_CONFIG.accessTokenKey);
  }

  /** Clear the access and refresh tokens together, as logout and failed refresh already do. */
  public removeAuthTokens(): void {
    localStorage.removeItem(TOKEN_CONFIG.refreshTokenKey);
    localStorage.removeItem(TOKEN_CONFIG.accessTokenKey);
    window.dispatchEvent(new Event('control-center:session-change'));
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

  public async get<T>(endpoint: string, options: HttpRequestConfig = {}): Promise<T> {
    return this.responseData<T>(endpoint, { ...options, method: 'GET' });
  }

  public async request<T>(config: HttpRequestConfig & { url: string; method: string }): Promise<T> {
    const { url, ...options } = config;
    return this.responseData<T>(url, options);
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
    // JSON decoding is method-specific: text and binary callers retain their response types.
    const response = await this.axiosResponse<T>(endpoint, {
      ...config,
      responseType: config.responseType ?? 'json',
      transitional: { ...config.transitional, silentJSONParsing: false },
    });
    if (response.status === 204 || response.status === 205 || response.data === '')
      return undefined as T;
    return response.data;
  }
}

/** Shared application HTTP facade. Feature API modules use this instance. */
export const http = new Http();
