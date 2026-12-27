import type { KpiAggregation, KpiFilter } from './kpi-api';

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
