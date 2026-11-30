import type { KpiQuery } from '@/features/kpis/api/kpi-api';

export interface DashboardQuery {
  measures?: string[];
  dimensions?: string[];
  filters?: unknown[];
  timeDimensions?: unknown[];
  order?: Record<string, 'asc' | 'desc'>;
  limit?: number;
}

export type WidgetVisual =
  'bar' | 'horizontalBar' | 'line' | 'pie' | 'radar' | 'heatmap' | 'table' | 'card';
export interface DashboardWidget {
  savedWidgetId?: number;
  id: string;
  title: string;
  description?: string;
  visual: WidgetVisual;
  size: 'small' | 'medium' | 'wide';
  tableWidth?: 'half' | 'full';
  chartWidth?: 'half';
  query: DashboardQuery | null;
  kpiQuery?: KpiQuery;
  showValues?: boolean;
  chartColor?: string;
  categoryColors?: string[];
}

export interface DashboardSheet {
  serverId?: number;
  description?: string;
  id: string;
  name: string;
  widgets: DashboardWidget[];
}
