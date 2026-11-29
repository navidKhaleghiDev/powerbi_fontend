import type { AxiosRequestConfig } from 'axios';

interface ApiError {
  message: string;
  status: number;
  error?: string;
};

interface TokenResponse  {
  access_token?: string;
  refresh_token?: string;
};

interface HttpRequestConfig extends Omit<AxiosRequestConfig, 'signal'> {
  signal?: AbortSignal;
  skipAuthRefresh?: boolean;
} 

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    rawResponse?: boolean;
    authRetried?: boolean;
  }
}

export type { ApiError, TokenResponse, HttpRequestConfig };
