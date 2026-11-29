import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
} from '@/features/auth/api/auth-session';

import { API_TOKEN_REFRESH } from '../endpoints';
import { readError } from '../utils/error-body';
import { ApiRequestError } from '../utils/normalize-error';

type RawRequest = (endpoint: string, init: RequestInit) => Promise<Response>;

/** One controller per Http instance keeps concurrent 401s on a single refresh promise. */
export class TokenRefresh {
  private inProgress: Promise<string | null> | null = null;

  constructor(private readonly rawRequest: RawRequest) {}

  public once(): Promise<string | null> {
    this.inProgress ??= this.refresh().finally(() => {
      this.inProgress = null;
    });
    return this.inProgress;
  }

  private async refresh(): Promise<string | null> {
    const refresh = getRefreshToken();
    if (!refresh) {
      if (getAccessToken()) clearAuthTokens();
      return null;
    }

    const response = await this.rawRequest(API_TOKEN_REFRESH, {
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
}
