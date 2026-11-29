import { Http } from './client';

export { Http } from './client';
export type { HttpRequestConfig } from './client';
export * from '../endpoints';
export { parseDownloadFilename, saveBlob } from '../utils/save-blob';

/** Shared application HTTP facade. Feature API modules use this instance. */
export const http = new Http();

/** Compatibility wrapper for callers that still use the Fetch Response API. */
const createApiRequest =
  (client: Pick<Http, 'request'>) =>
  (endpoint: string, init: RequestInit = {}): Promise<Response> =>
    client.request(endpoint, init);

export const apiRequest = createApiRequest(http);
