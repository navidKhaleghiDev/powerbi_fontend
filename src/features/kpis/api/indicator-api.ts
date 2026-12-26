import { useMutation, useQuery } from '@tanstack/react-query';

import {
  API_CREATE_KPI,
  API_KPIS_INDICATORS,
  API_KPIS_INDICATORS_ID,
  API_KPIS_INDICATORS_ID_UPDATE,
  API_KPIS_INDICATORS_QUERY,
  API_KPIS_INDICATORS_LIST_DATE,
  API_KPIS_INDICATORS_ATTACH,
  API_KPIS_INDICATORS_DETACH,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import { KEY_INDICATOR_DATES } from './query-keys';

import type { KpiAggregation, KpiFilter } from './kpi-api';

export const KEY_INDICATORS = ['indicators'] as const;
export const KEY_INDICATOR = ['indicator'] as const;

export interface IndicatorSummary {
  id: number;
  title: string;
  description: string | null;
  target_value: number;
}

export interface IndicatorDetailResponse {
  indicator: IndicatorSummary & {
    table_name: string | null;
    semantic_model: number | null;
    measure: string | null;
    aggregation: string;
    granularity: IndicatorGranularity;
    dimensions: { column: string; value: string }[];
    filters: KpiFilter[];
    dashboards: { id: number; title: string }[];
  };
  query: { success: boolean; x: string[]; y: unknown[]; message?: string };
}

export type IndicatorGranularity = 'day' | 'week' | 'month' | 'quarter' | 'year';
export interface IndicatorQuery {
  table_name?: string;
  semantic_model?: number;
  measure?: string;
  custom_measure?: number;
  aggregation: KpiAggregation;
  operator?: '+' | '-' | '*' | '/';
  other_field?: string;
  granularity: IndicatorGranularity;
  dimensions: { column: string; value: string }[];
  filters: KpiFilter[];
}
export interface IndicatorCreate extends IndicatorQuery {
  title: string;
  description: string;
  target_value: number;
}
export type IndicatorResult = IndicatorDetailResponse['query'];

export function queryIndicator(payload: IndicatorQuery) {
  return http.post<IndicatorResult>(API_KPIS_INDICATORS_QUERY, payload);
}
export function createIndicator(payload: IndicatorCreate) {
  return http.post<IndicatorSummary>(API_CREATE_KPI, payload);
}

export function usePostIndicatorPreview() {
  return useMutation({ mutationFn: queryIndicator });
}

export function usePostIndicator() {
  return useMutation({ mutationFn: createIndicator });
}
export function updateIndicator(
  id: number,
  payload: Omit<IndicatorCreate, 'table_name' | 'semantic_model'>,
) {
  return http.put<IndicatorSummary>(API_KPIS_INDICATORS_ID_UPDATE(id), payload);
}
export function getIndicatorDates(
  granularity: IndicatorGranularity,
  offset: number,
  signal?: AbortSignal,
) {
  return http.get<{
    count: number;
    next: string | null;
    previous: string | null;
    results: string[];
  }>(API_KPIS_INDICATORS_LIST_DATE, { params: { granularity, offset, limit: 100 }, signal });
}

export function useGetIndicatorDates(granularity: IndicatorGranularity) {
  return useQuery({
    queryKey: [...KEY_INDICATOR_DATES, granularity, 'all'],
    meta: { errorPresentation: 'inline' },
    queryFn: async ({ signal }) => {
      const first = await getIndicatorDates(granularity, 0, signal);
      const dates = [...first.results];
      if (first.next && !first.results.length) throw new Error('Invalid period pagination');
      for (let offset = 100; offset < first.count; offset += 800) {
        const offsets = Array.from(
          { length: Math.min(8, Math.ceil((first.count - offset) / 100)) },
          (_, index) => offset + index * 100,
        );
        const pages = await Promise.all(
          offsets.map((value) => getIndicatorDates(granularity, value, signal)),
        );
        if (pages.some((page) => page.results.length === 0))
          throw new Error('Invalid period pagination');
        dates.push(...pages.flatMap((page) => page.results));
      }
      return dates;
    },
  });
}
export function attachIndicator(dashboardId: number, indicatorId: number) {
  return http.post(API_KPIS_INDICATORS_ATTACH(dashboardId, indicatorId), undefined);
}
export function detachIndicator(dashboardId: number, indicatorId: number) {
  return http.delete(API_KPIS_INDICATORS_DETACH(dashboardId, indicatorId));
}

export function listIndicators(offset: number, signal?: AbortSignal, limit = 20) {
  return http.get<{
    count: number;
    next: string | null;
    previous: string | null;
    results: IndicatorSummary[];
  }>(API_KPIS_INDICATORS, { params: { limit, offset }, signal });
}

export function useGetIndicators(offset: number, enabled = true, limit = 20) {
  return useQuery({
    queryKey: [...KEY_INDICATORS, offset, limit],
    enabled,
    queryFn: ({ signal }) => listIndicators(offset, signal, limit),
    meta: { errorPresentation: 'inline' },
  });
}

export function getIndicator(id: number, signal?: AbortSignal) {
  return http.get<IndicatorDetailResponse>(API_KPIS_INDICATORS_ID(id), { signal });
}

/** Indicator details expose dashboard membership; the dashboard resource only lists charts. */
export function useGetDashboardIndicators(dashboardId: number | undefined) {
  return useQuery({
    queryKey: [...KEY_INDICATORS, 'dashboard', dashboardId],
    enabled: dashboardId !== undefined,
    meta: { errorPresentation: 'inline' },
    queryFn: async ({ signal }) => {
      const summaries: IndicatorSummary[] = [];
      let offset = 0;
      let hasNext = true;
      while (hasNext) {
        const page = await listIndicators(offset, signal);
        summaries.push(...page.results);
        hasNext = Boolean(page.next);
        if (hasNext && page.results.length === 0) throw new Error('Invalid indicator pagination');
        offset += page.results.length;
      }
      const details = await Promise.all(summaries.map(({ id }) => getIndicator(id, signal)));
      return details.filter(({ indicator }) =>
        indicator.dashboards.some(({ id }) => id === dashboardId),
      );
    },
  });
}
