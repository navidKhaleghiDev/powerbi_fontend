import { useMutation, useQuery } from '@tanstack/react-query';

import { invalidateQueries } from '@/app/query-client';
import { API_KPIS_CUSTOM_MEASURES, API_KPIS_CUSTOM_MEASURES_ID } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export const KEY_CUSTOM_MEASURES = ['custom-measures'] as const;
export const KEY_CUSTOM_MEASURE = ['custom-measure'] as const;

export type CustomMeasureSource =
  { semantic_model: number; mart_name?: never } | { mart_name: string; semantic_model?: never };

export interface CustomMeasure {
  id: number;
  title: string;
  expression: string;
  description: string;
  semantic_model: number | null;
  mart_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomMeasurePage {
  count: number;
  next: string | null;
  previous: string | null;
  results: CustomMeasure[];
}

export type CustomMeasureCreate = CustomMeasureSource & {
  title: string;
  expression: string;
  description: string;
};

export function useGetCustomMeasures(source: CustomMeasureSource | null, page: number) {
  return useQuery({
    queryKey: [...KEY_CUSTOM_MEASURES, source, page],
    enabled: source !== null,
    queryFn: ({ signal }) =>
      http.get<CustomMeasurePage>(API_KPIS_CUSTOM_MEASURES, {
        params: { ...source, page },
        signal,
      }),
    meta: { errorPresentation: 'inline' },
  });
}

export function useGetCustomMeasure(id: number | null) {
  return useQuery({
    queryKey: [...KEY_CUSTOM_MEASURE, id],
    enabled: id !== null,
    queryFn: ({ signal }) => {
      if (id === null) throw new Error('Custom measure ID required');
      return http.get<CustomMeasure>(API_KPIS_CUSTOM_MEASURES_ID(id), { signal });
    },
    meta: { errorPresentation: 'inline' },
  });
}

export function usePostCustomMeasure() {
  return useMutation({
    mutationFn: (payload: CustomMeasureCreate) =>
      http.post<CustomMeasure>(API_KPIS_CUSTOM_MEASURES, payload),
    onSuccess: () => {
      void invalidateQueries(KEY_CUSTOM_MEASURES);
    },
  });
}

export function customMeasureMatchesSource(measure: CustomMeasure, source: CustomMeasureSource) {
  return source.semantic_model !== undefined
    ? measure.semantic_model === source.semantic_model
    : measure.mart_name === source.mart_name;
}
