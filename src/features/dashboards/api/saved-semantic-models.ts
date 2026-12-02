import {
  API_KPIS_SEMANTIC_MODELS_ID_PREVIEW_FORMAT,
  API_KPIS_SEMANTIC_MODELS_LIST,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export type SavedSemanticModel = { id: number; title: string; description?: string };

export const listSemanticModels = (signal?: AbortSignal): Promise<SavedSemanticModel[]> =>
  http.get<SavedSemanticModel[]>(API_KPIS_SEMANTIC_MODELS_LIST, { signal });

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
