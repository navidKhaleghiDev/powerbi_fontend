import { createId } from '@/shared/lib/create-id';

import type {
  KpiAggregation,
  KpiChartCreate,
  KpiChartType,
  KpiFilter,
  KpiFilterOperator,
  KpiQuery,
} from '@/features/kpis/api/kpi-api';

export interface FilterDraft {
  id: string;
  column: string;
  operator: KpiFilterOperator;
  value: string;
}
export const DEFAULT_KPI_ROW_LIMIT = 100;

export interface ChartDraft {
  id: string;
  title: string;
  description: string;
  x_label: string;
  y_label: string;
  info_json: string;
  chart_type: KpiChartType;
  table_name: string;
  dimension: string;
  measure: string;
  aggregation: KpiAggregation;
  join_table_name: string;
  join_type: 'INNER' | 'LEFT';
  join_left_column: string;
  join_right_column: string;
  limit: number;
  filters: FilterDraft[];
}
export const newChart = (): ChartDraft => ({
  id: createId(),
  title: '',
  description: '',
  x_label: '',
  y_label: '',
  info_json: '{}',
  chart_type: 'bar',
  table_name: '',
  dimension: '',
  measure: '',
  aggregation: 'sum',
  join_table_name: '',
  join_type: 'INNER',
  join_left_column: '',
  join_right_column: '',
  limit: DEFAULT_KPI_ROW_LIMIT,
  filters: [],
});
const numericValue = (value: string): string | number =>
  /^-?\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : value;
const toFilter = (filter: FilterDraft): KpiFilter => ({
  column: filter.column,
  operator: filter.operator,
  ...(['is_null', 'is_not_null'].includes(filter.operator)
    ? {}
    : {
        value: ['in', 'not_in'].includes(filter.operator)
          ? filter.value
              .split(',')
              .map((value) => numericValue(value.trim()))
              .filter((value) => value !== '')
          : numericValue(filter.value.trim()),
      }),
});
export const parseChartInfo = (source: string): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(source);
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};
export const toKpiChart = (chart: ChartDraft, _position: number): KpiChartCreate => ({
  title: chart.title.trim(),
  description: chart.description.trim(),
  info: {
    ...parseChartInfo(chart.info_json),
    chart_type: chart.chart_type,
    x_label: chart.x_label.trim(),
    y_label: chart.y_label.trim(),
  },
  table_name: chart.table_name,
  dimensions: chart.dimension ? [{ column: chart.dimension, granularity: 'exact' }] : [],
  aggregation: chart.aggregation,
  limit: chart.limit,
  ...(chart.aggregation === 'count' && !chart.measure ? {} : { measure: chart.measure }),
  filters: chart.filters.filter((filter) => filter.column).map(toFilter),
});
export const isValidKpiQuery = (chart: ChartDraft): boolean =>
  Boolean(
    chart.table_name &&
    chart.dimension &&
    Number.isInteger(chart.limit) &&
    chart.limit >= 1 &&
    chart.limit <= 1000 &&
    (chart.aggregation === 'count' || chart.measure) &&
    (!chart.join_table_name || (chart.join_left_column && chart.join_right_column)) &&
    chart.filters.length <= 50 &&
    chart.filters.every(
      (filter) =>
        filter.column &&
        (['is_null', 'is_not_null'].includes(filter.operator) || filter.value.trim()) &&
        (!['in', 'not_in'].includes(filter.operator) ||
          (filter.value.split(',').filter((value) => value.trim()).length > 0 &&
            filter.value.split(',').filter((value) => value.trim()).length <= 1000)),
    ),
  );

export const isValidChart = (chart: ChartDraft): boolean =>
  Boolean(
    chart.title.trim() &&
    chart.title.trim().length <= 100 &&
    parseChartInfo(chart.info_json) &&
    isValidKpiQuery(chart),
  );

export const toKpiQuery = (chart: ChartDraft): KpiQuery => {
  const { title: _title, description: _description, info: _info, ...query } = toKpiChart(chart, 0);
  return query;
};
