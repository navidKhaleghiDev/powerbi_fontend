import { AxiosError, isCancel } from 'axios';

import { messageFromErrorBody } from './error-body';

// Technical Depth : what is the use case of this in our application

export class ApiRequestError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;
  readonly cause?: unknown;

  constructor(
    message: string,
    options: { status?: number; code?: string; details?: unknown; cause?: unknown } = {},
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.cause = options.cause;
  }
}

export const normalizeError = async (error: unknown): Promise<Error> => {
  if (isCancel(error)) {
    const cancelled = new Error('Request cancelled');
    cancelled.name = 'AbortError';
    return cancelled;
  }
  if (!(error instanceof AxiosError))
    return error instanceof Error ? error : new Error(String(error));
  let details: unknown = error.response?.data;
  if (details instanceof Blob) {
    const text = await details.text();
    try {
      details = JSON.parse(text) as unknown;
    } catch {
      details = text;
    }
  }
  const message =
    error.code === 'ERR_BAD_RESPONSE' && error.response?.status === 200
      ? 'The server returned an invalid JSON response'
      : (messageFromErrorBody(details) ??
        (error.code === 'ECONNABORTED'
          ? 'Request timed out'
          : typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'You are offline'
            : error.message));
  const backendCode =
    details && typeof details === 'object' && 'code' in details && typeof details.code === 'string'
      ? details.code
      : undefined;
  return new ApiRequestError(message, {
    status: error.response?.status,
    code: backendCode ?? error.code,
    details,
    cause: error,
  });
};
