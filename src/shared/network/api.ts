import axios, { type AxiosResponse } from 'axios';

import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
} from '@/features/auth/api/auth-session';
import { readError } from '@/shared/network/http';

import { API_CONFIG } from './config';
import { API_LOGIN, API_TOKEN_REFRESH } from './endpoints';

export * from './endpoints';

export class Http {
  private refreshInProgress: Promise<string | null> | null = null;

  private readonly axiosInstance = axios.create({
    baseURL: API_CONFIG.baseURL,
    timeout: API_CONFIG.timeout,
    headers: API_CONFIG.headers,
    responseType: 'text',
    validateStatus: () => true,
  });

  constructor() {
    this.axiosInstance.interceptors.request.use((config) => {
      const locale = document.documentElement.lang === 'en' ? 'en' : 'fa';
      config.headers.set('Accept-Language', locale);
      config.headers.set('Content-Language', locale);
      return config;
    });

    this.axiosInstance.interceptors.response.use((response: AxiosResponse<string>) => {
      const responseHeaders = new Headers();
      for (const [name, value] of Object.entries(response.headers)) {
        if (typeof value === 'string') responseHeaders.set(name, value);
      }
      const body = [204, 205, 304].includes(response.status) ? null : response.data;
      return {
        ...response,
        data: new Response(body, {
          status: response.status,
          statusText: response.statusText,
          headers: responseHeaders,
        }),
      };
    });
  }

  public async request(endpoint: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    const access = getAccessToken();
    if (access) headers.set('Authorization', `Bearer ${access}`);

    const response = await this.requestRaw(endpoint, { ...init, headers });
    if (response.status !== 401 || endpoint === API_LOGIN || endpoint === API_TOKEN_REFRESH) {
      if (!response.ok) throw new Error(await readError(response));
      return response;
    }

    // All concurrent 401 responses share one refresh request through refreshAccessTokenOnce.
    const refreshedAccess =
      access && getAccessToken() !== access
        ? getAccessToken()
        : await this.refreshAccessTokenOnce();
    if (!refreshedAccess) throw new Error(await readError(response));

    const retryHeaders = new Headers(init.headers);
    retryHeaders.set('Authorization', `Bearer ${refreshedAccess}`);
    const retryResponse = await this.requestRaw(endpoint, { ...init, headers: retryHeaders });
    if (retryResponse.status === 401 && getAccessToken() === refreshedAccess) clearAuthTokens();
    if (!retryResponse.ok) throw new Error(await readError(retryResponse));
    return retryResponse;
  }

  public async get<T>(endpoint: string): Promise<T> {
    return http.get<T>(endpoint);
  }

  public async post<T>(endpoint: string, data: unknown): Promise<T> {
    return http.post<T>(endpoint, data);
  }

  public async put<T>(endpoint: string, data: unknown): Promise<T> {
    return http.put<T>(endpoint, data);
  }

  public async patch<T>(endpoint: string, data: unknown): Promise<T> {
    return http.patch<T>(endpoint, data);
  }

  public async delete<T>(endpoint: string): Promise<T> {
    return http.delete<T>(endpoint);
  }

  public async requestRaw(endpoint: string, init: RequestInit = {}): Promise<Response> {
    const headers = Object.fromEntries(new Headers(init.headers).entries());
    const response = await this.axiosInstance.request<string, AxiosResponse<Response>>({
      url: endpoint,
      method: init.method ?? 'GET',
      headers,
      data: init.body,
      signal: init.signal ?? undefined,
    });
    return response.data;
  }

  private refreshAccessTokenOnce(): Promise<string | null> {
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
      throw new Error(await readError(response));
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
}

export const http = new Http();

export const apiRequest = (endpoint: string, init: RequestInit = {}): Promise<Response> =>
  http.request(endpoint, init);

export { getApiErrorMessage } from './config';
