import {
  clearAuthTokens,
  getAccessToken,
  refreshAccessTokenOnce,
} from '@/features/auth/api/auth-api';
import { rawApiRequest, readError } from '@/shared/network/http';

export const API_ENDPOINTS = {
  login: '/api/login/',
  refreshToken: '/api/token/refresh/',
  databaseTypes: '/api/database-types/',
  dataTypes: '/api/data-types/',
  connectionTest: '/api/database/connection-test/',
  databaseTables: '/api/database/tables/',
  databaseColumns: '/api/database/columns/',
  connect: '/api/connect/',
  connector: (name: string) => `/api/connect/${encodeURIComponent(name)}/`,
  connectorConfig: (source: string) => `/api/connect/${encodeURIComponent(source)}/config/`,
  consumer: '/api/consumer/',
  kpiAvailableTables: '/api/kpis/available-tables/',
  kpiCreateMart: '/api/kpis/create-mart/',
  kpiCheckMartJoin: '/api/kpis/check-mart-join/',
  kpiMarts: '/api/kpis/marts/',
  kpiMart: (name: string) => `/api/kpis/marts/${encodeURIComponent(name)}/`,
  kpiMartColumns: (name: string) => `/api/kpis/marts/${encodeURIComponent(name)}/columns/`,
  kpiQuery: '/api/kpis/query/',
  kpiCharts: '/api/kpis/charts/',
  kpiCreateChart: '/api/kpis/create-chart/',
  kpiChart: (id: number) => `/api/kpis/charts/${id}/`,
  kpiChartDelete: (id: number) => `/api/kpis/charts/${id}/delete/`,
  kpiAttachChart: (dashboardId: number, chartId: number) =>
    `/api/kpis/${dashboardId}/charts/${chartId}/attach/`,
  kpiDetachChart: (dashboardId: number, chartId: number) =>
    `/api/kpis/${dashboardId}/charts/${chartId}/detach/`,
  kpiCreateDashboard: '/api/kpis/create-dashboard/',
  kpiDashboards: '/api/kpis/dashboards/',
  kpiDashboard: (id: number) => `/api/kpis/dashboards/${id}/`,
} as const;

export const apiRequest = async (endpoint: string, init: RequestInit = {}): Promise<Response> => {
  const headers = new Headers(init.headers);
  const access = getAccessToken();
  if (access) headers.set('Authorization', `Bearer ${access}`);

  const response = await rawApiRequest(endpoint, { ...init, headers });
  if (
    response.status !== 401 ||
    endpoint === API_ENDPOINTS.login ||
    endpoint === API_ENDPOINTS.refreshToken
  ) {
    if (!response.ok) throw new Error(await readError(response));
    return response;
  }

  // Another request may already have refreshed the token while this response was in flight.
  const refreshedAccess =
    access && getAccessToken() !== access ? getAccessToken() : await refreshAccessTokenOnce();
  if (!refreshedAccess) throw new Error(await readError(response));

  const retryHeaders = new Headers(init.headers);
  retryHeaders.set('Authorization', `Bearer ${refreshedAccess}`);
  const retryResponse = await rawApiRequest(endpoint, { ...init, headers: retryHeaders });
  if (retryResponse.status === 401 && getAccessToken() === refreshedAccess) clearAuthTokens();
  if (!retryResponse.ok) throw new Error(await readError(retryResponse));
  return retryResponse;
};

export { getApiErrorMessage } from './error';
