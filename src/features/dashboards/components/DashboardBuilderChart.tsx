import { MoveDiagonal2, Pencil, X } from 'lucide-react';
import { memo, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { toChartSheet } from '@/features/charts/lib/chart-mapping';
import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { Button } from '@/shared/ui/atoms/button/button';

import { useGetBuilderChartResult } from '../api/dashboard-builder-api';

import type { DashboardWidgetEdit, DashboardWidgetSize } from '../lib/dashboard-builder';
import type {
  KpiChart,
  KpiChartFilterSelection,
  KpiOrderDirection,
  KpiResult,
} from '@/features/kpis/api/kpi-api';

const BuilderChartResult = memo(WorkbookResult);

interface DashboardBuilderChartProps {
  chartId: number;
  chart: KpiChart | undefined;
  result: KpiResult | undefined;
  error: Error | null;
  edit: DashboardWidgetEdit | undefined;
  size: DashboardWidgetSize | undefined;
  isEditing: boolean;
  layoutControls?: ReactNode;
  filterSelections: KpiChartFilterSelection[];
  orderDirection: KpiOrderDirection | undefined;
  onEdit: (id: number) => void;
  onRemove: (id: number) => void;
  onResize: (id: number, size: DashboardWidgetSize) => void;
  onOrderChange: (id: number, direction: KpiOrderDirection) => void;
}

function DashboardBuilderChartContent({
  chartId,
  chart,
  result,
  error,
  edit,
  size,
  isEditing,
  layoutControls,
  filterSelections,
  orderDirection,
  onEdit,
  onRemove,
  onResize,
  onOrderChange,
}: DashboardBuilderChartProps) {
  const widgetResizeStart = useRef<{
    chartId: number;
    clientX: number;
    clientY: number;
    width: number;
    height: number;
    columnWidth: number;
  } | null>(null);
  const changeOrder = useCallback(
    (direction: KpiOrderDirection) => onOrderChange(chartId, direction),
    [chartId, onOrderChange],
  );
  const sheet = useMemo(() => {
    if (!chart) return undefined;
    const chartType = edit?.type ?? chart.info?.chart_type ?? chart.info?.type ?? 'bar';
    return {
      ...toChartSheet(chart, `builder-chart-${chart.id}`),
      ...(edit?.type && chartType !== (chart.info?.chart_type ?? chart.info?.type ?? 'bar')
        ? { chart: chartType === 'number' ? ('text' as const) : chartType }
        : {}),
      widgetTitle: edit?.title ?? chart.title,
    };
  }, [chart, edit]);
  const locale = useLocale();
  const builder = useTranslations('dashboardBuilder');
  const kpi = useTranslations('kpis');
  const filtered = useGetBuilderChartResult(chartId, chart, filterSelections, orderDirection);
  const visibleResult = filtered.data?.query ?? result;
  const chartTitle = edit?.title ?? chart?.title ?? '';
  const widgetWidth = size?.width ?? 4;
  const widgetHeight = size?.height ?? 1;
  if (!chart || !visibleResult || !sheet) {
    return (
      <article
        className="relative flex min-h-55 min-w-0 flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-[#b4c1d1] bg-white p-3 text-[#64748b] [@media(max-width:520px)]:col-span-full!"
        style={{
          gridColumn: `span ${widgetWidth}`,
          gridRow: `span ${widgetHeight}`,
        }}
      >
        {layoutControls ? <div className="absolute end-2 top-2">{layoutControls}</div> : null}
        {error ? (
          <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
            {error.message}
          </p>
        ) : (
          <p role="status">{kpi('loading')}</p>
        )}
      </article>
    );
  }

  return (
    <article
      className="relative flex min-h-55 min-w-0 flex-col overflow-hidden rounded-md border border-dashed border-[#b4c1d1] bg-white [@media(max-width:520px)]:col-span-full!"
      style={{
        gridColumn: `span ${widgetWidth}`,
        gridRow: `span ${widgetHeight}`,
      }}
    >
      <header className="flex min-h-[53px] items-center justify-between gap-1.5 bg-white px-2.5 py-1.5 [&_h3]:m-0 [&_h3]:truncate [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#111827]">
        <div className="min-w-0 flex-1">
          <h3>{chartTitle}</h3>
        </div>
        <div className="flex flex-none items-center gap-1">
          {layoutControls}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={builder('editWidget', { name: chartTitle })}
            onClick={() => onEdit(chart.id)}
          >
            <Pencil size={15} aria-hidden />
          </Button>
          <button
            type="button"
            className="absolute end-1.5 bottom-1.5 z-1 grid size-7 cursor-nwse-resize touch-none place-items-center rounded-[5px] border border-[#dbe3ee] bg-white text-[#64748b] hover:border-[#93c5fd] hover:text-[#2647b1] focus-visible:border-[#93c5fd] focus-visible:text-[#2647b1] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2453cf]"
            hidden={!isEditing}
            aria-label={builder('resizeWidget', { name: chartTitle })}
            onKeyDown={(event) => {
              const horizontal =
                event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              const vertical = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
              if (!horizontal && !vertical) return;
              event.preventDefault();
              onResize(chart.id, {
                width: Math.min(
                  4,
                  Math.max(1, widgetWidth + horizontal * (locale === 'fa' ? -1 : 1)),
                ),
                height: Math.min(4, Math.max(1, widgetHeight + vertical)),
              });
            }}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              widgetResizeStart.current = {
                chartId: chart.id,
                clientX: event.clientX,
                clientY: event.clientY,
                width: widgetWidth,
                height: widgetHeight,
                columnWidth:
                  (event.currentTarget.closest('article')?.parentElement?.clientWidth ?? 400) / 4,
              };
            }}
            onPointerMove={(event) => {
              const start = widgetResizeStart.current;
              if (!start || start.chartId !== chart.id) return;
              const deltaX = (event.clientX - start.clientX) * (locale === 'fa' ? -1 : 1);
              const deltaY = event.clientY - start.clientY;
              const width = Math.min(
                4,
                Math.max(1, start.width + Math.round(deltaX / start.columnWidth)),
              );
              const height = Math.min(4, Math.max(1, start.height + Math.round(deltaY / 232)));
              if (widgetWidth !== width || widgetHeight !== height) {
                onResize(chart.id, { width, height });
              }
            }}
            onPointerUp={() => {
              widgetResizeStart.current = null;
            }}
            onPointerCancel={() => {
              widgetResizeStart.current = null;
            }}
          >
            <MoveDiagonal2 size={15} aria-hidden />
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={builder('removeChart', { name: chartTitle })}
            onClick={() => onRemove(chart.id)}
          >
            <X size={15} aria-hidden />
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 min-w-0 flex-1 overflow-auto px-3 pt-2 pb-3">
        {filtered.isError && <p role="alert">{filtered.error.message}</p>}
        <BuilderChartResult
          sheet={sheet}
          queryResult={visibleResult}
          orderDirection={orderDirection ?? 'asc'}
          onOrderDirectionChange={changeOrder}
          dashboard
        />
      </div>
    </article>
  );
}

export const DashboardBuilderChart = memo(DashboardBuilderChartContent);
