import {
  API_KPIS_MARTS_NAME_VALUES,
  API_KPIS_SEMANTIC_MODELS_ID_VALUES,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export interface FilterValuesPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: (string | number | boolean | null)[];
}

export const getFilterValues = (
  table: string,
  column: string,
  offset: number,
  signal?: AbortSignal,
) => {
  const semantic = /^semantic:(\d+)$/.exec(table);
  const endpoint = semantic
    ? API_KPIS_SEMANTIC_MODELS_ID_VALUES(Number(semantic[1]))
    : API_KPIS_MARTS_NAME_VALUES(table);
  return http.get<FilterValuesPage>(endpoint, { params: { column, limit: 100, offset }, signal });
};
