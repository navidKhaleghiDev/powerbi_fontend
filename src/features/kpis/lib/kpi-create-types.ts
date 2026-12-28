import { createId } from '@/shared/lib/create-id';

import type { IndicatorGranularity } from '../api/indicator-api';
import type { KpiAggregation, KpiFilterOperator } from '@/features/kpis/api/kpi-api';

export type KpiSourceType = 'mart' | 'semantic';

export interface KpiFilterDraft {
  id: string;
  column: string;
  operator: KpiFilterOperator;
  value: string;
}

export interface KpiCreateDraft {
  name: string;
  description: string;
  sourceType: KpiSourceType;
  sourceId: string;
  tableName: string;
  dimension: string;
  measure: string;
  measureMode: 'standard' | 'custom';
  customMeasureId: string;
  customMeasureTitle: string;
  aggregation: KpiAggregation;
  measureOperator: '' | '+' | '-' | '*' | '/';
  otherField: string;
  filters: KpiFilterDraft[];
  targetId: string;
  granularity: IndicatorGranularity;
  period: string;
  comparison: string;
  targetValue: string;
  filterTypes: Record<string, string>;
}

export const createEmptyFilter = (): KpiFilterDraft => ({
  id: createId(),
  column: '',
  operator: 'eq',
  value: '',
});

export const createEmptyKpiDraft = (): KpiCreateDraft => ({
  name: '',
  description: '',
  sourceType: 'semantic',
  sourceId: '',
  tableName: '',
  dimension: '',
  measure: '',
  measureMode: 'standard',
  customMeasureId: '',
  customMeasureTitle: '',
  aggregation: 'sum',
  measureOperator: '',
  otherField: '',
  filters: [],
  targetId: '',
  granularity: 'month',
  period: '',
  comparison: '',
  targetValue: '',
  filterTypes: {},
});
