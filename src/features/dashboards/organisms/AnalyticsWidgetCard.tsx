import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Copy,
  Download,
  FileText,
  GripVertical,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useId, useState, type CSSProperties } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { ChartSortControl } from '@/features/charts/components/ChartSortControl';
import { loadSampleAnalytics } from '@/features/dashboards/lib/dashboard-demo';
import { AnalyticsRecords } from '@/features/dashboards/organisms/AnalyticsRecords';
import {
  resolveMetric,
  type AnalyticsFilters,
  type Dataset,
} from '@/features/datasets/api/analytics';
import {
  getKpiChart,
  queryKpi,
  type KpiChartFilter,
  type KpiChartFilterSelection,
  type KpiOrderDirection,
} from '@/features/kpis/api/kpi-api';
import { KEY_KPI_CHART } from '@/features/kpis/api/query-keys';
import { ChartFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { KpiResultView } from '@/features/kpis/organisms/KpiResultView';
import { AppDialog } from '@/shared/components/molecules/app-dialog';
import { formatSolarPeriod } from '@/shared/lib/solar-calendar';
import { Button } from '@/shared/ui/atoms/button/button';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { DialogTitle } from '@/shared/ui/molecules/dialog/dialog';
import { ActionMenu, ActionMenuItem } from '@/shared/ui/molecules/dropdown-menu/dropdown-menu';

import type { DashboardWidget } from '@/features/dashboards/lib/dashboard';

const WarehouseChart = lazy(() =>
  import('@/shared/components/organisms/WarehouseChart').then((module) => ({
    default: module.WarehouseChart,
  })),
);
interface AnalyticsWidgetCardProps {
  widget: DashboardWidget;
  datasets: Dataset[];
  filters: AnalyticsFilters;
  onEdit: () => void;
  onRemove: () => void;
  onDelete: () => void;
  chartFilters: KpiChartFilter[];
  sharedSelections: KpiChartFilterSelection[];
  onSharedSelectionsChange: (selections: KpiChartFilterSelection[]) => void;
  onDuplicate: () => void;
}

export function AnalyticsWidgetCard({
  widget,
  datasets,
  filters,
  onEdit,
  onRemove,
  onDelete,
  chartFilters,
  sharedSelections,
  onSharedSelectionsChange,
  onDuplicate,
}: AnalyticsWidgetCardProps) {
  const t = useTranslations('analytics');
  const m = useTranslations('chartManagement');
  const trendGradientId = useId();
  const locale = useLocale();
  const [records, setRecords] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [orderDirection, setOrderDirection] = useState<KpiOrderDirection>('asc');
  const filterIds = new Set(chartFilters.map((filter) => filter.id));
  const selections = sharedSelections.filter((item) => filterIds.has(item.filter_id));
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    transform,
    isDragging,
  } = useDraggable({ id: widget.id });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: widget.id });
  const setNodeRef = useCallback(
    (node: HTMLElement | null) => {
      setDragRef(node);
      setDropRef(node);
    },
    [setDragRef, setDropRef],
  );
  const selected = resolveMetric(datasets, widget.query?.measures?.[0] ?? '');
  const dimensions = widget.query?.dimensions ?? [];
  const result = useQuery({
    queryKey: [
      'dashboard-widget',
      'live',
      selected?.dataset.slug,
      selected?.dataset.revision,
      selected?.metric.key,
      dimensions,
      filters,
    ],
    queryFn: ({ signal }) => {
      if (!selected) throw new Error(t('unavailable'));
      return loadSampleAnalytics(selected.dataset, selected.metric, dimensions, filters, signal);
    },
    enabled: !!selected,
    retry: false,
    staleTime: 60_000,
  });
  const trendDimension = ['month', 'day', 'year'].find((field) =>
    selected?.metric.dimensions.includes(field),
  );
  const trend = useQuery({
    queryKey: [
      'dashboard-widget',
      'live',
      selected?.dataset.slug,
      selected?.dataset.revision,
      selected?.metric.key,
      [trendDimension],
      filters,
    ],
    queryFn: ({ signal }) => {
      if (!selected || !trendDimension) throw new Error(t('unavailable'));
      return loadSampleAnalytics(
        selected.dataset,
        selected.metric,
        [trendDimension],
        filters,
        signal,
      );
    },
    enabled: widget.visual === 'card' && !!selected && !!trendDimension,
    retry: false,
    staleTime: 60_000,
  });
  const kpi = useQuery({
    queryKey: ['dashboard-widget', 'kpi-draft', widget.kpiQuery, orderDirection],
    queryFn: ({ signal }) => {
      if (!widget.kpiQuery) throw new Error(t('unavailable'));
      return queryKpi({ ...widget.kpiQuery, order_direction: orderDirection }, signal);
    },
    enabled: !!widget.kpiQuery && widget.savedWidgetId === undefined,
    retry: false,
    staleTime: 60_000,
  });
  const detail = useQuery({
    queryKey: [...KEY_KPI_CHART, widget.savedWidgetId, selections, orderDirection],
    queryFn: ({ signal }) =>
      getKpiChart(widget.savedWidgetId ?? 0, signal, selections, orderDirection),
    enabled: widget.savedWidgetId !== undefined,
    retry: false,
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });
  const kpiResult = widget.savedWidgetId !== undefined ? detail.data?.query : kpi.data;
  const kpiError = widget.savedWidgetId !== undefined ? detail.error : kpi.error;
  const kpiPending = widget.savedWidgetId !== undefined ? detail.isPending : kpi.isPending;
  const kpiFetching = widget.savedWidgetId !== undefined ? detail.isFetching : kpi.isFetching;
  const data = result.data;
  const measure = widget.query?.measures?.[0] ?? '';
  const format = (value: string | number | null | undefined, key?: string) => {
    if (value == null) return '—';
    if (key && ['day', 'month', 'year'].includes(key) && filters.calendar === 'persian')
      return formatSolarPeriod(String(value), key, locale);
    // Decimal strings stay exact; do not round them through a JS number conversion.
    if (typeof value === 'number')
      return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
    return String(value);
  };
  const chartRows = (data?.rows ?? []).map((row) => {
    const value = row[measure] == null ? NaN : Number(row[measure]);
    return {
      label: dimensions.map((key) => format(row[key], key)).join(' / '),
      value: Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER ? value : null,
    };
  });
  const trendRows = (trend.data?.rows ?? []).map((row) => {
    const value = row[measure] == null ? NaN : Number(row[measure]);
    return {
      period: trendDimension ? format(row[trendDimension], trendDimension) : '',
      value: Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER ? value : null,
    };
  });
  const trendValues = trendRows.flatMap((row) => (row.value === null ? [] : [row.value]));
  const trendMin = Math.min(...trendValues);
  const trendMax = Math.max(...trendValues);
  const trendPoints = trendRows.map((row, index) => ({
    ...row,
    x: trendRows.length === 1 ? 90 : 8 + (index / (trendRows.length - 1)) * 164,
    y:
      row.value === null || trendMax === trendMin
        ? 40
        : 70 - ((row.value - trendMin) / (trendMax - trendMin)) * 60,
  }));
  const trendSegments: (typeof trendPoints)[] = [];
  for (const point of trendPoints) {
    if (point.value === null) {
      if (trendSegments.at(-1)?.length) trendSegments.push([]);
    } else {
      if (!trendSegments.length) trendSegments.push([]);
      trendSegments.at(-1)?.push(point);
    }
  }
  const trendPath = trendSegments
    .map((segment) =>
      segment.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' '),
    )
    .join(' ');
  const trendArea = trendSegments
    .filter((segment) => segment.length > 1)
    .map((segment) => {
      const firstPoint = segment[0];
      const lastPoint = segment.at(-1);
      return `M ${firstPoint?.x} 78 ${segment.map((point) => `L ${point.x} ${point.y}`).join(' ')} L ${lastPoint?.x} 78 Z`;
    })
    .join(' ');
  const lastTrendPoint = trendPoints.findLast((point) => point.value !== null);
  const download = () => {
    if (!data) return;
    const cell = (value: string | number | null | undefined) => {
      const text = String(value ?? '');
      return `"${(/^[\s]*[-=+@]/u.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
    };
    const csv = [
      data.columns.map((c) => cell(c.key)).join(','),
      ...data.rows.map((row) => data.columns.map((c) => cell(row[c.key])).join(',')),
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dashboard-data.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const refreshing = widget.kpiQuery ? kpiFetching : result.isFetching || trend.isFetching;
  return (
    <article
      ref={setNodeRef}
      data-dragging={isDragging || undefined}
      data-drop-target={(isOver && !isDragging) || undefined}
      data-table-width={widget.visual === 'table' ? (widget.tableWidth ?? 'full') : undefined}
      data-widget-source={widget.kpiQuery ? 'kpi' : undefined}
      className={`bi-widget analytics-widget bi-widget-${widget.size} bi-widget-visual-${widget.visual}`}
      style={
        {
          '--widget-accent': widget.chartColor ?? '#5279fa',
          ...(transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : {}),
        } as CSSProperties
      }
    >
      <header className="bi-widget-heading flex justify-between gap-1.5 px-2.5 pt-3 pb-1.75">
        <Button
          {...attributes}
          {...listeners}
          variant="ghost"
          size="icon-xs"
          className="analytics-widget-drag"
          aria-label={t('dragWidget')}
        >
          <GripVertical aria-hidden="true" />
        </Button>
        <div className="analytics-widget-heading-text min-w-0 flex-1">
          <Typography as="h2" variant={null}>
            {widget.title || selected?.metric.title}
          </Typography>
          {!widget.kpiQuery && filters.from && filters.to && (
            <p
              className="[body.workspace-canvas_.analytics-widget_&]:mx-0 [body.workspace-canvas_.analytics-widget_&]:mt-1 [body.workspace-canvas_.analytics-widget_&]:mb-0 [body.workspace-canvas_.analytics-widget_&]:text-[10px] [body.workspace-canvas_.analytics-widget_&]:font-normal [body.workspace-canvas_.analytics-widget_&]:text-[#85858f]"
              dir="auto"
            >
              {filters.from} – {filters.to}
            </p>
          )}
        </div>
        <div className="bi-widget-actions flex shrink-0 items-start gap-0.5">
          {refreshing && (
            <span
              className="inline-flex size-7 items-center justify-center text-[color:var(--app-accent)] [&_svg]:size-3.5 [&_svg]:animate-[widget-refresh-spin_1s_linear_infinite] motion-reduce:[&_svg]:animate-none"
              role="status"
              aria-label={t('loading')}
            >
              <RefreshCw aria-hidden="true" />
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t('remove')}
            onClick={onRemove}
          >
            <Trash2 aria-hidden="true" />
          </Button>
          <ActionMenu label={t('actions')}>
            <ActionMenuItem onSelect={onEdit}>
              <Pencil aria-hidden="true" />
              {t('edit')}
            </ActionMenuItem>
            <ActionMenuItem onSelect={onDuplicate}>
              <Copy aria-hidden="true" />
              {t('duplicate')}
            </ActionMenuItem>
            <ActionMenuItem
              disabled={refreshing || (!selected && !widget.kpiQuery)}
              onSelect={() => {
                if (widget.kpiQuery) {
                  if (widget.savedWidgetId !== undefined) void detail.refetch();
                  else void kpi.refetch();
                  return;
                }
                void result.refetch();
                if (widget.visual === 'card' && trendDimension) void trend.refetch();
              }}
            >
              <RefreshCw aria-hidden="true" />
              {t('refresh')}
            </ActionMenuItem>
            {data && (
              <>
                <ActionMenuItem
                  onSelect={() => {
                    setRecords(true);
                    setRecordsOpen(true);
                  }}
                >
                  <FileText aria-hidden="true" />
                  {t('records')}
                </ActionMenuItem>
                <ActionMenuItem onSelect={download}>
                  <Download aria-hidden="true" />
                  {t('export')}
                </ActionMenuItem>
              </>
            )}
            {widget.savedWidgetId !== undefined && (
              <ActionMenuItem
                className="data-[slot=dropdown-menu-item]:text-red-400!"
                onSelect={onDelete}
              >
                <Trash2 aria-hidden="true" />
                {m('deleteChart')}
              </ActionMenuItem>
            )}
          </ActionMenu>
        </div>
        {widget.description && (
          <p className="mx-3.5 mt-0 mb-2 text-[11px] leading-[1.6] text-[color:var(--workspace-text-muted,#8d95a4)]">
            {widget.description}
          </p>
        )}
        {widget.visual === 'card' && (
          <span className="analytics-widget-metric-icon" aria-hidden="true">
            <Activity />
          </span>
        )}
      </header>
      <div
        className="bi-widget-content min-h-[190px] flex-1 overflow-auto px-3 py-2"
        aria-busy={refreshing}
      >
        {widget.kpiQuery ? (
          kpiError ? (
            <div className="bi-widget-state" role="alert">
              <p>{kpiError.message}</p>
              <Button
                onClick={() => {
                  if (widget.savedWidgetId !== undefined) void detail.refetch();
                  else void kpi.refetch();
                }}
              >
                {t('retry')}
              </Button>
            </div>
          ) : kpiPending ? (
            <p className="bi-widget-state" role="status">
              {t('loading')}
            </p>
          ) : (
            <>
              <ChartSortControl
                chartType={widget.visual}
                value={orderDirection}
                onChange={setOrderDirection}
              />
              <ChartFilterControls
                chartId={widget.savedWidgetId ?? 0}
                filters={detail.data?.chart.chart_filters ?? chartFilters}
                selections={selections}
                onChange={(next) =>
                  onSharedSelectionsChange([
                    ...sharedSelections.filter((item) => !filterIds.has(item.filter_id)),
                    ...next,
                  ])
                }
              />
              {kpiResult && (
                <KpiResultView
                  result={kpiResult}
                  title={widget.title}
                  kind={
                    widget.visual === 'card'
                      ? 'number'
                      : widget.visual === 'line' ||
                          widget.visual === 'pie' ||
                          widget.visual === 'table'
                        ? widget.visual
                        : 'bar'
                  }
                />
              )}
            </>
          )
        ) : !selected ? (
          <p className="bi-widget-state">{t('unavailable')}</p>
        ) : result.isError ? (
          <div className="bi-widget-state" role="alert">
            <p>{result.error.message}</p>
            <Button onClick={() => void result.refetch()}>{t('retry')}</Button>
          </div>
        ) : result.isPending ? (
          <p className="bi-widget-state" role="status">
            {t('loading')}
          </p>
        ) : !data?.rows.length ? (
          <p className="bi-widget-state">{t('empty')}</p>
        ) : widget.visual === 'card' ? (
          <div className="analytics-kpi-layout">
            <div className="kpi-reference-icon" aria-hidden="true">
              <Activity />
            </div>
            <div className="bi-kpi">
              <span className="kpi-reference-title">{widget.title || selected.metric.title}</span>
              <strong>{format(data.rows[0]?.[measure])}</strong>
              {selected.metric.aggregation !== 'count' && selected.dataset.unit && (
                <span className="analytics-kpi-unit">{selected.dataset.unit}</span>
              )}
            </div>
            <div className="analytics-kpi-trend">
              {trendDimension && !trend.isError && trendValues.length > 0 ? (
                <>
                  <svg
                    viewBox="0 0 180 80"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label={t('trendLabel', { period: t(trendDimension) })}
                  >
                    <title>{t('trendLabel', { period: t(trendDimension) })}</title>
                    <defs>
                      <linearGradient id={trendGradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.015" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 8 24 H 172 M 8 49 H 172 M 8 74 H 172"
                      className="stroke-current opacity-[0.09] [stroke-dasharray:2_5] [body.workspace-canvas_.analytics-widget_&]:stroke-white/5"
                    />
                    <path d={trendArea} fill={`url(#${trendGradientId})`} />
                    <path
                      d={trendPath}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {trendPoints
                      .filter((point) => point.value !== null)
                      .map((point) => (
                        <circle
                          key={point.period}
                          cx={point.x}
                          cy={point.y}
                          r="4"
                          className="opacity-0 transition-opacity duration-140 ease-[ease] hover:stroke-white hover:stroke-2 hover:opacity-100 motion-reduce:transition-none"
                          fill="currentColor"
                        >
                          <title>
                            {point.period}: {format(point.value)}
                          </title>
                        </circle>
                      ))}
                    {lastTrendPoint && (
                      <g aria-hidden="true">
                        <circle
                          cx={lastTrendPoint.x}
                          cy={lastTrendPoint.y}
                          r="8"
                          fill="currentColor"
                          opacity="0.12"
                        />
                        <circle
                          cx={lastTrendPoint.x}
                          cy={lastTrendPoint.y}
                          r="3.5"
                          fill="currentColor"
                          stroke="white"
                          strokeWidth="2"
                        />
                      </g>
                    )}
                  </svg>
                  <small>{t('trendLabel', { period: t(trendDimension) })}</small>
                  {trend.data?.meta.truncated && <small>{t('truncated')}</small>}
                </>
              ) : (
                <small role="status">
                  {trendDimension && trend.isPending ? t('loading') : t('trendUnavailable')}
                </small>
              )}
            </div>
          </div>
        ) : widget.visual === 'table' ? (
          <div className="bi-table-scroll max-h-85 overflow-auto [&_table]:w-full [&_table]:text-[11px] [&_td]:border-b [&_td]:border-[#ebebeb] [&_td]:p-2.5 [&_td]:text-start [&_th]:border-b [&_th]:border-[#ebebeb] [&_th]:bg-[#f5f7f5] [&_th]:p-2.5 [&_th]:text-start [&_th]:font-semibold">
            <table>
              <caption className="sr-only">{widget.title}</caption>
              <thead>
                <tr>
                  {data.columns.map((c) => (
                    <th scope="col" key={c.key}>
                      {c.key === measure ? selected.metric.title : c.key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={dimensions.map((d) => String(row[d])).join('|') || 'total'}>
                    {data.columns.map((c) => (
                      <td key={c.key}>{format(row[c.key], c.key)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : chartRows.some((r) => r.value !== null) ? (
          <Suspense fallback={<p>{t('loading')}</p>}>
            <WarehouseChart
              dashboard
              kind={widget.visual}
              title={widget.title}
              rows={chartRows}
              showValues={false}
              chartColor={widget.chartColor}
              categoryColors={widget.categoryColors}
            />
          </Suspense>
        ) : (
          <p>{t('precision')}</p>
        )}
        {data?.meta.truncated && <p role="status">{t('truncated')}</p>}
      </div>
      <AppDialog
        open={recordsOpen}
        className="bi-edit-dialog analytics-dialog"
        onClose={() => setRecordsOpen(false)}
        onAfterClose={() => setRecords(false)}
      >
        <header>
          <DialogTitle>{t('records')}</DialogTitle>
        </header>
        {records && selected && widget.visual !== 'pie' && (
          <AnalyticsRecords
            key={JSON.stringify([selected.dataset.slug, selected.metric.key, filters])}
            dataset={selected.dataset}
            metric={selected.metric}
            filters={filters}
          />
        )}
      </AppDialog>
    </article>
  );
}
