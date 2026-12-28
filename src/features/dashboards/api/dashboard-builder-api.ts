import { useMutation, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  attachIndicator,
  detachIndicator,
  getIndicator,
  KEY_INDICATOR,
  KEY_INDICATORS,
  type IndicatorDetailResponse,
} from '@/features/kpis/api/indicator-api';
import {
  attachKpiChart,
  createKpiChart,
  createKpiChartFilter,
  createKpiDashboard,
  detachKpiChart,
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
  getChartLayoutPosition,
  getIndicatorLayoutPosition,
  type DashboardLayout,
} from '../lib/dashboard-layout';
import { defaultWorkbook } from '../lib/local-workbook';
import { readWorkbook, saveWorkbook } from '../lib/workbook-storage';

import type { DashboardWidgetEdit, DashboardWidgetSize } from '../lib/dashboard-builder';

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

export function useGetBuilderCatalog() {
  return useQuery({
    queryKey: KEY_KPI_CHARTS,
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

interface SaveDashboardOptions {
  dashboardId?: number;
  title: string;
  selectedIds: number[];
  selectedIndicatorIds: number[];
  persistedIndicatorIds: number[];
  onPersistedIndicatorIdsChange: (ids: number[]) => void;
  managedDashboardIds: number[];
  existingChartIds: number[];
  chartsById: Map<number, KpiChart>;
  widgetEdits: Record<number, DashboardWidgetEdit>;
  indicatorSizes: Record<number, DashboardWidgetSize>;
  gridLayout: DashboardLayout;
}

export function usePostBuilderDashboard({
  dashboardId,
  title,
  selectedIds,
  selectedIndicatorIds,
  persistedIndicatorIds,
  onPersistedIndicatorIdsChange: setPersistedIndicatorIds,
  managedDashboardIds,
  existingChartIds,
  chartsById,
  widgetEdits,
  indicatorSizes,
  gridLayout,
}: SaveDashboardOptions) {
  const [createdDashboardId, setCreatedDashboardId] = useState<number | null>(null);
  const [attachedIds, setAttachedIds] = useState<number[]>([]);
  const [createdWidgetIds, setCreatedWidgetIds] = useState<Record<number, number>>({});
  const local = useTranslations('localWorkbook');
  const locale = useLocale();
  const navigate = useNavigate();
  const isEditing = dashboardId !== undefined;
  const create = useMutation({
    mutationFn: async () => {
      let targetDashboardId = dashboardId ?? createdDashboardId ?? 0;
      const attached = new Set(attachedIds);
      const dashboardChartIds = { ...createdWidgetIds };
      async function resolveChartId(chartId: number) {
        const chart = chartsById.get(chartId);
        const edit = widgetEdits[chartId];
        let targetChartId = dashboardChartIds[chartId] ?? chartId;
        if (
          chart &&
          edit &&
          dashboardChartIds[chartId] === undefined &&
          (edit.title.trim() !== chart.title || edit.type !== (chart.info?.chart_type ?? 'bar'))
        ) {
          const createdChart = await createKpiChart({
            table_name: chart.table_name,
            dimensions: chart.dimensions ?? [],
            measure: chart.measure,
            other_field: chart.other_field,
            operator: chart.operator,
            aggregation: chart.aggregation,
            join_table_name: chart.join_table_name,
            join_type: chart.join_type,
            join_left_column: chart.join_left_column,
            join_right_column: chart.join_right_column,
            limit: chart.limit,
            filters: chart.filters,
            title: edit.title.trim() || chart.title,
            description: chart.description ?? '',
            info: {
              ...chart.info,
              chart_type: edit.type,
              ...(edit.type !== (chart.info?.chart_type ?? chart.info?.type ?? 'bar')
                ? { editor_chart_type: edit.type === 'number' ? 'text' : edit.type }
                : {}),
            },
          });
          targetChartId = createdChart.id;
          dashboardChartIds[chartId] = targetChartId;
          if (!isEditing) setCreatedWidgetIds({ ...dashboardChartIds });
          for (const filter of chart.chart_filters ?? []) {
            await createKpiChartFilter({
              charts: [createdChart.id],
              title: filter.title,
              column: filter.column,
            });
          }
        }
        return targetChartId;
      }
      if (isEditing) {
        const existingIds = new Set(existingChartIds);
        for (const chartId of selectedIds) {
          if (attached.has(chartId)) continue;
          const targetChartId = await resolveChartId(chartId);
          await attachKpiChart(
            targetDashboardId,
            targetChartId,
            getChartLayoutPosition(gridLayout, chartId),
          );
          if (existingIds.has(chartId) && targetChartId !== chartId) {
            await detachKpiChart(targetDashboardId, chartId);
          }
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
        for (const chartId of managedDashboardIds) {
          if (selectedIds.includes(chartId) || attached.has(chartId)) continue;
          await detachKpiChart(targetDashboardId, chartId);
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
      } else {
        for (const chartId of selectedIds) {
          if (attached.has(chartId)) continue;
          await resolveChartId(chartId);
        }
        if (!targetDashboardId) {
          targetDashboardId = (await createKpiDashboard({ title: title.trim(), description: '' }))
            .id;
          setCreatedDashboardId(targetDashboardId);
        }
        for (const chartId of selectedIds) {
          if (attached.has(chartId)) continue;
          await attachKpiChart(
            targetDashboardId,
            dashboardChartIds[chartId] ?? chartId,
            getChartLayoutPosition(gridLayout, chartId),
          );
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
      }
      setCreatedWidgetIds(dashboardChartIds);
      let persistedIndicators = [...persistedIndicatorIds];
      for (const indicatorId of selectedIndicatorIds) {
        await attachIndicator(
          targetDashboardId,
          indicatorId,
          getIndicatorLayoutPosition(selectedIndicatorIds, indicatorId),
        );
        if (!persistedIndicators.includes(indicatorId)) {
          persistedIndicators = [...persistedIndicators, indicatorId];
        }
        setPersistedIndicatorIds([...persistedIndicators]);
      }
      for (const indicatorId of persistedIndicators) {
        if (selectedIndicatorIds.includes(indicatorId)) continue;
        await detachIndicator(targetDashboardId, indicatorId);
        persistedIndicators = persistedIndicators.filter((id) => id !== indicatorId);
        setPersistedIndicatorIds([...persistedIndicators]);
      }
      return { dashboardId: targetDashboardId, chartIds: dashboardChartIds };
    },
    onSuccess: ({ dashboardId, chartIds }) => {
      const currentWorkbook =
        readWorkbook() ?? defaultWorkbook(local('sheetNumber', { number: 1 }));
      const dashboardCards = Object.fromEntries([
        ...selectedIndicatorIds.map(
          (id) => [`indicator-${id}`, indicatorSizes[id] ?? { width: 1, height: 1 }] as const,
        ),
        ...selectedIds.map((chartId, order) => {
          const position = getChartLayoutPosition(gridLayout, chartId);
          return [
            `server-${chartIds[chartId] ?? chartId}`,
            {
              width: position?.w ?? 2,
              height: position ? Math.max(1, Math.ceil(position.h / 4)) : 1,
              order,
            },
          ] as const;
        }),
      ]);
      try {
        saveWorkbook({
          ...currentWorkbook,
          dashboardDrafts: {
            ...currentWorkbook.dashboardDrafts,
            [String(dashboardId)]: {
              dashboard: [],
              dashboardCards,
              dashboardNotes: [],
              refreshSeconds: currentWorkbook.refreshSeconds,
            },
          },
        });
      } catch {
        // The dashboard remains created even when browser layout storage is unavailable.
      }
      void invalidateQueries(KEY_DASHBOARDS);
      void invalidateQueries(KEY_INDICATORS);
      void invalidateQueries(KEY_INDICATOR);
      void invalidateQueries(KEY_KPI_DASHBOARDS);
      void invalidateQueries([...KEY_KPI_DASHBOARD, dashboardId]);
      void invalidateQueries(KEY_KPI_CHARTS);
      void invalidateQueries(KEY_KPI_SHEETS);
      void navigate({
        to: '/$locale/reports/dashboard/$dashboardId',
        params: { locale, dashboardId: String(dashboardId) },
        replace: true,
      });
    },
  });

  return { create, createdDashboardId };
}
