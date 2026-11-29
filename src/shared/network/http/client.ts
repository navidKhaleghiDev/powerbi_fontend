import { clearAuthTokens, getAccessToken } from '@/features/auth/api/auth-session';

import { API_CONFIG } from '../config';
import { API_LOGIN, API_TOKEN_REFRESH } from '../endpoints';
import { messageFromErrorBody, readError } from './error-body';
import { axiosClient } from '../http';
import { requestRawResponse } from './legacy-response';
import { ApiRequestError, normalizeError } from './normalize-error';
import { TokenRefresh } from './refresh';

import type { AxiosRequestConfig, AxiosResponse } from 'axios';

export type HttpRequestConfig = Omit<AxiosRequestConfig, 'signal'> & {
  signal?: AbortSignal;
  skipAuthRefresh?: boolean;
};

export class Http {
  private readonly refresh = new TokenRefresh((endpoint, init) => this.requestRaw(endpoint, init));

  private async axiosResponse<T>(
    endpoint: string,
    config: HttpRequestConfig,
  ): Promise<AxiosResponse<T>> {
    const access = getAccessToken();
    const headers = new Headers(config.headers as HeadersInit | undefined);
    if (access && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${access}`);
    const requestConfig = {
      ...config,
      url: endpoint,
      headers: Object.fromEntries(headers.entries()),
    };
    try {
      let response = await axiosClient.request<T>(requestConfig);
      if (
        response.status === 401 &&
        !config.skipAuthRefresh &&
        endpoint !== API_LOGIN &&
        endpoint !== API_TOKEN_REFRESH
      ) {
        const refreshed =
          access && getAccessToken() !== access ? getAccessToken() : await this.refresh.once();
        if (refreshed) {
          const retryHeaders = new Headers(requestConfig.headers);
          retryHeaders.set('Authorization', `Bearer ${refreshed}`);
          response = await axiosClient.request<T>({
            ...requestConfig,
            headers: Object.fromEntries(retryHeaders.entries()),
          });
          if (response.status === 401 && getAccessToken() === refreshed) clearAuthTokens();
        }
      }
      if (response.status < 200 || response.status >= 300) {
        let body: unknown = response.data;
        if (body instanceof Blob) {
          const text = await body.text();
          try {
            body = JSON.parse(text) as unknown;
          } catch {
            body = text;
          }
        }
        throw new ApiRequestError(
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
      return response;
    } catch (error) {
      throw await normalizeError(error);
    }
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
    const headers = new Headers(init.headers);
    const access = getAccessToken();
    if (access) headers.set('Authorization', `Bearer ${access}`);

    const response = await this.requestRaw(endpoint, { ...init, headers }, init.axiosConfig);
    if (
      response.status !== 401 ||
      init.skipAuthRefresh ||
      endpoint === API_LOGIN ||
      endpoint === API_TOKEN_REFRESH
    ) {
      if (!response.ok) throw new Error(await readError(response));
      return response;
    }

    // All concurrent 401 responses share the TokenRefresh promise.
    const refreshedAccess =
      access && getAccessToken() !== access ? getAccessToken() : await this.refresh.once();
    if (!refreshedAccess) throw new Error(await readError(response));

    const retryHeaders = new Headers(init.headers);
    retryHeaders.set('Authorization', `Bearer ${refreshedAccess}`);
    const retryResponse = await this.requestRaw(
      endpoint,
      { ...init, headers: retryHeaders },
      init.axiosConfig,
    );
    if (retryResponse.status === 401 && getAccessToken() === refreshedAccess) clearAuthTokens();
    if (!retryResponse.ok) throw new Error(await readError(retryResponse));
    return retryResponse;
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
    const response = await this.axiosResponse<T>(endpoint, config);
    if (response.status === 204 || response.status === 205 || response.data === '')
      return undefined as T;
    if (typeof response.data !== 'string') return response.data;
    try {
      return JSON.parse(response.data) as T;
    } catch {
      throw new Error('The server returned an invalid JSON response');
    }
  }

  public requestRaw(
    endpoint: string,
    init: RequestInit = {},
    options: HttpRequestConfig = {},
  ): Promise<Response> {
    return requestRawResponse(endpoint, init, options);
  }
}
