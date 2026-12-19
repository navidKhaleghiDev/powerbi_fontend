import {
  blankSheet,
  barChartVariants,
  circularChartVariants,
  chartTypes,
  chartGridStyles,
  chartLineStyles,
  chartMarkerShapes,
  isDateColumn,
  workbookFilterOperators,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import { parseChartInfo } from '@/features/kpis/lib/chart-draft';

import { resolveChartType } from './chart-design';

import type { KpiChart, KpiChartCreate, KpiChartUpdate } from '@/features/kpis/api/kpi-api';

export const toKpiChartCreate = (
  sheet: Sheet,
  dimensionType?: string,
  dimensionTypes: Record<string, string | undefined> = {},
): KpiChartCreate => {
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
  const dimensions = [
    ...(sheet.dimension
      ? [{ column: sheet.dimension, granularity: sheet.dimensionGranularity }]
      : []),
    ...(sheet.dimension ? sheet.additionalDimensions : []),
  ].map((dimension) => {
    const type =
      dimension.column === sheet.dimension
        ? (dimensionType ?? dimensionTypes[dimension.column])
        : dimensionTypes[dimension.column];
    return {
      ...dimension,
      granularity: type && !isDateColumn(type) ? ('exact' as const) : dimension.granularity,
    };
  });

  return {
    title: (sheet.widgetTitle || sheet.name).trim(),
    description: sheet.description.trim(),
    table_name: sheet.table,
    dimensions: textOnly ? [] : dimensions,
    ...(sheet.measure ? { measure: sheet.measure } : {}),
    ...(sheet.measure && sheet.aggregation === 'sum' && sheet.measureOperator && sheet.otherField
      ? { operator: sheet.measureOperator, other_field: sheet.otherField }
      : {}),
    aggregation: sheet.measure ? sheet.aggregation : 'count',
    filters: sheet.filters,
    limit: sheet.limit,
    info: {
      ...info,
      chart_type: chartType,
      transposed: sheet.transposed,
      axis_shelves: {
        columns: sheet.transposed
          ? sheet.measure
            ? [sheet.measure]
            : []
          : dimensions.map(({ column }) => column),
        rows: sheet.transposed
          ? dimensions.map(({ column }) => column)
          : sheet.measure
            ? [sheet.measure]
            : [],
      },
      editor_chart_type: sheet.chart,
      circular_chart_variant: sheet.circularChartVariant,
      x_label: sheet.xAxisTitle,
      y_label: sheet.yAxisTitle,
      color: sheet.color,
      pie_slice_colors: sheet.pieSliceColors,
      show_grid: sheet.showGrid,
      show_legend: sheet.showLegend,
      show_values: sheet.showValues,
      show_max_indicator: sheet.showMaxIndicator,
      show_min_indicator: sheet.showMinIndicator,
      show_tooltip: sheet.showTooltip,
      show_x_axis: sheet.showXAxis,
      show_y_axis: sheet.showYAxis,
      bar_chart_variant: sheet.barChartVariant,
      bar_radius: sheet.barRadius,
      bar_min_line: sheet.barMinLine,
      bar_max_line: sheet.barMaxLine,
      line_tension: sheet.lineTension,
      point_radius: sheet.pointRadius,
      line_width: sheet.lineWidth,
      line_style: sheet.lineStyle,
      marker_shape: sheet.markerShape,
      grid_style: sheet.gridStyle,
    },
  };
};

export const toKpiChartUpdate = (
  sheet: Sheet,
  dimensionType?: string,
  dimensionTypes?: Record<string, string | undefined>,
): KpiChartUpdate => {
  const { table_name: _tableName, ...chart } = toKpiChartCreate(
    sheet,
    dimensionType,
    dimensionTypes,
  );
  return {
    ...chart,
    dimensions: chart.dimensions,
    measure: chart.measure ?? '',
    operator: chart.operator ?? '',
    other_field: chart.other_field ?? '',
    filters: (chart.filters ?? []).map((filter) =>
      filter.operator === 'is_null' || filter.operator === 'is_not_null'
        ? { column: filter.column, operator: filter.operator }
        : filter,
    ),
  };
};

export const toChartSheet = (chart: KpiChart, id: string): Sheet => {
  const info = chart.info ?? {};
  const numberSetting = (key: string, fallback: number, min: number, max: number) => {
    const value = Number(info[key]);
    return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  };
  const chartKind = chart.info?.chart_type ?? chart.info?.type;
  const editorChart = chart.info?.editor_chart_type;
  const savedEditorChart = chartTypes.find((item) => item === editorChart);
  const resolvedEditorChart = savedEditorChart === 'automatic' ? undefined : savedEditorChart;
  const savedPieSliceColors =
    info.pie_slice_colors && typeof info.pie_slice_colors === 'object'
      ? Object.fromEntries(
          Object.entries(info.pie_slice_colors).filter(
            ([, value]) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value),
          ),
        )
      : {};
  return {
    ...blankSheet(id, chart.title),
    savedChartId: chart.id,
    widgetTitle: chart.title,
    description: chart.description ?? '',
    table: chart.semantic_model ? `semantic:${chart.semantic_model}` : (chart.table_name ?? ''),
    limit: chart.limit ?? 100,
    dimension: chart.dimensions?.[0]?.column ?? chart.dimension ?? '',
    dimensionGranularity:
      chart.dimensions?.[0]?.granularity ?? chart.dimension_granularity ?? 'exact',
    additionalDimensions:
      chart.dimensions?.slice(1).map((dimension) => ({
        ...dimension,
        granularity: dimension.granularity ?? 'exact',
      })) ?? [],
    transposed: typeof info.transposed === 'boolean' ? info.transposed : false,
    measure: chart.measure ?? '',
    otherField: chart.other_field ?? '',
    measureOperator: chart.operator ?? '',
    aggregation: chart.aggregation,
    filters: (chart.filters ?? []).filter((filter) =>
      workbookFilterOperators.some((operator) => operator === filter.operator),
    ),
    chart:
      resolvedEditorChart ??
      (chartKind === 'line' || chartKind === 'pie' || chartKind === 'table'
        ? chartKind
        : chartKind === 'number'
          ? 'text'
          : 'bar'),
    infoJson: JSON.stringify(info),
    color: typeof info.color === 'string' ? info.color : blankSheet(id, chart.title).color,
    circularChartVariant:
      circularChartVariants.find((variant) => variant === info.circular_chart_variant) ??
      blankSheet(id, chart.title).circularChartVariant,
    pieSliceColors: savedPieSliceColors,
    xAxisTitle: typeof info.x_label === 'string' ? info.x_label : '',
    yAxisTitle: typeof info.y_label === 'string' ? info.y_label : '',
    showGrid: typeof info.show_grid === 'boolean' ? info.show_grid : true,
    showLegend: typeof info.show_legend === 'boolean' ? info.show_legend : true,
    showValues: typeof info.show_values === 'boolean' ? info.show_values : false,
    showMaxIndicator: typeof info.show_max_indicator === 'boolean' ? info.show_max_indicator : true,
    showMinIndicator: typeof info.show_min_indicator === 'boolean' ? info.show_min_indicator : true,
    showTooltip: typeof info.show_tooltip === 'boolean' ? info.show_tooltip : true,
    showXAxis: typeof info.show_x_axis === 'boolean' ? info.show_x_axis : true,
    showYAxis: typeof info.show_y_axis === 'boolean' ? info.show_y_axis : true,
    barChartVariant:
      barChartVariants.find((variant) => variant === info.bar_chart_variant) ?? 'standard',
    barRadius: numberSetting('bar_radius', 14, 0, 24),
    barMinLine: typeof info.bar_min_line === 'string' ? info.bar_min_line : '',
    barMaxLine: typeof info.bar_max_line === 'string' ? info.bar_max_line : '',
    lineTension: numberSetting('line_tension', 0, 0, 0.5),
    pointRadius: numberSetting('point_radius', 3, 0, 12),
    lineWidth: numberSetting('line_width', 2, 1, 5),
    lineStyle: chartLineStyles.find((style) => style === info.line_style) ?? 'Solid',
    markerShape: chartMarkerShapes.find((shape) => shape === info.marker_shape) ?? 'circle',
    gridStyle: chartGridStyles.find((style) => style === info.grid_style) ?? 'ShortDash',
  };
};
