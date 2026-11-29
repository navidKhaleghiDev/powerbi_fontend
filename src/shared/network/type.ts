import type { AxiosRequestConfig } from 'axios';

type ApiError = {
  message: string;
  status: number;
  error?: string;
};

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
};

type HttpRequestConfig = Omit<AxiosRequestConfig, 'signal'> & {
  signal?: AbortSignal;
  skipAuthRefresh?: boolean;
};

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    rawResponse?: boolean;
    authRetried?: boolean;
  }
}

export type { ApiError, TokenResponse, HttpRequestConfig };
