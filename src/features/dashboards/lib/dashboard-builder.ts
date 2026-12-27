import type { KpiChartType } from '@/features/kpis/api/kpi-api';

export interface DashboardWidgetEdit {
  title: string;
  type: KpiChartType;
}

export interface DashboardWidgetSize {
  width: number;
  height: number;
}
