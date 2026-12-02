import {
  API_KPIS_SEMANTIC_MODELS_ID_AVAILABLE_TABLES,
  API_KPIS_SEMANTIC_MODELS_ID_QUERY,
  API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT,
  API_KPIS_SEMANTIC_MODELS,
  API_KPIS_SEMANTIC_MODELS_LIST,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import type { Sheet } from '@/features/dashboards/lib/local-workbook';
import type { KpiResult, KpiTable } from '@/features/kpis/api/kpi-api';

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

export const semanticCatalogTable = (id: number, tables: KpiTable[]): KpiTable => ({
  name: `semantic:${id}`,
  engine: '',
  columns: tables.flatMap((table, index) =>
    table.columns.map((column) => ({
      ...column,
      name: `${index === 0 ? 'source' : `t${index}`}.${column.name}`,
    })),
  ),
});

export const querySemanticModel = async (
  id: number,
  query: Pick<Sheet, 'dimension' | 'measure' | 'aggregation' | 'filters' | 'dimensionGranularity'>,
  signal?: AbortSignal,
): Promise<KpiResult> => {
  const result = await http.post<KpiResult>(
    API_KPIS_SEMANTIC_MODELS_ID_QUERY(id),
    {
      dimension: query.dimension,
      ...(query.dimension ? { dimension_granularity: query.dimensionGranularity } : {}),
      ...(query.measure ? { measure: query.measure } : {}),
      aggregation: query.measure ? query.aggregation : 'count',
      filters: query.filters,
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
