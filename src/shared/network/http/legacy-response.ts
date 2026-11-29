import { axiosClient } from './http';
import { normalizeError } from '../utils/normalize-error';

import type { HttpRequestConfig } from './client';
import type { AxiosResponse } from 'axios';

/** Adapter for existing callers that consume a Fetch Response. */
export const requestRawResponse = async (
  endpoint: string,
  init: RequestInit = {},
  options: HttpRequestConfig = {},
): Promise<Response> => {
  const headers = Object.fromEntries(new Headers(init.headers).entries());
  let response: AxiosResponse<string>;
  try {
    response = await axiosClient.request<string>({
      url: endpoint,
      method: init.method ?? 'GET',
      headers,
      data: init.body,
      signal: init.signal ?? undefined,
      timeout: options.timeout,
      onUploadProgress: options.onUploadProgress,
      onDownloadProgress: options.onDownloadProgress,
      responseType: 'text',
      rawResponse: true,
    });
  } catch (error) {
    throw await normalizeError(error);
  }
  const responseHeaders = new Headers();
  Object.entries(response.headers).forEach(([name, value]) => {
    if (typeof value === 'string') responseHeaders.set(name, value);
  });
  return new Response([204, 205, 304].includes(response.status) ? null : response.data, {
    status: response.status === 304 ? 200 : response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
};
