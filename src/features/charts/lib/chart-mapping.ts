import {
  blankSheet,
  chartTypes,
  isDateColumn,
  workbookFilterOperators,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import { parseChartInfo } from '@/features/kpis/lib/chart-draft';

import { resolveChartType } from './chart-design';

import type { KpiChart, KpiChartCreate, KpiChartUpdate } from '@/features/kpis/api/kpi-api';

export const toKpiChartCreate = (sheet: Sheet, dimensionType?: string): KpiChartCreate => {
  const info = parseChartInfo(sheet.infoJson);
  if (!info) throw new Error('Chart settings must contain valid JSON');

  const resolvedChart = resolveChartType(sheet.chart, sheet.dimension, dimensionType);
  const chartType =
    resolvedChart === 'line' || resolvedChart === 'area'
      ? 'line'
      : resolvedChart === 'pie'
        ? 'pie'
        : resolvedChart === 'table'
          ? 'table'
          : resolvedChart === 'text'
            ? 'number'
            : 'bar';
  const textOnly = resolvedChart === 'text';
  const dateDimension = sheet.dimension && dimensionType && isDateColumn(dimensionType);

  return {
    title: (sheet.widgetTitle || sheet.name).trim(),
    description: sheet.description.trim(),
    table_name: sheet.table,
    dimension: textOnly ? '' : sheet.dimension,
    ...(!textOnly && dateDimension ? { dimension_granularity: sheet.dimensionGranularity } : {}),
    ...(sheet.measure ? { measure: sheet.measure } : {}),
    ...(sheet.measure && sheet.aggregation === 'sum' && sheet.measureOperator && sheet.otherField
      ? { operator: sheet.measureOperator, other_field: sheet.otherField }
      : {}),
    aggregation: sheet.measure ? sheet.aggregation : 'count',
    filters: sheet.filters,
    limit: 100,
    info: {
      ...info,
      chart_type: chartType,
      editor_chart_type: sheet.chart,
      x_label: sheet.xAxisTitle,
      y_label: sheet.yAxisTitle,
    },
  };
};

export const toKpiChartUpdate = (sheet: Sheet, dimensionType?: string): KpiChartUpdate => {
  const { table_name: _tableName, ...chart } = toKpiChartCreate(sheet, dimensionType);
  return chart;
};

export const toChartSheet = (chart: KpiChart, id: string): Sheet => {
  const chartKind = chart.info?.chart_type ?? chart.info?.type;
  const editorChart = chart.info?.editor_chart_type;
  const savedEditorChart = chartTypes.find((item) => item === editorChart);
  return {
    ...blankSheet(id, chart.title),
    savedChartId: chart.id,
    widgetTitle: chart.title,
    description: chart.description ?? '',
    table: chart.semantic_model ? `semantic:${chart.semantic_model}` : (chart.table_name ?? ''),
    dimension: chart.dimension ?? '',
    dimensionGranularity: chart.dimension_granularity ?? 'exact',
    measure: chart.measure ?? '',
    otherField: chart.other_field ?? '',
    measureOperator: chart.operator ?? '',
    aggregation: chart.aggregation,
    filters: (chart.filters ?? []).filter((filter) =>
      workbookFilterOperators.some((operator) => operator === filter.operator),
    ),
    chart:
      savedEditorChart ??
      (chartKind === 'line' || chartKind === 'pie' || chartKind === 'table'
        ? chartKind
        : chartKind === 'number'
          ? 'text'
          : 'bar'),
    infoJson: JSON.stringify(chart.info ?? {}),
    xAxisTitle: chart.info?.x_label ?? '',
    yAxisTitle: chart.info?.y_label ?? '',
  };
};
