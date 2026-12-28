import type { KpiChartType } from '@/features/kpis/api/kpi-api';

export interface DashboardWidgetEdit {
  title: string;
  type: KpiChartType;
}

export interface DashboardWidgetSize {
  width: number;
  height: number;
}

export function getBuilderFilterChartIds(
  selectedIds: readonly number[],
  targetChartId?: number | null,
): number[] {
  return targetChartId === undefined
    ? [...selectedIds]
    : selectedIds.filter((id) => id === targetChartId);
}
