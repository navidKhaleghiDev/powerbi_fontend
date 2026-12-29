import type { DashboardLayout } from './dashboard-layout';
import type { KpiAggregation } from '@/features/kpis/api/kpi-api';

export const chartTypes = [
  'automatic',
  'bar',
  'line',
  'area',
  'square',
  'circle',
  'shape',
  'text',
  'table',
  'pie',
  'heatmap',
  'radar',
  'spline',
  'donut',
] as const;
export const workbookAggregations = [
  'sum',
  'avg',
  'min',
  'max',
  'count',
  'uniqExact',
] as const satisfies readonly KpiAggregation[];
export const dimensionGranularities = ['exact', 'day', 'week', 'month', 'quarter', 'year'] as const;
export type DimensionGranularity = (typeof dimensionGranularities)[number];
export const granularityLabels = {
  exact: 'groupByExactTime',
  day: 'groupByDay',
  week: 'groupByWeek',
  month: 'groupByMonth',
  quarter: 'groupByQuarter',
  year: 'groupByYear',
} as const;
export const defaultChartColor = '#3656c6';
export type Chart = (typeof chartTypes)[number];
export const barChartVariants = ['standard', 'stacked', 'percent'] as const;
export type BarChartVariant = (typeof barChartVariants)[number];
export const circularChartVariants = ['standard', 'semicircle', 'multiRing'] as const;
export type CircularChartVariant = (typeof circularChartVariants)[number];
export const chartLineStyles = ['Solid', 'ShortDash', 'ShortDot'] as const;
export const chartMarkerShapes = ['circle', 'square', 'diamond', 'triangle'] as const;
export const chartGridStyles = ['Solid', 'ShortDash', 'ShortDot'] as const;
export const chartPickerTypes = [
  'automatic',
  'bar',
  'line',
  'area',
  'text',
  'pie',
  'heatmap',
  'radar',
] as const satisfies readonly Chart[];

export const workbookFilterOperators = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'like',
  'in',
  'not_in',
  'is_null',
  'is_not_null',
] as const;

export const workbookFilterLimit = 50;
export const workbookFilterListLimit = 1000;
export type WorkbookFilterScalar = string | number | boolean;

export interface WorkbookFilter {
  column: string;
  operator: (typeof workbookFilterOperators)[number];
  value?: WorkbookFilterScalar | WorkbookFilterScalar[];
}

export interface Sheet {
  id: string;
  savedChartId?: number;
  name: string;
  widgetTitle: string;
  description: string;
  table: string;
  semanticModelId?: number;
  dimension: string;
  limit: number;
  dimensionGranularity: (typeof dimensionGranularities)[number];
  additionalDimensions: { column: string; granularity: (typeof dimensionGranularities)[number] }[];
  measure: string;
  otherField: string;
  measureOperator: '' | '+' | '-' | '*' | '/';
  aggregation: KpiAggregation;
  filters: WorkbookFilter[];
  transposed: boolean;
  chart: Chart;
  color: string;
  circularChartVariant: CircularChartVariant;
  pieSliceColors: Record<string, string>;
  selectedPieSlice?: string;
  infoJson: string;
  xAxisTitle: string;
  yAxisTitle: string;
  showGrid: boolean;
  showLegend: boolean;
  showValues: boolean;
  showMaxIndicator: boolean;
  showMinIndicator: boolean;
  showTooltip: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  lineTension: number;
  pointRadius: number;
  lineWidth: number;
  lineStyle: (typeof chartLineStyles)[number];
  markerShape: (typeof chartMarkerShapes)[number];
  gridStyle: (typeof chartGridStyles)[number];
  barChartVariant: BarChartVariant;
  barRadius: number;
  barMinLine: string;
  barMaxLine: string;
}

export interface Workbook {
  sheets: Sheet[];
  dashboard: string[];
  dashboardCards: Record<string, { width: number; height: number; order?: number }>;
  dashboardNotes: { id: string; title: string; text: string }[];
  refreshSeconds: number;
  dashboardDrafts: Record<string, DashboardDraft>;
  tables: string[];
}

export interface DashboardDraft {
  builderLayouts?: { sheets: DashboardLayout; kpis: DashboardLayout };
  dashboard: string[];
  dashboardCards: Record<string, { width: number; height: number; order?: number }>;
  dashboardNotes: { id: string; title: string; text: string }[];
  refreshSeconds: number;
}

export const blankSheet = (id: string, name: string): Sheet => ({
  id,
  name,
  widgetTitle: '',
  description: '',
  table: '',
  dimension: '',
  limit: 100,
  dimensionGranularity: 'exact',
  additionalDimensions: [],
  measure: '',
  otherField: '',
  measureOperator: '',
  aggregation: 'sum',
  filters: [],
  transposed: false,
  chart: 'automatic',
  color: defaultChartColor,
  circularChartVariant: 'standard',
  pieSliceColors: {},
  infoJson: '{}',
  xAxisTitle: '',
  yAxisTitle: '',
  showGrid: true,
  showLegend: true,
  showValues: false,
  showMaxIndicator: true,
  showMinIndicator: true,
  showTooltip: true,
  showXAxis: true,
  showYAxis: true,
  lineTension: 0,
  pointRadius: 3,
  lineWidth: 2,
  lineStyle: 'Solid',
  markerShape: 'circle',
  gridStyle: 'ShortDash',
  barChartVariant: 'standard',
  barRadius: 14,
  barMinLine: '',
  barMaxLine: '',
});

export const defaultWorkbook = (sheetName: string): Workbook => ({
  sheets: [blankSheet('worksheet-1', sheetName)],
  dashboard: [],
  dashboardCards: {},
  dashboardNotes: [],
  refreshSeconds: 0,
  dashboardDrafts: {},
  tables: [],
});

export interface WorkbookHistory {
  past: Workbook[];
  current: Workbook;
  future: Workbook[];
}

export type WorkbookAction =
  | { type: 'edit'; update: (current: Workbook) => Workbook }
  | { type: 'syncSavedChart'; sheetId: string; chartId?: number }
  | { type: 'undo' }
  | { type: 'redo' };

export const workbookHistory = (current: Workbook): WorkbookHistory => ({
  past: [],
  current,
  future: [],
});

export const reduceWorkbook = (
  history: WorkbookHistory,
  action: WorkbookAction,
): WorkbookHistory => {
  const { past, current, future } = history;
  if (action.type === 'syncSavedChart') {
    const update = (workbook: Workbook): Workbook => ({
      ...workbook,
      sheets: workbook.sheets.map((sheet) =>
        sheet.id === action.sheetId ? { ...sheet, savedChartId: action.chartId } : sheet,
      ),
    });
    return { past: past.map(update), current: update(current), future: future.map(update) };
  }
  if (action.type === 'undo') {
    const previous = past.at(-1);
    return previous
      ? { past: past.slice(0, -1), current: previous, future: [current, ...future] }
      : history;
  }
  if (action.type === 'redo') {
    const [next, ...rest] = future;
    return next ? { past: [...past, current], current: next, future: rest } : history;
  }
  const next = action.update(current);
  return next === current
    ? history
    : { past: [...past.slice(-49), current], current: next, future: [] };
};

export const isNumericColumn = (type: string) =>
  /^(?:(?:Nullable|LowCardinality)\()*(?:U?Int|Float|BFloat|Decimal)(?:\d|\()/i.test(type);

export const isDateColumn = (type: string) =>
  /^(?:(?:Nullable|LowCardinality)\(\s*)*Date(?:32|Time(?:64)?)?(?:\(|\)|$)/i.test(type.trim());

export type AxisShelf = 'columns' | 'rows';

export const isMeasureColumn = (type: string) =>
  /^(?:(?:Nullable|LowCardinality)\s*\(\s*)*Decimal(?:\d+)?(?:\s*\(|$)/i.test(type.trim());

export const columnRole = ({ type }: { name: string; type: string }) =>
  isMeasureColumn(type) ? 'measure' : 'dimension';

export const axisField = (sheet: Sheet, shelf: AxisShelf) =>
  (shelf === 'columns') !== sheet.transposed ? 'dimension' : 'measure';

export const placeAxisField = (
  sheet: Sheet,
  table: string,
  column: { name: string; type: string },
  shelf: AxisShelf,
  granularity: DimensionGranularity = 'exact',
): Sheet => {
  const role = columnRole(column);
  const other = role === 'dimension' ? 'measure' : 'dimension';
  const transposed = (shelf === 'columns') === (role === 'measure');
  const switchingTable = sheet.table !== table;
  const sameField = (left: string, right: string) =>
    left.replace(/^source\./, '') === right.replace(/^source\./, '');

  if (!switchingTable && sheet.transposed === transposed) {
    if (sameField(sheet[role], column.name))
      return role === 'dimension' && sheet.dimensionGranularity !== granularity
        ? { ...sheet, dimensionGranularity: granularity }
        : sheet;
    if (
      role === 'dimension' &&
      sheet.additionalDimensions.some((item) => sameField(item.column, column.name))
    )
      return {
        ...sheet,
        additionalDimensions: sheet.additionalDimensions.map((item) =>
          sameField(item.column, column.name) ? { ...item, granularity } : item,
        ),
      };
  }

  if (
    !switchingTable &&
    role === 'dimension' &&
    sheet.dimension &&
    sheet.transposed === transposed &&
    sheet.chart !== 'text'
  ) {
    return {
      ...sheet,
      chart: sheet.chart === 'automatic' ? 'bar' : sheet.chart,
      additionalDimensions: [...sheet.additionalDimensions, { column: column.name, granularity }],
    };
  }

  return {
    ...sheet,
    table,
    transposed,
    filters: switchingTable ? [] : sheet.filters,
    additionalDimensions:
      switchingTable || sheet.transposed !== transposed || role === 'dimension'
        ? []
        : sheet.additionalDimensions,
    ...(role === 'dimension' ? { dimensionGranularity: granularity } : {}),
    ...(switchingTable ? { otherField: '', measureOperator: '' as const } : {}),
    [role]: column.name,
    [other]: switchingTable || sheet.transposed !== transposed ? '' : sheet[other],
    aggregation:
      role === 'dimension' && (switchingTable || !sheet.measure) ? 'count' : sheet.aggregation,
  };
};
