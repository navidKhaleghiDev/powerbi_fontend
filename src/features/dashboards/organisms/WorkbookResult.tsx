import 'chart.js/auto';
import { useQuery } from '@tanstack/react-query';
import { ChartNoAxesCombined, Table2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { useLocale, useTranslations } from 'use-intl';

import {
  isDateColumn,
  isNumericColumn,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { getMartColumns, queryKpi, type KpiQuery } from '@/features/kpis/api/kpi-api';
import { formatExactValue } from '@/shared/lib/format-exact-value';
import { Button } from '@/shared/ui/atoms/button/button';

import type { Plugin } from 'chart.js';

const pointStyles = { circle: 'circle', square: 'rect', shape: 'triangle' } as const;

export const WorkbookResult = ({
  sheet,
  sharedFilter,
  onSelectValue,
  refreshSeconds = 0,
}: {
  sheet: Sheet;
  sharedFilter?: { column: string; value?: string; from?: string; to?: string };
  onSelectValue?: (column: string, value: string) => void;
  refreshSeconds?: number;
}) => {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const { signedIn, catalog } = useWorkbookCatalog({ enabled: Boolean(sheet.table) });
  const [showData, setShowData] = useState(false);
  const legendId = useId();
  const martTable = useQuery({
    queryKey: ['workbook-mart-columns', sheet.table],
    queryFn: ({ signal }) => getMartColumns(sheet.table, signal),
    enabled:
      signedIn &&
      Boolean(sheet.table) &&
      Boolean(catalog.data) &&
      !catalog.data?.some(({ name }) => name === sheet.table),
    retry: false,
  });
  const table = signedIn
    ? (catalog.data?.find(({ name }) => name === sheet.table) ?? martTable.data)
    : undefined;
  const dimension = table?.columns.find(({ name }) => name === sheet.dimension);
  const measure = table?.columns.find(
    ({ name, type }) => name === sheet.measure && isNumericColumn(type),
  );
  const applicableFilter =
    sharedFilter &&
    table?.columns.some(
      ({ name, type }) =>
        name === sharedFilter.column && (sharedFilter.value !== undefined || isDateColumn(type)),
    )
      ? sharedFilter
      : null;
  const missingFilterColumn = sheet.filters.some(
    (filter) => !table?.columns.some(({ name }) => name === filter.column),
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
          filters: [
            ...sheet.filters.filter(({ column }) => column !== applicableFilter?.column),
            ...(applicableFilter?.value
              ? [
                  {
                    column: applicableFilter.column,
                    operator: 'eq' as const,
                    value: applicableFilter.value,
                  },
                ]
              : []),
            ...(applicableFilter?.from
              ? [
                  {
                    column: applicableFilter.column,
                    operator: 'gte' as const,
                    value: applicableFilter.from,
                  },
                ]
              : []),
            ...(applicableFilter?.to
              ? [
                  {
                    column: applicableFilter.column,
                    operator: 'lte' as const,
                    value: applicableFilter.to,
                  },
                ]
              : []),
          ],
        }
      : null;
  const result = useQuery({
    queryKey: ['workbook-result', request],
    queryFn: ({ signal }) => {
      if (!request) throw new Error('Missing worksheet query');
      return queryKpi(request, signal);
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
            <tr key={label} onClick={() => dimension && onSelectValue?.(dimension.name, label)}>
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
  const marker =
    chart === 'square' || chart === 'circle' || chart === 'shape' ? pointStyles[chart] : undefined;
  const { color } = sheet;
  const valueLabels: Plugin<'bar' | 'line'> = {
    id: 'workbookValueLabels',
    afterDatasetsDraw(chartInstance) {
      const context = chartInstance.ctx;
      const styles = getComputedStyle(document.body);
      context.save();
      context.fillStyle = styles.getPropertyValue('--chart-foreground').trim() || 'currentColor';
      context.font = `11px ${styles.fontFamily || 'sans-serif'}`;
      context.textAlign = chartInstance.options.indexAxis === 'y' ? 'left' : 'center';
      context.textBaseline = 'middle';
      chartInstance.data.datasets.forEach((dataset, datasetIndex) => {
        const elements = chartInstance.getDatasetMeta(datasetIndex).data;
        elements.forEach((element, index) => {
          const { x, y } = element.getProps(['x', 'y'], true) as { x: number; y: number };
          const value = dataset.data[index];
          if (typeof value !== 'number' && typeof value !== 'string') return;
          const offset = chartInstance.options.indexAxis === 'y' ? 8 : -9;
          context.fillText(
            formatExactValue(value, locale),
            x + (chartInstance.options.indexAxis === 'y' ? offset : 0),
            y + (chartInstance.options.indexAxis === 'y' ? 0 : offset),
          );
        });
      });
      context.restore();
    },
  };
  const data = {
    labels: rows.map(({ label }) => label),
    datasets: [
      {
        label: valueLabel,
        data: rows.map((row) => row.value),
        backgroundColor: chart === 'area' ? `color-mix(in srgb, ${color} 25%, transparent)` : color,
        borderColor: color,
        borderRadius: sheet.barRadius,
        borderWidth: chart === 'line' || chart === 'area' ? sheet.lineWidth : 0,
        fill: chart === 'area' ? ('origin' as const) : (false as const),
        showLine: !marker,
        pointStyle: marker,
        pointRadius: sheet.pointRadius,
        pointHoverRadius: 5,
        pointHitRadius: 12,
        tension: sheet.lineTension,
      },
    ],
  };
  const indexAxis = sheet.transposed ? ('y' as const) : ('x' as const);
  const categoryTitle = sheet.xAxisTitle.trim() || dimension?.name || '';
  const measureTitle = sheet.yAxisTitle.trim() || valueLabel;
  const horizontalTitle = indexAxis === 'y' ? measureTitle : categoryTitle;
  const verticalTitle = indexAxis === 'y' ? categoryTitle : measureTitle;
  const chartStyles = getComputedStyle(document.body);
  const baseOptions = {
    locale,
    responsive: true,
    maintainAspectRatio: false,
    onClick: (_event: unknown, elements: { index: number }[]) => {
      const index = elements[0]?.index;
      if (dimension && index !== undefined) onSelectValue?.(dimension.name, rows[index].label);
    },
    animation: { duration: 350, easing: 'easeOutQuart' as const },
    plugins: {
      legend: {
        display: chart === 'pie' && sheet.showLegend,
        position: 'bottom' as const,
        rtl: locale === 'fa',
        labels: {
          color: chartStyles.getPropertyValue('--nb-text').trim() || '#202d42',
          boxWidth: 12,
          boxHeight: 12,
          padding: 12,
        },
      },
      tooltip: {
        enabled: sheet.showTooltip,
        rtl: locale === 'fa',
        textDirection: locale === 'fa' ? ('rtl' as const) : ('ltr' as const),
        backgroundColor: chartStyles.getPropertyValue('--chart-tooltip').trim(),
        titleColor: chartStyles.getPropertyValue('--chart-foreground').trim(),
        bodyColor: chartStyles.getPropertyValue('--chart-foreground').trim(),
        borderColor: chartStyles.getPropertyValue('--chart-border').trim(),
        borderWidth: 1,
        padding: 10,
        cornerRadius: 6,
        displayColors: true,
        usePointStyle: true,
      },
    },
  };
  const categoryScale = {
    display: sheet.showXAxis,
    grid: { display: false },
    border: { color: chartStyles.getPropertyValue('--chart-border').trim() },
    ticks: {
      color: chartStyles.getPropertyValue('--chart-muted').trim(),
      maxRotation: 0,
      autoSkip: true,
      maxTicksLimit: 8,
    },
    title: {
      display: Boolean(horizontalTitle),
      text: horizontalTitle,
      color: chartStyles.getPropertyValue('--chart-muted').trim(),
    },
  };
  const valueScale = {
    display: sheet.showYAxis,
    beginAtZero: true,
    border: { display: false },
    grid: {
      display: sheet.showGrid,
      color: chartStyles.getPropertyValue('--chart-grid').trim(),
    },
    ticks: {
      color: chartStyles.getPropertyValue('--chart-muted').trim(),
      maxTicksLimit: 5,
      callback: (tick: string | number) =>
        new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
          Number(tick),
        ),
    },
    title: {
      display: true,
      text: verticalTitle,
      color: chartStyles.getPropertyValue('--chart-muted').trim(),
    },
  };
  const options = {
    ...baseOptions,
    indexAxis,
    scales:
      indexAxis === 'y' ? { x: valueScale, y: categoryScale } : { x: categoryScale, y: valueScale },
  };
  const chartLabel = sheet.widgetTitle.trim() || sheet.name || t('value');
  const pieData = {
    labels: data.labels,
    datasets: [
      {
        label: valueLabel,
        data: rows.map(({ value }) => value),
        backgroundColor: rows.map((_, index) =>
          index === 0
            ? color
            : ['#0f8b8d', '#e79b33', '#7c62c4', '#d86774', '#50a779', '#5686c5'][(index - 1) % 6],
        ),
        borderColor: chartStyles.getPropertyValue('--chart-surface').trim(),
        borderWidth: 2,
      },
    ],
  };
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
        <div className="nb-workbook-chart">
          {chart === 'pie' && sheet.showLegend && (
            <span id={legendId} className="sr-only">
              {rows.map((row) => row.label).join(', ')}
            </span>
          )}
          {chart === 'pie' ? (
            <Pie
              role="img"
              aria-label={chartLabel}
              aria-describedby={sheet.showLegend ? legendId : undefined}
              data={pieData}
              options={baseOptions}
            />
          ) : chart === 'bar' ? (
            <Bar
              role="img"
              aria-label={chartLabel}
              aria-describedby={sheet.showLegend ? legendId : undefined}
              plugins={sheet.showValues ? [valueLabels] : []}
              data={data}
              options={options}
            />
          ) : (
            <Line
              role="img"
              aria-label={chartLabel}
              aria-describedby={sheet.showLegend ? legendId : undefined}
              plugins={sheet.showValues ? [valueLabels] : []}
              data={data}
              options={options}
            />
          )}
        </div>
      )}
    </div>
  );
};
