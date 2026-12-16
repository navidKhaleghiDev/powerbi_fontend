import { createId } from '@/shared/lib/create-id';

import {
  KPI_MOCK_SOURCES,
  KPI_MOCK_TARGETS,
  kpiDefaultDimension,
  kpiDefaultMeasure,
} from './kpi-create-data';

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
  aggregation: KpiAggregation;
  filters: KpiFilterDraft[];
  targetId: string;
}

const firstSource = KPI_MOCK_SOURCES[0];
const firstTable = firstSource?.tables[0];

export const createEmptyFilter = (): KpiFilterDraft => ({
  id: createId(),
  column: '',
  operator: 'eq',
  value: '',
});

export const createEmptyKpiDraft = (): KpiCreateDraft => ({
  name: '',
  description: '',
  sourceType: firstSource?.type ?? 'mart',
  sourceId: firstSource?.id ?? '',
  tableName: firstTable?.name ?? '',
  dimension: kpiDefaultDimension(firstTable),
  measure: kpiDefaultMeasure(firstTable),
  aggregation: 'sum',
  filters: [],
  targetId: KPI_MOCK_TARGETS[0]?.id ?? '',
});
