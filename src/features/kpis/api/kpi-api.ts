import { API_ENDPOINTS, apiRequest } from '@/shared/network/api';

export type KpiAggregation = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'uniqExact';
export type KpiChartType = 'bar' | 'line' | 'pie' | 'table' | 'number';
export type KpiFilterOperator =
  'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'not_in' | 'like' | 'is_null' | 'is_not_null';
export interface KpiTable {
  name: string;
  engine: string;
  columns: { name: string; type: string }[];
}
export interface MartColumn {
  column: string;
  alias: string;
}
export interface MartJoin {
  table: string;
  alias: string;
  type: 'INNER' | 'LEFT' | 'RIGHT';
  left: string;
  right: string;
  columns: MartColumn[];
}
export interface CreateMartRequest {
  name: string;
  table_name: string;
  columns: MartColumn[];
  joins: MartJoin[];
  refresh_interval_seconds: number;
}
export interface MartJoinCheckResponse {
  success: boolean;
  join_count: number;
}
export const checkMartJoin = async (request: {
  table_name: string;
  joins: MartJoin[];
}): Promise<MartJoinCheckResponse> => {
  const result = await postJson<MartJoinCheckResponse>(API_ENDPOINTS.kpiCheckMartJoin, request);
  if (!result.success || !Number.isInteger(result.join_count))
    throw new Error('Join validation failed');
  return result;
};
export interface MartCreatedResponse {
  success: boolean;
  database: string;
  table_name: string;
  refresh_interval_seconds: number;
  message: string;
}
export const createMart = async (request: CreateMartRequest): Promise<MartCreatedResponse> => {
  const result = await postJson<MartCreatedResponse>(API_ENDPOINTS.kpiCreateMart, request);
  if (!result.success || typeof result.table_name !== 'string')
    throw new Error(result.message || 'Mart creation failed');
  return result;
};
export const deleteMart = async (name: string): Promise<void> => {
  const response = await apiRequest(API_ENDPOINTS.kpiMart(name), { method: 'DELETE' });
  if (response.status === 204) return;
  const result = (await response.json().catch(() => null)) as {
    success?: unknown;
    message?: unknown;
  } | null;
  if (result?.success === false)
    throw new Error(typeof result.message === 'string' ? result.message : 'Mart deletion failed');
};
export interface MartListResponse {
  success?: boolean;
  database?: string;
  marts: string[];
  descriptions: Record<string, string>;
}
export interface MartStatusResponse {
  success: boolean;
  table_name: string;
  description: string;
  status: string;
  ready: boolean;
  last_success_time: string | null;
  next_refresh_time: string;
  last_refresh_failed: boolean;
}
export interface MartTableDetails extends KpiTable {
  description: string;
}
export interface MartColumnsResponse {
  success: boolean;
  table: MartTableDetails;
}
export const getMartColumns = async (
  name: string,
  signal?: AbortSignal,
): Promise<MartTableDetails> => {
  const result = await readJson<MartColumnsResponse>(
    await apiRequest(API_ENDPOINTS.kpiMartColumns(name), { signal }),
  );
  if (!result.success || result.table?.name !== name || !Array.isArray(result.table.columns))
    throw new Error('The mart columns response has an unexpected format');
  return result.table;
};
export const listMarts = async (signal?: AbortSignal): Promise<MartListResponse> => {
  const result = await readJson<unknown>(await apiRequest(API_ENDPOINTS.kpiMarts, { signal }));
  if (Array.isArray(result) && result.every((name) => typeof name === 'string'))
    return { marts: result, descriptions: {} };
  if (!result || typeof result !== 'object')
    throw new Error('The marts response has an unexpected format');
  const payload = result as Record<string, unknown>;
  const rawMarts = Array.isArray(payload.marts)
    ? payload.marts
    : Array.isArray(payload.tables)
      ? payload.tables
      : null;
  if (
    !rawMarts ||
    !rawMarts.every(
      (item) =>
        typeof item === 'string' ||
        (!!item &&
          typeof item === 'object' &&
          typeof (item as Record<string, unknown>).name === 'string'),
    )
  )
    throw new Error('The marts response did not include a list of mart names');
  const marts = rawMarts.map((item) =>
    typeof item === 'string' ? item : String((item as Record<string, unknown>).name),
  );
  const rawDescriptions = payload.descriptions;
  const descriptions =
    rawDescriptions && typeof rawDescriptions === 'object' && !Array.isArray(rawDescriptions)
      ? Object.fromEntries(
          Object.entries(rawDescriptions).filter(
            (entry): entry is [string, string] => typeof entry[1] === 'string',
          ),
        )
      : Object.fromEntries(
          rawMarts.flatMap((item) =>
            typeof item === 'object' &&
            item &&
            typeof (item as Record<string, unknown>).name === 'string' &&
            typeof (item as Record<string, unknown>).description === 'string'
              ? [
                  [
                    String((item as Record<string, unknown>).name),
                    String((item as Record<string, unknown>).description),
                  ],
                ]
              : [],
          ),
        );
  return {
    marts,
    descriptions,
    success: payload.success !== false,
    ...(typeof payload.database === 'string' ? { database: payload.database } : {}),
  };
};
export const getMartStatus = async (
  name: string,
  signal?: AbortSignal,
): Promise<MartStatusResponse> => {
  const result = await readJson<MartStatusResponse>(
    await apiRequest(API_ENDPOINTS.kpiMart(name), { signal }),
  );
  if (!result.success || result.table_name !== name || typeof result.ready !== 'boolean')
    throw new Error('The mart status response has an unexpected format');
  return result;
};
export interface KpiFilter {
  column: string;
  operator: KpiFilterOperator;
  value?: string | number | boolean | (string | number | boolean)[];
}
export interface KpiQuery {
  table_name: string;
  dimension: string;
  dimension_granularity?: 'exact' | 'day';
  measure?: string;
  aggregation: KpiAggregation;
  join_table_name?: string;
  join_type?: 'INNER' | 'LEFT';
  join_left_column?: string;
  join_right_column?: string;
  limit?: number;
  filters?: KpiFilter[];
}
export interface KpiChartCreate extends KpiQuery {
  title: string;
  description?: string | null;
  info?: { chart_type?: KpiChartType; x_label?: string; y_label?: string };
}
export interface KpiChart extends KpiChartCreate {
  id: number;
  dashboards?: { id: number; title: string }[];
}
export interface KpiDashboard {
  id: number;
  title: string;
  description: string | null;
  charts: KpiChart[];
}
export interface KpiResult {
  success: boolean;
  x: unknown[];
  y: unknown[];
  message?: string;
}

const readJson = async <T>(response: Response): Promise<T> => response.json() as Promise<T>;
const postJson = async <T>(endpoint: string, body: unknown, signal?: AbortSignal): Promise<T> =>
  readJson<T>(
    await apiRequest(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    }),
  );
const assertKpiResult = (result: KpiResult): KpiResult => {
  if (!result.success) throw new Error(result.message || 'KPI query failed');
  if (!Array.isArray(result.x) || !Array.isArray(result.y))
    throw new Error('The KPI response has an unexpected format');
  return result;
};

export const getKpiAvailableTables = async (signal?: AbortSignal): Promise<KpiTable[]> => {
  const payload = await readJson<{ success: boolean; tables: KpiTable[]; message?: string }>(
    await apiRequest(API_ENDPOINTS.kpiAvailableTables, { signal }),
  );
  if (!payload.success) throw new Error(payload.message || 'Unable to load KPI tables');
  if (
    !Array.isArray(payload.tables) ||
    payload.tables.some(
      (table) =>
        !table ||
        typeof table.name !== 'string' ||
        typeof table.engine !== 'string' ||
        !Array.isArray(table.columns) ||
        table.columns.some(
          (column) => !column || typeof column.name !== 'string' || typeof column.type !== 'string',
        ),
    )
  )
    throw new Error('The KPI tables response has an unexpected format');
  return payload.tables;
};
export const queryKpi = async (query: KpiQuery, signal?: AbortSignal): Promise<KpiResult> =>
  assertKpiResult(await postJson<KpiResult>(API_ENDPOINTS.kpiQuery, query, signal));
export const getKpiChart = async (
  id: number,
  signal?: AbortSignal,
): Promise<{ chart: KpiChart; query: KpiResult }> => {
  const payload = await readJson<{ chart: KpiChart; query: KpiResult }>(
    await apiRequest(API_ENDPOINTS.kpiChart(id), { signal }),
  );
  return { chart: payload.chart, query: assertKpiResult(payload.query) };
};
export const querySavedKpiChart = async (
  id: number,
  _limit?: number,
  signal?: AbortSignal,
): Promise<KpiResult> => (await getKpiChart(id, signal)).query;
export const createKpiChart = (chart: KpiChartCreate): Promise<KpiChart> =>
  postJson(API_ENDPOINTS.kpiCreateChart, chart);
export const listKpiCharts = async (
  signal?: AbortSignal,
): Promise<{ id: number; title: string; description: string | null; dashboards: number[] }[]> =>
  readJson(await apiRequest(API_ENDPOINTS.kpiCharts, { signal }));
export const createKpiDashboard = (dashboard: {
  title: string;
  description: string;
}): Promise<KpiDashboard> => postJson(API_ENDPOINTS.kpiCreateDashboard, dashboard);
export const attachKpiChart = async (dashboardId: number, chartId: number): Promise<void> => {
  await apiRequest(API_ENDPOINTS.kpiAttachChart(dashboardId, chartId), { method: 'POST' });
};
export const detachKpiChart = async (dashboardId: number, chartId: number): Promise<void> => {
  await apiRequest(API_ENDPOINTS.kpiDetachChart(dashboardId, chartId), { method: 'DELETE' });
};
export const deleteKpiChart = async (id: number): Promise<void> => {
  await apiRequest(API_ENDPOINTS.kpiChartDelete(id), { method: 'DELETE' });
};
export const listKpiDashboards = async (
  signal?: AbortSignal,
): Promise<{ id: number; title: string; description: string | null; charts: number[] }[]> =>
  readJson(await apiRequest(API_ENDPOINTS.kpiDashboards, { signal }));
export const getKpiDashboard = async (id: number, signal?: AbortSignal): Promise<KpiDashboard> => {
  const dashboard = await readJson<{
    id: number;
    title: string;
    description: string | null;
    charts: { id: number; title: string; description: string | null }[];
  }>(await apiRequest(API_ENDPOINTS.kpiDashboard(id), { signal }));
  const charts = await Promise.all(
    dashboard.charts.map(async (summary) => (await getKpiChart(summary.id, signal)).chart),
  );
  return { ...dashboard, charts };
};

/** Dashboard tabs are backed by the dashboard resource; widgets are attached charts. */
export type KpiSheetWidget = KpiChart;
export interface KpiSheet {
  id: number;
  title: string;
  description: string | null;
  widgets?: KpiSheetWidget[];
}
export const listKpiSheets = async (signal?: AbortSignal): Promise<KpiSheet[]> => {
  const dashboards = await listKpiDashboards(signal);
  return Promise.all(
    dashboards.map(async (dashboard) => {
      const widgets = await Promise.all(
        dashboard.charts.map(async (id) => (await getKpiChart(id, signal)).chart),
      );
      return {
        id: dashboard.id,
        title: dashboard.title,
        description: dashboard.description,
        widgets,
      };
    }),
  );
};
export const createKpiSheet = (sheet: {
  title: string;
  description?: string | null;
}): Promise<KpiSheet> =>
  createKpiDashboard({ title: sheet.title, description: sheet.description ?? '' });
export const createKpiSheetWidget = async (
  dashboardId: number,
  chart: KpiChartCreate,
): Promise<KpiSheetWidget> => {
  const created = await createKpiChart(chart);
  await attachKpiChart(dashboardId, created.id);
  return created;
};
export const querySavedSheetWidget = (id: number, signal?: AbortSignal): Promise<KpiResult> =>
  querySavedKpiChart(id, undefined, signal);
export const deleteKpiSheetWidget = detachKpiChart;
