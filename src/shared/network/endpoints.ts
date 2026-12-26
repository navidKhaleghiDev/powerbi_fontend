//Auth
export const API_LOGIN = '/login/';
export const API_TOKEN_REFRESH = '/token/refresh/';

//Database & CDC
export const API_DATABASE_TYPES = '/database-types/';
export const API_DATA_TYPES = '/data-types/';
export const API_DATABASE_CONNECTION_TEST = '/database/connection-test/';
export const API_DATABASES_TABLES = '/database/tables/';
export const API_DATABASE_COLUMNS = '/database/columns/';
export const API_KPIS_AVAILABLE_TABLES = '/kpis/available-tables/';
export const API_CONNECT = '/connect/';
export const API_CONSUMER = '/consumer/';
export const API_CONSUMER_RELATION_BETWEEN_TABLES = `${API_CONSUMER}relation_between_tables/`;
export const API_CONNECT_NAME = (name: string): string =>
  `${API_CONNECT}${encodeURIComponent(name)}/`;
export const API_CONNECT_NAME_CONFIG = (source: string): string =>
  `${API_CONNECT_NAME(source)}config/`;

//Marts
export const API_KPIS_CREATE_MART = '/kpis/create-mart/';
export const API_KPIS_CHECK_MART_JOIN = '/kpis/check-mart-join/';
export const API_KPIS_SEMANTIC_MODELS_PREVIEW = '/kpis/semantic-models/preview/';
export const API_KPIS_SEMANTIC_MODELS = '/kpis/semantic-models/';
export const API_KPIS_SEMANTIC_MODELS_LIST = `${API_KPIS_SEMANTIC_MODELS}list/`;
export const API_KPIS_SEMANTIC_MODELS_ID_AVAILABLE_TABLES = (id: number): string =>
  `${API_KPIS_SEMANTIC_MODELS}${encodeURIComponent(id)}/available-tables/`;
export const API_KPIS_SEMANTIC_MODELS_ID_CREATE_CHART = (id: number): string =>
  `${API_KPIS_SEMANTIC_MODELS}${encodeURIComponent(id)}/create-chart/`;
export const API_KPIS_SEMANTIC_MODELS_ID_QUERY = (id: number): string =>
  `${API_KPIS_SEMANTIC_MODELS}${encodeURIComponent(id)}/query/`;
export const API_KPIS_SEMANTIC_MODELS_ID_VALUES = (id: number): string =>
  `${API_KPIS_SEMANTIC_MODELS}${encodeURIComponent(id)}/values/`;
export const API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT = (
  id: number,
  format: 'yaml' | 'json',
): string => `${API_KPIS_SEMANTIC_MODELS}${encodeURIComponent(id)}/preview/?format=${format}`;
export const API_KPIS_SEMANTIC_MODELS_PREVIEW_FORMAT = (format: 'yaml' | 'json'): string =>
  `${API_KPIS_SEMANTIC_MODELS_PREVIEW}?format=${format}`;
export const API_KPIS_MARTS = '/kpis/marts/';
export const API_KPIS_MARTS_NAME = (name: string): string =>
  `${API_KPIS_MARTS}${encodeURIComponent(name)}/`;
export const API_KPIS_MARTS_NAME_COLUMNS = (name: string): string =>
  `${API_KPIS_MARTS_NAME(name)}columns/`;
export const API_KPIS_MARTS_NAME_VALUES = (name: string): string =>
  `${API_KPIS_MARTS_NAME(name)}values/`;

//Database Query
export const API_KPIS_QUERY = '/kpis/query/';

//Charts
export const API_KPIS_CHARTS = '/kpis/charts/';
export const API_KPIS_CREATE_CHART = '/kpis/create-chart/';
export const API_KPIS_CHARTS_ID = (id: number): string => `${API_KPIS_CHARTS}${id}/`;
export const API_KPIS_CHARTS_ID_UPDATE = (id: number): string => `${API_KPIS_CHARTS_ID(id)}update/`;
export const API_KPIS_CHARTS_ID_DELETE = (id: number): string => `${API_KPIS_CHARTS_ID(id)}delete/`;
export const API_KPIS_CHARTS_ID_FILTERS_ID_VALUES = (chartId: number, filterId: number): string =>
  `${API_KPIS_CHARTS_ID(chartId)}filters/${filterId}/values/`;
export const API_KPIS_CHARTS_CREATE_CHART_FILTER = `${API_KPIS_CHARTS}create-chart-filter/`;

//Dashboard
export const API_KPIS_CREATE_DASHBOARD = '/kpis/create-dashboard/';
export const API_KPIS_DASHBOARDS = '/kpis/dashboards/';
export const API_KPIS_DASHBOARDS_ID = (id: number): string => `${API_KPIS_DASHBOARDS}${id}/`;
export const API_KPIS_ID_DELETE_DASHBOARD = (id: number): string => `/kpis/${id}/delete-dashboard/`;
export const API_KPIS_DASHBOARD_CHART_ATTACH = (dashboardId: number, chartId: number): string =>
  `/kpis/${dashboardId}/charts/${chartId}/attach/`;
export const API_KPIS_DASHBOARD_CHART_DETACH = (dashboardId: number, chartId: number): string =>
  `/kpis/${dashboardId}/charts/${chartId}/detach/`;

// Custom measures
export const API_KPIS_CUSTOM_MEASURES = '/kpis/custom-measures/';
export const API_KPIS_CUSTOM_MEASURES_ID = (id: number): string =>
  `${API_KPIS_CUSTOM_MEASURES}${id}/`;

//Analytic
export const API_ANALYTICS = '/analytics/';

//Users
export const API_USERS = '/users/';
export const API_USERS_PROFILE = `${API_USERS}profile/`;
export const API_USERS_ID = (id: number): string => `${API_USERS}${id}/`;

//Indicators
export const API_CREATE_KPI = '/kpis/indicators/create-indictor/';
export const API_KPIS_INDICATORS = '/kpis/indicators/';
export const API_KPIS_INDICATORS_ID = (id: number): string => `${API_KPIS_INDICATORS}${id}/`;
export const API_KPIS_INDICATORS_ID_UPDATE = (id: number): string =>
  `${API_KPIS_INDICATORS}${id}/update/`;
export const API_KPIS_INDICATORS_LIST_DATE = `${API_KPIS_INDICATORS}list-date/`;
export const API_KPIS_INDICATORS_QUERY = `${API_KPIS_INDICATORS}query/`;
export const API_KPIS_INDICATORS_ATTACH = (dashboardId: number, indicatorId: number): string =>
  `/kpis/${dashboardId}/indicators/${indicatorId}/attach/`;
export const API_KPIS_INDICATORS_DETACH = (dashboardId: number, indicatorId: number): string =>
  `/kpis/${dashboardId}/indicators/${indicatorId}/detach/`;
