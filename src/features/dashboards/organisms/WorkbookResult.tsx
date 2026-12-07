import { Chart } from '@highcharts/react';
import { useQuery } from '@tanstack/react-query';
import { ChartNoAxesCombined, Table2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  getSemanticModelTables,
  querySemanticModel,
  semanticCatalogTable,
  semanticFieldName,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  isDateColumn,
  isNumericColumn,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { getMartColumns, queryKpi, type KpiQuery } from '@/features/kpis/api/kpi-api';
import { formatExactValue } from '@/shared/lib/format-exact-value';
import { Button } from '@/shared/ui/atoms/button/button';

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
    ({ name, type }) => name === normalizeField(sheet.measure) && isNumericColumn(type),
  );
  const missingFilterColumn = sheet.filters.some(
    (filter) => !table?.columns.some(({ name }) => name === normalizeField(filter.column)),
  );
  const dateDimension = Boolean(dimension && isDateColumn(dimension.type));
  const request: KpiQuery | null =
    table &&
    (dimension || measure) &&
    (!sheet.dimension || dimension) &&
    (!sheet.measure || measure) &&
    !missingFilterColumn
      ? {
          table_name: table.name,
          dimension: dimension?.name ?? '',
          ...(dateDimension ? { dimension_granularity: sheet.dimensionGranularity } : {}),
          ...(measure ? { measure: measure.name } : {}),
          aggregation: measure ? sheet.aggregation : 'count',
          limit: 100,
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
              dimensionGranularity: dateDimension ? sheet.dimensionGranularity : undefined,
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
  const chart = sheet.chart === 'automatic' ? (dateDimension ? 'line' : 'bar') : sheet.chart;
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
  if (!rows.length) {
    return (
      <div className="nb-workbook-empty" role="status">
        <ChartNoAxesCombined aria-hidden size={22} />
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
    chart === 'pie' &&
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
  const chartLabel = sheet.widgetTitle.trim() || sheet.name || t('value');
  const categoryTitle = sheet.xAxisTitle.trim() || dimension?.name || '';
  const measureTitle = sheet.yAxisTitle.trim() || valueLabel;
  const styles = getComputedStyle(document.body);
  const muted = styles.getPropertyValue('--chart-muted').trim() || '#64748b';
  const border = styles.getPropertyValue('--chart-border').trim() || '#e2e8f0';
  const surface = styles.getPropertyValue('--chart-surface').trim() || '#fff';
  const grid = styles.getPropertyValue('--chart-grid').trim() || '#e2e8f0';
  const horizontal = sheet.transposed;
  const seriesType =
    chart === 'pie'
      ? 'pie'
      : chart === 'bar'
        ? horizontal
          ? 'bar'
          : 'column'
        : chart === 'square' || chart === 'circle' || chart === 'shape'
          ? 'scatter'
          : 'line';
  const categoryColors = [color, '#0f8b8d', '#e79b33', '#7c62c4', '#d86774', '#50a779', '#5686c5'];
  const options: Highcharts.Options = {
    chart: {
      type: seriesType,
      inverted: horizontal && seriesType === 'line',
      backgroundColor: 'transparent',
      height: 320,
      style: { fontFamily: 'inherit' },
    },
    title: { text: '' },
    credits: { enabled: false },
    accessibility: { enabled: true, description: chartLabel },
    colors: categoryColors,
    legend: { enabled: chart === 'pie' && sheet.showLegend, itemStyle: { color: muted } },
    xAxis: {
      categories: rows.map(({ label }) => label),
      visible: sheet.showXAxis && chart !== 'pie',
      title: { text: horizontal ? measureTitle : categoryTitle, style: { color: muted } },
      lineColor: border,
      labels: { style: { color: muted }, autoRotation: [0] },
    },
    yAxis: {
      visible: sheet.showYAxis && chart !== 'pie',
      title: { text: horizontal ? categoryTitle : measureTitle, style: { color: muted } },
      gridLineWidth: sheet.showGrid ? 1 : 0,
      gridLineColor: grid,
      labels: {
        style: { color: muted },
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
      borderColor: border,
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
      column: { color, borderRadius: sheet.barRadius, maxPointWidth: 42 },
      bar: { color, borderRadius: sheet.barRadius, maxPointWidth: 42 },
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
      pie: { innerSize: 0, borderColor: surface, borderWidth: 2 },
    },
    series: [
      {
        type: seriesType,
        name: valueLabel,
        color,
        data: rows.map(({ label, value }, index) => ({
          name: label,
          y: value,
          color: chart === 'pie' ? categoryColors[index % categoryColors.length] : undefined,
        })),
      },
    ] as Highcharts.SeriesOptionsType[],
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
      <div className="nb-workbook-result-actions">
        {!showData && sheet.showLegend && chart !== 'pie' && (
          <div id={legendId} className="nb-workbook-chart-legend">
            <span
              className="nb-workbook-chart-swatch"
              aria-hidden="true"
              style={{ backgroundColor: color }}
            />
            <bdi>{valueLabel}</bdi>
          </div>
        )}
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
          aria-describedby={sheet.showLegend ? legendId : undefined}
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
