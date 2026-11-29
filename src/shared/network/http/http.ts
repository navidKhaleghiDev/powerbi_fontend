import axios from 'axios';

import { API_CONFIG } from '../config';
import { installResponseInterceptor } from './response-interceptor';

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

installResponseInterceptor(axiosClient);

export { messageFromErrorBody, readError } from '../utils/error-body';
