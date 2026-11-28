type ApiConfig = {
  baseURL: string;
  timeout: number;
  headers?: Record<string, string>;
};

type ApiError = {
  message: string;
  status: number;
  error?: string;
};

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
};

export type { ApiConfig, ApiError, TokenResponse };
