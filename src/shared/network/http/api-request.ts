import type { Http } from './client';

/** Compatibility wrapper for callers that still use the Fetch Response API. */
export const createApiRequest =
  (client: Pick<Http, 'request'>) =>
  (endpoint: string, init: RequestInit = {}): Promise<Response> =>
    client.request(endpoint, init);
