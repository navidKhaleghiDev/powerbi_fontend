import {
  API_KPIS_SEMANTIC_MODELS_ID_AVAILABLE_TABLES,
  API_KPIS_SEMANTIC_MODELS_ID_QUERY,
  API_KPIS_SEMANTIC_MODELS_ID_CREATE_CHART,
  API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT,
  API_KPIS_SEMANTIC_MODELS,
  API_KPIS_SEMANTIC_MODELS_LIST,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import type { Sheet } from '@/features/dashboards/lib/local-workbook';
import type { KpiChart, KpiChartCreate, KpiResult, KpiTable } from '@/features/kpis/api/kpi-api';

export type SavedSemanticModel = { id: number; title: string; description?: string };

export const createSemanticModel = (payload: {
  title: string;
  description?: string;
  definition: Record<string, unknown>;
}): Promise<SavedSemanticModel> => http.post<SavedSemanticModel>(API_KPIS_SEMANTIC_MODELS, payload);

export const listSemanticModels = (signal?: AbortSignal): Promise<SavedSemanticModel[]> =>
  http.get<SavedSemanticModel[]>(API_KPIS_SEMANTIC_MODELS_LIST, { signal });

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
  query: Pick<
    Sheet,
    'dimension' | 'measure' | 'aggregation' | 'filters' | 'otherField' | 'measureOperator'
  > & {
    dimensionGranularity?: Sheet['dimensionGranularity'];
  },
  signal?: AbortSignal,
): Promise<KpiResult> => {
  const result = await http.post<KpiResult>(
    API_KPIS_SEMANTIC_MODELS_ID_QUERY(id),
    {
      dimension: query.dimension ? semanticFieldName(query.dimension, 0) : '',
      ...(query.dimension && query.dimensionGranularity
        ? { dimension_granularity: query.dimensionGranularity }
        : {}),
      ...(query.measure ? { measure: semanticFieldName(query.measure, 0) } : {}),
      ...(query.measure && query.aggregation === 'sum' && query.measureOperator && query.otherField
        ? { operator: query.measureOperator, other_field: semanticFieldName(query.otherField, 0) }
        : {}),
      aggregation: query.measure ? query.aggregation : 'count',
      filters: query.filters.map((filter) => ({
        ...filter,
        column: semanticFieldName(filter.column, 0),
      })),
      limit: 100,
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
