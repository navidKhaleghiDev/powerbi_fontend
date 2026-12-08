import { Chart } from '@highcharts/react';
import { useQuery } from '@tanstack/react-query';
import { ChartNoAxesCombined, Table2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { accessibleCategoryColors, resolveChartType } from '@/features/charts/lib/chart-design';
import {
  getSemanticModelTables,
  querySemanticModel,
  semanticCatalogTable,
  semanticFieldName,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  isDateColumn,
  isMeasureColumn,
  isNumericColumn,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { getMartColumns, queryKpi, type KpiQuery } from '@/features/kpis/api/kpi-api';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { formatExactValue } from '@/shared/lib/format-exact-value';
import { Button } from '@/shared/ui/atoms/button/button';
import '@/shared/lib/highcharts';

import type Highcharts from 'highcharts';

export const WorkbookResult = ({
  sheet,
  refreshSeconds = 0,
}: {
  sheet: Sheet;
  refreshSeconds?: number;
}) => {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const { signedIn, catalog } = useWorkbookCatalog({ enabled: Boolean(sheet.table) });
  const semanticId = sheet.table.startsWith('semantic:') ? Number(sheet.table.slice(9)) : null;
  const semanticTables = useQuery({
    queryKey: ['semantic-model-tables', semanticId],
    queryFn: ({ signal }) => getSemanticModelTables(semanticId ?? 0, signal),
    enabled: signedIn && semanticId !== null,
    retry: false,
  });
  const [showData, setShowData] = useState(false);
  const legendId = useId();
  const martTable = useQuery({
    queryKey: ['workbook-mart-columns', sheet.table],
    queryFn: ({ signal }) => getMartColumns(sheet.table, signal),
    enabled:
      signedIn &&
      Boolean(sheet.table) &&
      semanticId === null &&
      Boolean(catalog.data) &&
      !catalog.data?.some(({ name }) => name === sheet.table),
    retry: false,
  });
  const table = signedIn
    ? semanticId !== null && semanticTables.data
      ? semanticCatalogTable(semanticId, semanticTables.data)
      : (catalog.data?.find(({ name }) => name === sheet.table) ?? martTable.data)
    : undefined;
  const normalizeField = (name: string) =>
    semanticId !== null && name ? semanticFieldName(name, 0) : name;
  const dimension = table?.columns.find(({ name }) => name === normalizeField(sheet.dimension));
  const measure = table?.columns.find(
    ({ name, type }) => name === normalizeField(sheet.measure) && isMeasureColumn(type),
  );
  const missingFilterColumn = sheet.filters.some(
    (filter) => !table?.columns.some(({ name }) => name === normalizeField(filter.column)),
  );
  const dateDimension = Boolean(dimension && isDateColumn(dimension.type));
  const chart = resolveChartType(sheet.chart, sheet.dimension, dimension?.type);
  const textOnly = chart === 'text';
  const request: KpiQuery | null =
    table &&
    (dimension || measure || textOnly) &&
    (textOnly || !sheet.dimension || dimension) &&
    (!sheet.measure || measure) &&
    (!sheet.measureOperator ||
      (sheet.aggregation === 'sum' &&
        sheet.otherField &&
        table.columns.some(
          ({ name, type }) => name === normalizeField(sheet.otherField) && isNumericColumn(type),
        ))) &&
    !missingFilterColumn
      ? {
          table_name: table.name,
          dimension: textOnly ? '' : (dimension?.name ?? ''),
          ...(!textOnly && dateDimension
            ? { dimension_granularity: sheet.dimensionGranularity }
            : {}),
          ...(measure ? { measure: measure.name } : {}),
          ...(measure && sheet.aggregation === 'sum' && sheet.measureOperator && sheet.otherField
            ? { operator: sheet.measureOperator, other_field: normalizeField(sheet.otherField) }
            : {}),
          aggregation: measure ? sheet.aggregation : 'count',
          limit: textOnly ? 1 : 100,
          filters: sheet.filters,
        }
      : null;
  const result = useQuery({
    queryKey: ['workbook-result', request],
    queryFn: ({ signal }) => {
      if (!request) throw new Error('Missing worksheet query');
      return semanticId !== null
        ? querySemanticModel(
            semanticId,
            {
              ...sheet,
              ...(textOnly ? { dimension: '' } : {}),
              dimensionGranularity:
                !textOnly && dateDimension ? sheet.dimensionGranularity : undefined,
            },
            signal,
          )
        : queryKpi(request, signal);
    },
    enabled: request !== null,
    refetchInterval: refreshSeconds > 0 ? refreshSeconds * 1000 : false,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const rows =
    request && result.data
      ? result.data.y.flatMap((raw, index) => {
          if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) return [];
          const number = Number(raw);
          const label = dimension ? result.data.x[index] : t('all');
          const text =
            typeof label === 'string' || typeof label === 'number' || typeof label === 'boolean'
              ? String(label)
              : t('blankValue');
          return Number.isFinite(number) ? [{ label: text, value: number }] : [];
        })
      : [];
  const hint = !signedIn
    ? 'catalogSignIn'
    : !sheet.table
      ? 'chooseLiveFields'
      : catalog.isPending
        ? 'catalogLoading'
        : !table
          ? 'catalogUnavailable'
          : missingFilterColumn
            ? 'filterColumnUnavailable'
            : !request
              ? 'chooseLiveFields'
              : result.isPending
                ? 'liveQueryLoading'
                : result.isError
                  ? 'liveQueryError'
                  : 'noRows';
  const isLoading =
    Boolean(sheet.table) &&
    (catalog.isPending ||
      (semanticId !== null && semanticTables.isPending) ||
      (request !== null && result.isPending));
  if (isLoading) {
    return (
      <div className="nb-chart-loading" role="status" aria-label={t('liveQueryLoading')}>
        <span className="nb-chart-loading-line" />
        <div className="nb-chart-loading-bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  }
  if (!rows.length) {
    return (
      <div className="nb-workbook-empty" role="status">
        <EmptyStateIllustration />
        <span>{t(hint)}</span>
        {request && result.isError && (
          <Button variant="ghost" size="auto" type="button" onClick={() => void result.refetch()}>
            {t('catalogRetry')}
          </Button>
        )}
      </div>
    );
  }
  const valueLabel = measure
    ? t('measureAggregation', {
        aggregation: t(`aggregations.${sheet.aggregation}`),
        column: measure.name,
      })
    : t('countRows');
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const chartLabel = sheet.widgetTitle.trim() || sheet.name || t('value');
  if (chart === 'text') {
    const displayedValue = format.format(rows[0].value);
    return (
      <div
        className="flex min-h-80 items-center justify-center text-4xl font-semibold tabular-nums"
        role="img"
        aria-label={`${chartLabel}: ${displayedValue}`}
      >
        <bdi>{displayedValue}</bdi>
      </div>
    );
  }
  const dataTable = (
    <div className="nb-workbook-table" role="region" aria-label={t('viewData')} tabIndex={0}>
      <table aria-label={sheet.name || t('value')}>
        <thead>
          <tr>
            <th scope="col">{dimension?.name ?? t('group')}</th>
            <th scope="col" className="nb-workbook-number">
              {valueLabel}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, value: rowValue }) => (
            <tr key={label}>
              <td>
                <bdi>{label}</bdi>
              </td>
              <td className="nb-workbook-number">{format.format(rowValue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  if (chart === 'table') return dataTable;
  if (
    (chart === 'pie' || chart === 'donut') &&
    (rows.some(({ value }) => value < 0) || !rows.some(({ value }) => value > 0))
  ) {
    return (
      <div className="nb-workbook-result">
        <p className="nb-workbook-result-actions" role="status">
          {t('pieRequiresPositiveValues')}
        </p>
        {dataTable}
      </div>
    );
  }
  const { color } = sheet;
  const categoryTitle = sheet.xAxisTitle.trim() || dimension?.name || '';
  const measureTitle = sheet.yAxisTitle.trim() || valueLabel;
  const styles = getComputedStyle(document.body);
  const muted = '#334155';
  const border = styles.getPropertyValue('--chart-border').trim() || '#e2e8f0';
  const surface = styles.getPropertyValue('--chart-surface').trim() || '#fff';
  const grid = '#e2e8f0';
  const horizontal = sheet.transposed;
  const seriesType =
    chart === 'pie' || chart === 'donut'
      ? 'pie'
      : chart === 'heatmap'
        ? 'heatmap'
        : chart === 'spline'
          ? 'spline'
          : chart === 'bar'
            ? horizontal
              ? 'bar'
              : 'column'
            : chart === 'square' || chart === 'circle' || chart === 'shape'
              ? 'scatter'
              : 'line';
  const categoryColors = [
    color,
    ...accessibleCategoryColors.filter((item) => item !== color),
  ].slice(0, 7);
  const options: Highcharts.Options = {
    colorAxis: chart === 'heatmap' ? { minColor: '#eef4ff', maxColor: color } : undefined,
    chart: {
      type: seriesType,
      inverted: horizontal && seriesType === 'line',
      backgroundColor: 'transparent',
      height: null,
      polar: chart === 'radar',
      spacing: [28, 28, 32, 28],
      style: { fontFamily: 'inherit' },
    },
    title: { text: '' },
    credits: { enabled: false },
    accessibility: { enabled: true, description: chartLabel },
    colors: categoryColors,
    legend: {
      enabled: sheet.showLegend,
      align: 'right',
      verticalAlign: 'middle',
      layout: 'vertical',
      itemStyle: { color: muted, fontSize: '12px', fontWeight: '500' },
      itemMarginTop: 6,
      itemMarginBottom: 6,
      padding: 12,
    },
    xAxis: {
      categories: rows.map(({ label }) => label),
      visible: sheet.showXAxis && chart !== 'pie',
      title: {
        text: horizontal ? measureTitle : categoryTitle,
        margin: 20,
        style: { color: '#1e293b', fontSize: '14px', fontWeight: '600' },
      },
      lineColor: border,
      tickLength: 0,
      labels: {
        style: { color: muted, fontSize: '12px' },
        distance: 12,
        autoRotation: [-45, -90],
      },
    },
    yAxis: {
      visible: sheet.showYAxis && chart !== 'pie',
      min: chart === 'bar' && rows.every(({ value }) => value >= 0) ? 0 : undefined,
      title: {
        text: horizontal ? categoryTitle : measureTitle,
        margin: 24,
        style: { color: '#1e293b', fontSize: '14px', fontWeight: '600' },
      },
      gridLineWidth: sheet.showGrid ? 1 : 0,
      gridLineColor: grid,
      gridLineDashStyle: 'ShortDash',
      labels: {
        style: { color: muted, fontSize: '12px' },
        distance: 12,
        formatter() {
          return new Intl.NumberFormat(locale, {
            notation: 'compact',
            maximumFractionDigits: 1,
          }).format(Number(this.value));
        },
      },
    },
    tooltip: {
      enabled: sheet.showTooltip,
      backgroundColor: surface,
      borderColor: 'transparent',
      borderRadius: 12,
      shadow: true,
      formatter() {
        return `${this.key}: ${formatExactValue(this.y, locale)}`;
      },
    },
    plotOptions: {
      series: {
        animation: false,
        dataLabels: {
          enabled: sheet.showValues,
          formatter() {
            return formatExactValue(this.y, locale);
          },
        },
      },
      column: { color, borderWidth: 0, borderRadius: sheet.barRadius, maxPointWidth: 42 },
      bar: { color, borderWidth: 0, borderRadius: sheet.barRadius, maxPointWidth: 42 },
      line: {
        color,
        lineWidth: sheet.lineWidth,
        marker: { enabled: true, radius: sheet.pointRadius },
      },
      scatter: {
        marker: {
          enabled: true,
          radius: sheet.pointRadius,
          symbol: chart === 'square' ? 'square' : chart === 'shape' ? 'triangle' : 'circle',
        },
      },
      pie: {
        innerSize: chart === 'donut' ? '62%' : '0%',
        borderColor: surface,
        borderWidth: 3,
        borderRadius: 5,
      },
    },
    series:
      chart === 'heatmap'
        ? [
            {
              type: 'heatmap',
              name: valueLabel,
              data: rows.map(({ value }, index) => [index, 0, value]),
              borderWidth: 2,
              borderColor: surface,
            },
          ]
        : ([
            {
              type: seriesType,
              name: valueLabel,
              color,
              data: rows.map(({ label, value }, index) => ({
                name: label,
                y: value,
                color:
                  chart === 'pie' || chart === 'donut'
                    ? categoryColors[index % categoryColors.length]
                    : undefined,
              })),
            },
          ] as Highcharts.SeriesOptionsType[]),
  };
  if (chart === 'area' && options.plotOptions?.series) {
    options.chart = { ...options.chart, type: 'area' };
    options.series = [
      {
        type: 'area',
        name: valueLabel,
        color,
        fillOpacity: 0.25,
        data: rows.map(({ value }) => value),
      },
    ];
  }
  return (
    <div className="nb-workbook-result">
      {chart === 'pie' && rows.length > 5 && (
        <p className="nb-workbook-result-actions" role="status">
          {t('pieCategoryGuidance')}
        </p>
      )}
      <div className="nb-workbook-result-actions">
        <Button
          variant="ghost"
          size="auto"
          type="button"
          onClick={() => setShowData((value) => !value)}
        >
          {showData ? (
            <ChartNoAxesCombined size={14} aria-hidden />
          ) : (
            <Table2 size={14} aria-hidden />
          )}
          {t(showData ? 'viewChart' : 'viewData')}
        </Button>
      </div>
      {showData ? (
        dataTable
      ) : (
        <div
          className="nb-workbook-chart"
          role="img"
          aria-label={chartLabel}
          aria-describedby={sheet.showLegend && chart === 'pie' ? legendId : undefined}
        >
          {chart === 'pie' && sheet.showLegend && (
            <span id={legendId} className="sr-only">
              {rows.map((row) => row.label).join(', ')}
            </span>
          )}
          <Chart options={options} />
        </div>
      )}
    </div>
  );
};
