import { CircleMinus, Funnel } from 'lucide-react';
import { memo, useMemo } from 'react';
import { useTranslations } from 'use-intl';

import { toChartSheet } from '@/features/charts/lib/chart-mapping';
import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

import { useGetBuilderChartResult } from '../api/dashboard-builder-api';

import type { DashboardWidgetEdit } from '../lib/dashboard-builder';
import type { KpiChart, KpiChartFilterSelection, KpiResult } from '@/features/kpis/api/kpi-api';

const BuilderChartResult = memo(WorkbookResult);

interface PropsType {
  chartId: number;
  chart: KpiChart | undefined;
  result: KpiResult | undefined;
  error: Error | null;
  edit: DashboardWidgetEdit | undefined;
  filterSelections: KpiChartFilterSelection[];
  onFilter: (id: number) => void;
  onRemove: (id: number) => void;
}

function DashboardBuilderChartContent({
  chartId,
  chart,
  result,
  error,
  edit,
  filterSelections,
  onFilter,
  onRemove,
}: PropsType) {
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
  const builder = useTranslations('dashboardBuilder');
  const filtered = useGetBuilderChartResult(chartId, chart, filterSelections, undefined);
  const visibleResult = filtered.data?.query ?? result;
  const chartTitle = edit?.title ?? chart?.title ?? '';
  const chartSubtitle = sheet?.yAxisTitle.trim() || chart?.description?.trim();
  if (!chart || !visibleResult || !sheet) {
    return (
      <article className="relative flex min-h-55 min-w-0 flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-[#b4c1d1] bg-white p-3 text-[#64748b] [@media(max-width:520px)]:col-span-full!">
        {error ? (
          <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
            {error.message}
            <Button type="button" variant="outline" onClick={() => onRemove(chartId)}>
              {builder('removeItem')}
            </Button>
          </p>
        ) : (
          <div className="w-full [&>div]:grid-cols-1">
            <LoadingSkeleton isPending count={1} />
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="relative flex min-h-55 min-w-0 flex-col overflow-hidden rounded-md border border-dashed border-[#b4c1d1] bg-white [@media(max-width:520px)]:col-span-full!">
      <header className="flex min-h-16 items-center justify-between gap-3 bg-surface-default px-4 py-3 text-text-primary">
        <div className="grid min-w-0 flex-1 gap-1">
          <h3 className="m-0 truncate text-base leading-snug font-semibold" title={chartTitle}>
            {chartTitle}
          </h3>
          {chartSubtitle && (
            <p
              className="m-0 truncate text-xs leading-snug text-text-tertiary"
              title={chartSubtitle}
            >
              {chartSubtitle}
            </p>
          )}
        </div>
        <div className="flex flex-none items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={builder('filterWidget', { name: chartTitle })}
            title={builder('filterWidget', { name: chartTitle })}
            className="text-text-secondary hover:bg-surface-neutral-hover hover:text-text-primary"
            onClick={() => onFilter(chart.id)}
          >
            <Funnel className="size-5" strokeWidth={1.5} aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={builder('removeChart', { name: chartTitle })}
            title={builder('removeChart', { name: chartTitle })}
            className="text-text-secondary hover:bg-surface-neutral-hover hover:text-text-primary"
            onClick={() => onRemove(chart.id)}
          >
            <CircleMinus className="size-5" strokeWidth={1.5} aria-hidden />
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 min-w-0 flex-1 overflow-auto px-3 pt-2 pb-3">
        {filtered.isError && <p role="alert">{filtered.error.message}</p>}
        {filtered.isFetching ? (
          <div className="w-full [&>div]:grid-cols-1">
            <LoadingSkeleton isPending count={1} />
          </div>
        ) : (
          <BuilderChartResult sheet={sheet} queryResult={visibleResult} dashboard />
        )}
      </div>
    </article>
  );
}

export const DashboardBuilderChart = memo(DashboardBuilderChartContent);
