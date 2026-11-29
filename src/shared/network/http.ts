import axios from 'axios';

import { API_CONFIG } from './config';

/** The single transport used by JSON, authentication, and file requests. */
export const axiosClient = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: API_CONFIG.headers,
  validateStatus: () => true,
});

axiosClient.interceptors.request.use((config) => {
  const locale =
    typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'fa';
  config.headers.set('Accept-Language', locale);
  config.headers.set('Content-Language', locale);
  return config;
});

const MAX_ERROR_DEPTH = 100;

export const messageFromErrorBody = (body: unknown, depth = 0): string | null => {
  if (depth > MAX_ERROR_DEPTH) return null;
  if (typeof body === 'string') return body.trim() || null;
  if (Array.isArray(body)) {
    const messages = body
      .map((item) => messageFromErrorBody(item, depth + 1))
      .filter((message): message is string => Boolean(message));
    return messages.length ? messages.join(' · ') : null;
  }
  if (!body || typeof body !== 'object') return null;

  const record = body as Record<string, unknown>;
  for (const key of ['detail', 'message', 'error', 'errors', 'msg', 'non_field_errors']) {
    if (key in record) {
      const message = messageFromErrorBody(record[key], depth + 1);
      if (message) return message;
    }
  }
  const fields = Object.entries(record).flatMap(([field, value]) => {
    const message = messageFromErrorBody(value, depth + 1);
    return message ? [`${field}: ${message}`] : [];
  });
  return fields.length ? fields.join(' · ') : null;
};

export const readError = async (response: Response): Promise<string> => {
  try {
    const message = messageFromErrorBody(await response.clone().json());
    if (message) return message;
  } catch {
    // Continue with plain text responses when the server does not return JSON.
  }
  const text = (
    await response
      .clone()
      .text()
      .catch(() => '')
  ).trim();
  if (text && !/^<!doctype html|^<html\b/i.test(text)) return text.slice(0, 500);
  return `Request failed (${response.status})`;
};
