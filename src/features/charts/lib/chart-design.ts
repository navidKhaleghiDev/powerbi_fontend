import { isDateColumn, type Chart, type Sheet } from '@/features/dashboards/lib/local-workbook';
import { parseChartInfo } from '@/features/kpis/lib/chart-draft';

export type ChartRecommendation = {
  chart: Extract<Chart, 'bar' | 'line' | 'text'>;
  reason: 'comparison' | 'trend' | 'singleValue';
};

export const recommendChart = (dimension: string, dimensionType?: string): ChartRecommendation => {
  if (!dimension) return { chart: 'text', reason: 'singleValue' };
  if (dimensionType && isDateColumn(dimensionType)) return { chart: 'line', reason: 'trend' };
  return { chart: 'bar', reason: 'comparison' };
};

export const resolveChartType = (chart: Chart, dimension: string, dimensionType?: string): Chart =>
  chart === 'automatic' ? recommendChart(dimension, dimensionType).chart : chart;

export const isSheetReadyToSave = (sheet?: Sheet): boolean =>
  Boolean(
    sheet &&
    sheet.widgetTitle.trim() &&
    sheet.table &&
    (sheet.dimension || sheet.measure || sheet.chart === 'text' || sheet.chart === 'automatic') &&
    (!sheet.measureOperator ||
      (sheet.measure && sheet.aggregation === 'sum' && sheet.otherField)) &&
    parseChartInfo(sheet.infoJson),
  );

export const accessibleCategoryColors = [
  '#0077bb',
  '#33bbee',
  '#009988',
  '#ee7733',
  '#cc3311',
  '#ee3377',
  '#6b7280',
] as const;
