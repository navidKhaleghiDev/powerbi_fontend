import { createApiRequest } from './http/api-request';
import { Http } from './http/client';

export { Http } from './http/client';
export type { HttpRequestConfig } from './http/client';
export * from './endpoints';
export { getApiErrorMessage } from './config';
export { ApiRequestError } from './http/normalize-error';
export { parseDownloadFilename, saveBlob } from './http/save-blob';

/** Shared application HTTP facade. Feature API modules use this instance. */
export const http = new Http();

export const apiRequest = createApiRequest(http);
