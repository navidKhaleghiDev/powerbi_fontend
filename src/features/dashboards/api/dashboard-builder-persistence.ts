import { attachIndicator, detachIndicator } from '@/features/kpis/api/indicator-api';
import {
  attachKpiChart,
  createKpiChart,
  createKpiChartFilter,
  createKpiDashboard,
  detachKpiChart,
  type KpiChart,
} from '@/features/kpis/api/kpi-api';

import { getLayoutPosition } from '../lib/dashboard-layout';

import type { DashboardBuilderValues } from '../lib/dashboard-builder-form';

export interface SaveBuilderDashboardInput {
  values: DashboardBuilderValues;
  existingChartIds: number[];
  existingIndicatorIds: number[];
  chartsById: Map<number, KpiChart>;
}

interface SaveProgress {
  dashboardId?: number;
  chartIds: Record<number, number>;
  completed: Set<string>;
}

export function createSaveProgress(dashboardId?: number): SaveProgress {
  return { dashboardId, chartIds: {}, completed: new Set() };
}

export async function persistBuilderDashboard(
  input: SaveBuilderDashboardInput,
  checkpoint: SaveProgress,
) {
  const progress = checkpoint;
  const { values, existingChartIds, existingIndicatorIds, chartsById } = input;

  async function complete(key: string, operation: () => Promise<unknown>) {
    if (progress.completed.has(key)) return;
    await operation();
    progress.completed.add(key);
  }

  for (const id of values.selectedIds) {
    const chart = chartsById.get(id);
    const edit = values.widgetEdits[id];
    if (
      !chart ||
      !edit ||
      (edit.title.trim() === chart.title &&
        edit.type === (chart.info?.chart_type ?? chart.info?.type ?? 'bar'))
    )
      continue;
    if (progress.chartIds[id] === undefined) {
      const copy = await createKpiChart({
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
      progress.chartIds[id] = copy.id;
    }
    for (const filter of chart.chart_filters ?? []) {
      await complete(`filter:${id}:${filter.id}`, () =>
        createKpiChartFilter({
          charts: [progress.chartIds[id]],
          title: filter.title,
          column: filter.column,
        }),
      );
    }
  }
  if (progress.dashboardId === undefined) {
    progress.dashboardId = (
      await createKpiDashboard({ title: values.title.trim(), description: '' })
    ).id;
  }
  const dashboardId = progress.dashboardId;
  for (const id of values.selectedIds) {
    const targetId = progress.chartIds[id] ?? id;
    await complete(`attach-chart:${id}`, () =>
      attachKpiChart(dashboardId, targetId, getLayoutPosition(values.gridLayout, 'chart', id)),
    );
    if (targetId !== id && existingChartIds.includes(id)) {
      await complete(`detach-chart:${id}`, () => detachKpiChart(dashboardId, id));
    }
  }
  for (const id of existingChartIds) {
    if (!values.selectedIds.includes(id)) {
      await complete(`detach-chart:${id}`, () => detachKpiChart(dashboardId, id));
    }
  }
  for (const id of values.selectedIndicatorIds) {
    await complete(`attach-indicator:${id}`, () =>
      attachIndicator(dashboardId, id, getLayoutPosition(values.indicatorLayout, 'indicator', id)),
    );
  }
  for (const id of existingIndicatorIds) {
    if (!values.selectedIndicatorIds.includes(id)) {
      await complete(`detach-indicator:${id}`, () => detachIndicator(dashboardId, id));
    }
  }
  return { dashboardId, chartIds: { ...progress.chartIds } };
}
