import { useQuery } from '@tanstack/react-query';

import {
  normalizeKpiDimensions,
  toKpiQueryPayload,
  type KpiChart,
  type KpiChartCreate,
  type KpiQuery,
  type KpiResult,
  type KpiTable,
} from '@/features/kpis/api/kpi-api';
import { KEY_SEMANTIC_MODELS } from '@/features/kpis/api/query-keys';
import {
  API_KPIS_SEMANTIC_MODELS_ID_AVAILABLE_TABLES,
  API_KPIS_SEMANTIC_MODELS_ID_QUERY,
  API_KPIS_SEMANTIC_MODELS_ID_CREATE_CHART,
  API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT,
  API_KPIS_SEMANTIC_MODELS,
  API_KPIS_SEMANTIC_MODELS_LIST,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export type SavedSemanticModel = { id: number; title: string; description?: string };

export const createSemanticModel = (payload: {
  title: string;
  description?: string;
  definition: Record<string, unknown>;
}): Promise<SavedSemanticModel> => http.post<SavedSemanticModel>(API_KPIS_SEMANTIC_MODELS, payload);

export const listSemanticModels = (signal?: AbortSignal): Promise<SavedSemanticModel[]> =>
  http.get<SavedSemanticModel[]>(API_KPIS_SEMANTIC_MODELS_LIST, { signal });

export function useGetSemanticModels(enabled: boolean) {
  return useQuery({
    queryKey: KEY_SEMANTIC_MODELS,
    queryFn: ({ signal }) => listSemanticModels(signal),
    enabled,
  });
}

export const getSemanticModelTables = async (
  id: number,
  signal?: AbortSignal,
): Promise<KpiTable[]> => {
  const result = await http.get<{ success: boolean; tables: KpiTable[]; message?: string }>(
    API_KPIS_SEMANTIC_MODELS_ID_AVAILABLE_TABLES(id),
    { signal },
  );
  if (!result.success || !Array.isArray(result.tables))
    throw new Error(result.message || 'Could not load semantic model tables');
  return result.tables;
};

export const semanticFieldName = (columnName: string, index: number): string => {
  const parts = columnName.split('.');
  if (parts.length >= 3 && /^(source|t\d+)$/.test(parts[0] ?? '')) return parts.slice(1).join('.');
  return parts.length > 1 ? columnName : `${index === 0 ? 'source' : `t${index}`}.${columnName}`;
};

export const semanticCatalogTable = (id: number, tables: KpiTable[]): KpiTable => ({
  name: `semantic:${id}`,
  engine: '',
  columns: tables.flatMap((table, index) =>
    table.columns.map((column) => ({
      ...column,
      name: semanticFieldName(column.name, index),
    })),
  ),
});

export const querySemanticModel = async (
  id: number,
  query: Omit<KpiQuery, 'table_name'>,
  signal?: AbortSignal,
): Promise<KpiResult> => {
  const { dimensions } = toKpiQueryPayload(query);
  const result = await http.post<KpiResult>(
    API_KPIS_SEMANTIC_MODELS_ID_QUERY(id),
    {
      ...(dimensions
        ? {
            dimensions: normalizeKpiDimensions(dimensions).map((dimension) => ({
              ...dimension,
              column: semanticFieldName(dimension.column, 0),
            })),
          }
        : {}),
      ...(query.measure ? { measure: semanticFieldName(query.measure, 0) } : {}),
      ...(query.measure && query.aggregation === 'sum' && query.operator && query.other_field
        ? { operator: query.operator, other_field: semanticFieldName(query.other_field, 0) }
        : {}),
      aggregation: query.measure ? query.aggregation : 'count',
      filters: (query.filters ?? []).map((filter) => ({
        ...filter,
        column: semanticFieldName(filter.column, 0),
      })),
      limit: query.limit ?? 100,
      ...(query.order_direction ? { order_direction: query.order_direction } : {}),
    },
    { signal },
  );
  if (!result.success || !Array.isArray(result.x) || !Array.isArray(result.y))
    throw new Error(result.message || 'Semantic model query failed');
  return result;
};

export const getSavedSemanticModelPreview = (
  id: number,
  format: 'yaml' | 'json',
  signal?: AbortSignal,
): Promise<unknown> =>
  format === 'yaml'
    ? http.get<string>(API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT(id, 'yaml'), {
        signal,
        headers: { Accept: 'application/yaml' },
        responseType: 'text',
      })
    : http.get<unknown>(API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT(id, 'json'), {
        signal,
        headers: { Accept: 'application/json' },
        responseType: 'json',
      });

export const createSemanticChart = (id: number, chart: KpiChartCreate): Promise<KpiChart> => {
  const { table_name: _tableName, ...query } = chart;
  return http.post<KpiChart>(API_KPIS_SEMANTIC_MODELS_ID_CREATE_CHART(id), query);
};
