import { useMutation, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useRef } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  getIndicator,
  listIndicators,
  KEY_INDICATOR,
  KEY_INDICATORS,
  type IndicatorDetailResponse,
} from '@/features/kpis/api/indicator-api';
import {
  getKpiChart,
  getKpiDashboard,
  listKpiCharts,
  normalizeKpiChartCatalog,
  type KpiChart,
  type KpiChartFilterSelection,
  type KpiOrderDirection,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARD,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_SHEETS,
} from '@/features/kpis/api/query-keys';

import { KEY_DASHBOARDS } from './dashboard-api';
import {
  createSaveProgress,
  persistBuilderDashboard,
  type SaveBuilderDashboardInput,
} from './dashboard-builder-persistence';
import { defaultWorkbook } from '../lib/local-workbook';
import { readWorkbook, saveWorkbook } from '../lib/workbook-storage';

type ChartDetail = Awaited<ReturnType<typeof getKpiChart>>;

// A stable combine function lets Query's structural sharing preserve unchanged data/error entries.
function combineDetails<T>(results: UseQueryResult<T>[]) {
  return results.map(({ data, error }) => ({ data, error }));
}

export function useGetBuilderDashboard(dashboardId: number | undefined) {
  return useQuery({
    queryKey: [...KEY_KPI_DASHBOARD, dashboardId],
    queryFn: ({ signal }) => getKpiDashboard(dashboardId ?? 0, signal),
    enabled: dashboardId !== undefined,
  });
}

export function useGetBuilderCatalog(enabled = true) {
  return useQuery({
    queryKey: KEY_KPI_CHARTS,
    enabled,
    queryFn: ({ signal }) => listKpiCharts(signal),
    select: normalizeKpiChartCatalog,
  });
}

export function useGetBuilderCharts(ids: number[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: [...KEY_KPI_CHART, id],
      queryFn: ({ signal }: { signal: AbortSignal }) => getKpiChart(id, signal),
      staleTime: 60_000,
    })),
    combine: combineDetails<ChartDetail>,
  });
}

export function useGetBuilderIndicators(ids: number[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: [...KEY_INDICATOR, String(id)],
      queryFn: ({ signal }: { signal: AbortSignal }) => getIndicator(id, signal),
      meta: { errorPresentation: 'inline' },
    })),
    combine: combineDetails<IndicatorDetailResponse>,
  });
}

export function useGetBuilderChartResult(
  chartId: number,
  chart: KpiChart | undefined,
  filterSelections: KpiChartFilterSelection[],
  orderDirection: KpiOrderDirection | undefined,
) {
  const filterIds = new Set((chart?.chart_filters ?? []).map(({ id }) => id));
  const selections = filterSelections.filter((selection) => filterIds.has(selection.filter_id));
  return useQuery({
    queryKey: [...KEY_KPI_CHART, chartId, 'dashboard-builder', selections, orderDirection ?? 'asc'],
    queryFn: ({ signal }) => getKpiChart(chartId, signal, selections, orderDirection ?? 'asc'),
    enabled: Boolean(chart && (selections.length || orderDirection)),
    staleTime: 60_000,
  });
}

export function useGetBuilderIndicatorCatalog(enabled = true) {
  return useQuery({
    queryKey: [...KEY_INDICATORS, 'builder-catalog'],
    enabled,
    meta: { errorPresentation: 'inline' },
    queryFn: async ({ signal }) => {
      const items = [];
      const visited = new Set<number>();
      let offset = 0;
      while (true) {
        const page = await listIndicators(offset, signal, 100);
        if (page.results.some(({ id }) => visited.has(id)) || (page.next && !page.results.length)) {
          throw new Error('Invalid indicator pagination');
        }
        items.push(...page.results);
        page.results.forEach(({ id }) => {
          visited.add(id);
        });
        if (!page.next) return items;
        offset += page.results.length;
      }
    },
  });
}

function useSaveBuilderDashboard(dashboardId?: number) {
  const progress = useRef(createSaveProgress(dashboardId));
  const local = useTranslations('localWorkbook');
  const locale = useLocale();
  const navigate = useNavigate();
  return useMutation({
    retry: false,
    meta: { errorPresentation: 'inline' },
    mutationFn: (input: SaveBuilderDashboardInput) =>
      persistBuilderDashboard(input, progress.current),
    onSuccess: ({ dashboardId: savedId, chartIds }, { values }) => {
      const current = readWorkbook() ?? defaultWorkbook(local('sheetNumber', { number: 1 }));
      const sheets = {
        ...values.gridLayout,
        items: values.gridLayout.items.map((item) => ({
          ...item,
          id: chartIds[item.id] ?? item.id,
        })),
      };
      const dashboardCards = Object.fromEntries([
        ...values.indicatorLayout.items.map(
          (item, order) =>
            [
              `indicator-${item.id}`,
              { width: item.w, height: Math.max(1, Math.ceil(item.h / 4)), order },
            ] as const,
        ),
        ...sheets.items.map(
          (item, order) =>
            [
              `server-${item.id}`,
              { width: item.w, height: Math.max(1, Math.ceil(item.h / 4)), order },
            ] as const,
        ),
      ]);
      try {
        saveWorkbook({
          ...current,
          dashboardDrafts: {
            ...current.dashboardDrafts,
            [String(savedId)]: {
              dashboard: [],
              dashboardCards,
              dashboardNotes: [],
              refreshSeconds: current.refreshSeconds,
              builderLayouts: { sheets, kpis: values.indicatorLayout },
            },
          },
        });
      } catch {
        // Confirmed server writes remain successful if browser layout storage is unavailable.
      }
      for (const key of [
        KEY_DASHBOARDS,
        KEY_INDICATORS,
        KEY_INDICATOR,
        KEY_KPI_DASHBOARDS,
        [...KEY_KPI_DASHBOARD, savedId],
        KEY_KPI_CHARTS,
        KEY_KPI_SHEETS,
      ]) {
        void invalidateQueries(key);
      }
      void navigate({
        to: '/$locale/reports/dashboard/$dashboardId',
        params: { locale, dashboardId: String(savedId) },
        replace: true,
      });
    },
  });
}

export function usePostBuilderDashboard() {
  return useSaveBuilderDashboard();
}

// Editing uses the existing attach/detach endpoints; there is no dashboard metadata PUT API.
export function usePutBuilderDashboard(dashboardId?: number) {
  return useSaveBuilderDashboard(dashboardId);
}
