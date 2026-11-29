import { Http } from './client';

export { Http } from './client';
export type { HttpRequestConfig } from './client';
export * from './endpoints';
export { getApiErrorMessage } from './config';
export { ApiRequestError } from './normalize-error';
export { parseDownloadFilename, saveBlob } from './save-blob';

/** Shared application HTTP facade. Feature API modules use this instance. */
export const http = new Http();

export const apiRequest = (endpoint: string, init: RequestInit = {}): Promise<Response> =>
  http.request(endpoint, init);
