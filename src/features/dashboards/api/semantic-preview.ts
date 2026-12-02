import { API_KPIS_SEMANTIC_MODELS_PREVIEW_FORMAT } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export type PreviewFormat = 'yaml' | 'json';
export const previewSemanticModel = (tables: string[], format: PreviewFormat): Promise<unknown> => {
  if (format === 'yaml')
    return http.post<string>(
      API_KPIS_SEMANTIC_MODELS_PREVIEW_FORMAT('yaml'),
      { tables },
      {
        headers: { Accept: 'application/yaml' },
        responseType: 'text',
      },
    );
  return http.post<unknown>(
    API_KPIS_SEMANTIC_MODELS_PREVIEW_FORMAT('json'),
    { tables },
    {
      headers: { Accept: 'application/json' },
      responseType: 'json',
    },
  );
};
