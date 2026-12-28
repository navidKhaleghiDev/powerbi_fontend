import { useMutation, useQuery } from '@tanstack/react-query';

import {
  getIndicatorLayoutPosition,
  toDashboardAttachmentLayout,
  type DashboardLayoutPosition,
} from '@/features/dashboards/lib/dashboard-layout';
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

import { getKpiDashboard } from './kpi-api';
import { KEY_INDICATOR_DATES, KEY_INDICATOR_PREVIEW } from './query-keys';

import type {
  IndicatorCreate,
  IndicatorDetailResponse,
  IndicatorGranularity,
  IndicatorQuery,
  IndicatorResult,
  IndicatorSummary,
} from './types';

export type {
  IndicatorCreate,
  IndicatorDetailResponse,
  IndicatorGranularity,
  IndicatorQuery,
  IndicatorResult,
  IndicatorSummary,
} from './types';

export const KEY_INDICATORS = ['indicators'] as const;
export const KEY_INDICATOR = ['indicator'] as const;

export function queryIndicator(payload: IndicatorQuery) {
  return http.post<IndicatorResult>(API_KPIS_INDICATORS_QUERY, payload);
}
export function createIndicator(payload: IndicatorCreate) {
  return http.post<IndicatorSummary>(API_CREATE_KPI, payload);
}

export function usePostIndicatorPreview() {
  return useMutation({ mutationFn: queryIndicator });
}

export function useGetIndicatorPreview(payload: IndicatorQuery, enabled: boolean) {
  return useQuery({
    queryKey: [...KEY_INDICATOR_PREVIEW, payload],
    queryFn: () => queryIndicator(payload),
    enabled,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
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
export async function attachIndicator(
  dashboardId: number,
  indicatorId: number,
  layout?: DashboardLayoutPosition,
) {
  let position = layout;
  if (!position) {
    const dashboard = await getKpiDashboard(dashboardId);
    const ids = [...new Set([...(dashboard.indicators ?? []).map(({ id }) => id), indicatorId])];
    position = getIndicatorLayoutPosition(ids, indicatorId);
  }
  return http.post(API_KPIS_INDICATORS_ATTACH(dashboardId, indicatorId), {
    layout: toDashboardAttachmentLayout(position),
  });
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
