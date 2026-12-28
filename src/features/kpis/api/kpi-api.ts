import { useMutation, useQuery } from '@tanstack/react-query';

import {
  getNextChartLayoutPosition,
  toDashboardAttachmentLayout,
  type DashboardLayoutPosition,
} from '@/features/dashboards/lib/dashboard-layout';
import {
  API_KPIS_AVAILABLE_TABLES,
  API_KPIS_CHARTS,
  API_KPIS_CHARTS_ID,
  API_KPIS_CHARTS_ID_DELETE,
  API_KPIS_CHARTS_ID_FILTERS_ID_VALUES,
  API_KPIS_CHARTS_ID_UPDATE,
  API_KPIS_CHARTS_CREATE_CHART_FILTER,
  API_KPIS_CHECK_MART_JOIN,
  API_KPIS_CREATE_CHART,
  API_KPIS_CREATE_DASHBOARD,
  API_KPIS_CREATE_MART,
  API_KPIS_DASHBOARDS,
  API_KPIS_DASHBOARDS_ID,
  API_KPIS_ID_DELETE_DASHBOARD,
  API_KPIS_DASHBOARD_CHART_ATTACH,
  API_KPIS_DASHBOARD_CHART_DETACH,
  API_KPIS_MARTS,
  API_KPIS_MARTS_NAME,
  API_KPIS_MARTS_NAME_COLUMNS,
  API_KPIS_QUERY,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import { KEY_WORKBOOK_MART_COLUMNS, KEY_WORKBOOK_MARTS } from './query-keys';

import type { ChartSummary } from '@/features/charts/api/type';
import type { DashboardSummary } from '@/features/dashboards/api/type';
import type { DimensionGranularity } from '@/features/dashboards/lib/local-workbook';

export function useGetMarts(enabled = true) {
  return useQuery({
    queryKey: KEY_WORKBOOK_MARTS,
    queryFn: ({ signal }) => listMarts(signal),
    enabled,
  });
}

export function useGetMartColumns(name: string, enabled: boolean) {
  return useQuery({
    queryKey: [...KEY_WORKBOOK_MART_COLUMNS, name],
    queryFn: ({ signal }) => getMartColumns(name, signal),
    enabled: enabled && Boolean(name),
  });
}

export type KpiAggregation = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'uniqExact';
export type KpiChartType = 'bar' | 'line' | 'pie' | 'table' | 'number';
export type KpiFilterOperator =
  'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'not_in' | 'like' | 'is_null' | 'is_not_null';
export interface KpiTable {
  name: string;
  display_name?: string | null;
  engine: string;
  columns: { name: string; type: string; display_name?: string | null }[];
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
  const result = await postJson<MartJoinCheckResponse>(API_KPIS_CHECK_MART_JOIN, request);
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
  const result = await postJson<MartCreatedResponse>(API_KPIS_CREATE_MART, request);
  if (!result.success || typeof result.table_name !== 'string')
    throw new Error(result.message || 'Mart creation failed');
  return result;
};
export const deleteMart = async (name: string): Promise<void> => {
  const result = await http.delete<{
    success?: unknown;
    message?: unknown;
  } | void>(API_KPIS_MARTS_NAME(name));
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
  const result = await http.get<MartColumnsResponse>(API_KPIS_MARTS_NAME_COLUMNS(name), { signal });
  if (!result.success || result.table?.name !== name || !Array.isArray(result.table.columns))
    throw new Error('The mart columns response has an unexpected format');
  return result.table;
};
export const listMarts = async (signal?: AbortSignal): Promise<MartListResponse> => {
  const result = await http.get<unknown>(API_KPIS_MARTS, { signal });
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
  const result = await http.get<MartStatusResponse>(API_KPIS_MARTS_NAME(name), { signal });
  if (!result.success || result.table_name !== name || typeof result.ready !== 'boolean')
    throw new Error('The mart status response has an unexpected format');
  return result;
};
export interface KpiFilter {
  column: string;
  operator: KpiFilterOperator;
  value?: string | number | boolean | (string | number | boolean)[];
}
export interface KpiDimension {
  column: string;
  granularity?: DimensionGranularity;
}
export interface KpiQuery {
  table_name: string;
  dimensions: KpiDimension[];
  measure?: string;
  other_field?: string;
  operator?: '+' | '-' | '*' | '/';
  aggregation: KpiAggregation;
  join_table_name?: string;
  join_type?: 'INNER' | 'LEFT';
  join_left_column?: string;
  join_right_column?: string;
  limit?: number;
  order_direction?: KpiOrderDirection;
  filters?: KpiFilter[];
}
export type KpiOrderDirection = 'asc' | 'desc';
export interface KpiChartCreate extends KpiQuery {
  title: string;
  description?: string | null;
  info?: Record<string, unknown> & {
    chart_type?: KpiChartType;
    type?: KpiChartType;
    x_label?: string;
    y_label?: string;
  };
}
export type KpiChartUpdate = Omit<KpiChartCreate, 'table_name' | 'operator'> & {
  operator?: KpiQuery['operator'] | '';
};
export type KpiChart = Omit<KpiChartCreate, 'dimensions'> & {
  id: number;
  layout?: unknown;
  dimensions?: KpiDimension[];
  dimension?: string;
  dimension_granularity?: DimensionGranularity;
  semantic_model?: number | null;
  dashboards?: { id: number; title: string }[];
  chart_filters?: KpiChartFilter[];
};
export interface KpiChartFilter {
  id: number;
  title: string;
  column: string;
  filter_type: 'date' | 'text' | 'number' | 'boolean';
}
export type KpiChartFilterSelection =
  | { filter_id: number; value: (string | number | boolean | null)[] }
  | { filter_id: number; from_date: string; to_date: string };
export interface KpiChartFilterValues {
  count: number;
  next: string | null;
  previous: string | null;
  results: (string | number | boolean | null)[];
}
export interface KpiDashboard {
  layout?: unknown;
  id: number;
  title: string;
  description: string | null;
  charts: KpiChart[];
  indicators?: { id: number; layout?: unknown }[];
}
type KpiDashboardChart = Partial<KpiChart> &
  Pick<KpiChart, 'id' | 'title'> & { chart_filter?: KpiChartFilter[] };

const hasChartQuery = (chart: KpiDashboardChart): chart is KpiDashboardChart & KpiChart =>
  typeof chart.table_name === 'string' &&
  (Array.isArray(chart.dimensions) || typeof chart.dimension === 'string') &&
  typeof chart.aggregation === 'string';

export interface KpiResult {
  success: boolean;
  x: unknown[];
  y: unknown[];
  query?: string;
  message?: string;
}

const postJson = <T>(endpoint: string, body: unknown, signal?: AbortSignal): Promise<T> =>
  http.post<T>(endpoint, body, { signal });
export const normalizeKpiDimensions = (dimensions: KpiDimension[]): KpiDimension[] => {
  const seenColumns = new Set<string>();
  return dimensions.flatMap(({ column, granularity }) => {
    if (!column || seenColumns.has(column)) return [];
    seenColumns.add(column);
    return [{ column, granularity: granularity ?? 'exact' }];
  });
};
export const toKpiQueryPayload = <T extends { dimensions: KpiDimension[] }>(query: T) => {
  const {
    dimensions,
    dimension: _legacyDimension,
    dimension_granularity: _legacyGranularity,
    ...fields
  } = query as T & { dimension?: unknown; dimension_granularity?: unknown };
  const normalizedDimensions = normalizeKpiDimensions(dimensions);
  return {
    ...fields,
    ...(normalizedDimensions.length ? { dimensions: normalizedDimensions } : {}),
  };
};
const assertKpiResult = (result: KpiResult): KpiResult => {
  if (!result.success) throw new Error(result.message || 'KPI query failed');
  if (!Array.isArray(result.x) || !Array.isArray(result.y))
    throw new Error('The KPI response has an unexpected format');
  if (result.query !== undefined && typeof result.query !== 'string')
    throw new Error('The KPI query response has an unexpected format');
  return result;
};

export const getKpiAvailableTables = async (signal?: AbortSignal): Promise<KpiTable[]> => {
  const payload = await http.get<{ success: boolean; tables: KpiTable[]; message?: string }>(
    API_KPIS_AVAILABLE_TABLES,
    { signal },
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
  assertKpiResult(await postJson<KpiResult>(API_KPIS_QUERY, toKpiQueryPayload(query), signal));
export const getKpiChart = async (
  id: number,
  signal?: AbortSignal,
  selections: KpiChartFilterSelection[] = [],
  orderDirection?: KpiOrderDirection,
): Promise<{ chart: KpiChart; query: KpiResult }> => {
  const payload = await http.get<{ chart: KpiChart; query: KpiResult }>(API_KPIS_CHARTS_ID(id), {
    signal,
    params: {
      ...(selections.length ? { filters: JSON.stringify(selections) } : {}),
      ...(orderDirection ? { order_direction: orderDirection } : {}),
    },
  });
  return { chart: payload.chart, query: assertKpiResult(payload.query) };
};
export const getKpiChartFilterValues = (
  chartId: number,
  filterId: number,
  offset = 0,
  signal?: AbortSignal,
): Promise<KpiChartFilterValues> =>
  http.get<KpiChartFilterValues>(API_KPIS_CHARTS_ID_FILTERS_ID_VALUES(chartId, filterId), {
    params: { limit: 100, offset },
    signal,
  });
export const createKpiChartFilter = (input: {
  charts: number[];
  title: string;
  column: string;
}): Promise<KpiChartFilter> =>
  http.post<KpiChartFilter>(API_KPIS_CHARTS_CREATE_CHART_FILTER, input);
export function usePostKpiChartFilter() {
  return useMutation({ mutationFn: createKpiChartFilter });
}
export const querySavedKpiChart = async (
  id: number,
  _limit?: number,
  signal?: AbortSignal,
): Promise<KpiResult> => (await getKpiChart(id, signal)).query;
export const createKpiChart = (chart: KpiChartCreate): Promise<KpiChart> =>
  postJson(API_KPIS_CREATE_CHART, toKpiQueryPayload(chart));
export const updateKpiChart = (id: number, chart: KpiChartUpdate): Promise<KpiChart> =>
  http.put<KpiChart>(API_KPIS_CHARTS_ID_UPDATE(id), chart);
function isChartSummary(value: unknown): value is ChartSummary {
  return (
    value !== null &&
    typeof value === 'object' &&
    'id' in value &&
    typeof value.id === 'number' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'description' in value &&
    (value.description === null || typeof value.description === 'string') &&
    'dashboards' in value &&
    Array.isArray(value.dashboards) &&
    value.dashboards.every((id: unknown) => typeof id === 'number')
  );
}

export function normalizeKpiChartCatalog(response: unknown): ChartSummary[] {
  const charts: unknown = Array.isArray(response)
    ? response
    : response && typeof response === 'object' && 'results' in response
      ? response.results
      : undefined;

  if (!Array.isArray(charts) || !charts.every(isChartSummary))
    throw new Error('The charts response has an unexpected format');

  return charts;
}

interface KpiCatalogPage<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

async function listKpiCatalog<T>(
  endpoint: string,
  normalize: (response: unknown) => T[],
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  const visited = new Set<string>(['']);
  let params: Record<string, string> | undefined;

  while (true) {
    const response = await http.get<KpiCatalogPage<T> | T[]>(endpoint, { signal, params });
    const page = normalize(response);
    items.push(...page);
    if (Array.isArray(response) || !response.next) return items;
    if (typeof response.next !== 'string' || !page.length)
      throw new Error('Invalid catalog pagination');

    // Keep requests on the registered endpoint and shared API base URL.
    const search = new URL(response.next, 'https://pagination.invalid').searchParams;
    search.sort();
    const key = search.toString();
    if (visited.has(key)) throw new Error('Invalid catalog pagination');
    visited.add(key);
    params = Object.fromEntries(search);
  }
}

export function listKpiCharts(signal?: AbortSignal): Promise<ChartSummary[]> {
  return listKpiCatalog(API_KPIS_CHARTS, normalizeKpiChartCatalog, signal);
}
export const createKpiDashboard = (dashboard: {
  title: string;
  description: string;
}): Promise<KpiDashboard> => postJson(API_KPIS_CREATE_DASHBOARD, dashboard);
export const attachKpiChart = async (
  dashboardId: number,
  chartId: number,
  layout?: DashboardLayoutPosition,
): Promise<void> => {
  let position = layout;
  if (!position) {
    const dashboard = await getKpiDashboard(dashboardId);
    position = getNextChartLayoutPosition(dashboard.layout, dashboard.charts, chartId);
  }
  await http.post<KpiChart>(API_KPIS_DASHBOARD_CHART_ATTACH(dashboardId, chartId), {
    layout: toDashboardAttachmentLayout(position),
  });
};
export const detachKpiChart = async (dashboardId: number, chartId: number): Promise<void> => {
  await http.delete<void>(API_KPIS_DASHBOARD_CHART_DETACH(dashboardId, chartId));
};
export const deleteKpiChart = async (id: number): Promise<void> => {
  await http.delete<void>(API_KPIS_CHARTS_ID_DELETE(id));
};
export const deleteKpiDashboard = (id: number): Promise<void> =>
  http.delete<void>(API_KPIS_ID_DELETE_DASHBOARD(id));
function isDashboardSummary(value: unknown): value is DashboardSummary {
  return (
    value !== null &&
    typeof value === 'object' &&
    'id' in value &&
    typeof value.id === 'number' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'description' in value &&
    (value.description === null || typeof value.description === 'string') &&
    'charts' in value &&
    Array.isArray(value.charts) &&
    value.charts.every((id: unknown) => typeof id === 'number')
  );
}

export function normalizeKpiDashboardCatalog(response: unknown): DashboardSummary[] {
  const dashboards: unknown = Array.isArray(response)
    ? response
    : response && typeof response === 'object' && 'results' in response
      ? response.results
      : undefined;

  if (!Array.isArray(dashboards) || !dashboards.every(isDashboardSummary))
    throw new Error('The dashboards response has an unexpected format');

  return dashboards;
}

export function listKpiDashboards(signal?: AbortSignal): Promise<DashboardSummary[]> {
  return listKpiCatalog(API_KPIS_DASHBOARDS, normalizeKpiDashboardCatalog, signal);
}
export const getKpiDashboard = async (id: number, signal?: AbortSignal): Promise<KpiDashboard> => {
  const dashboard = await http.get<Omit<KpiDashboard, 'charts'> & { charts: KpiDashboardChart[] }>(
    API_KPIS_DASHBOARDS_ID(id),
    { signal },
  );
  const charts = await Promise.all(
    dashboard.charts.map(async (summary) => {
      const filters = summary.chart_filters ?? summary.chart_filter;
      if (filters && hasChartQuery(summary)) return { ...summary, chart_filters: filters };

      const { chart } = await getKpiChart(summary.id, signal);
      return {
        ...chart,
        ...(summary.layout !== undefined ? { layout: summary.layout } : {}),
        ...(filters ? { chart_filters: filters } : {}),
      };
    }),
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
