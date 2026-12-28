import { useTranslations } from 'use-intl';

import { DashboardIndicatorCard } from '@/features/kpis/components/DashboardIndicatorCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

import emptyChartIcon from '../assets/builder-empty-chart.svg';
import plusIcon from '../assets/builder-plus.svg';

import type { IndicatorDetailResponse } from '@/features/kpis/api/indicator-api';
import type { ReactNode } from 'react';

interface DashboardBuilderCanvasProps {
  indicators: { id: number; detail?: IndicatorDetailResponse; error?: Error | null }[];
  hasCharts: boolean;
  indicatorsPending?: boolean;
  chartsPending?: boolean;
  onAddIndicator: () => void;
  onAddChart: () => void;
  onRemoveIndicator: (id: number) => void;
  children: ReactNode;
}

const addButtonClassName =
  'min-h-10 gap-2 rounded border-border-info bg-surface-default px-5 text-sm text-text-info hover:bg-surface-info-subtle hover:text-text-info';

export function DashboardBuilderCanvas({
  indicators,
  hasCharts,
  indicatorsPending = false,
  chartsPending = false,
  onAddIndicator,
  onAddChart,
  onRemoveIndicator,
  children,
}: DashboardBuilderCanvasProps) {
  const builder = useTranslations('dashboardBuilder');

  return (
    <section
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto rounded border border-border-subtle bg-surface-muted p-4 [@media(max-width:720px)]:min-h-120"
      aria-label={builder('canvas')}
    >
      <section className="flex shrink-0 flex-col gap-2" aria-label={builder('keyIndicators')}>
        <h2 className="m-0 flex min-h-10 items-center text-base leading-snug font-semibold text-text-primary">
          {builder('keyIndicators')}
        </h2>
        {indicatorsPending ? (
          <LoadingSkeleton isPending count={3} />
        ) : indicators.length === 0 ? (
          <div className="flex min-h-18 flex-wrap items-center justify-between gap-2 rounded border border-dashed border-border-subtle bg-surface-default p-4 max-sm:flex-col max-sm:items-stretch">
            <p className="m-0 min-w-0 flex-1 text-sm leading-snug text-text-secondary">
              {builder('emptyIndicatorSection')}
            </p>
            <Button
              type="button"
              variant="outline"
              className={`${addButtonClassName} max-sm:self-start`}
              onClick={onAddIndicator}
            >
              <img src={plusIcon} alt="" aria-hidden width={18} height={18} />
              {builder('addIndicator')}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {indicators.map(({ id, detail, error }) => (
              <div key={id} className="min-w-0 flex-1 basis-full sm:basis-48">
                {detail ? (
                  <DashboardIndicatorCard detail={detail} onRemove={() => onRemoveIndicator(id)} />
                ) : error ? (
                  <p role="alert" className="m-0 text-sm text-text-secondary">
                    {builder('indicatorLoadError')}
                  </p>
                ) : (
                  <div className="[&>div]:grid-cols-1">
                    <LoadingSkeleton isPending count={1} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      <section
        className={`flex min-h-64 flex-col gap-2 ${hasCharts ? 'flex-none' : 'flex-1'}`}
        aria-label={builder('dashboardSheets')}
      >
        <h2 className="m-0 text-base leading-snug font-semibold text-text-primary">
          {builder('dashboardSheets')}
        </h2>
        {chartsPending ? (
          <LoadingSkeleton isPending count={2} />
        ) : hasCharts ? (
          children
        ) : (
          <div className="flex min-h-56 flex-1 flex-col items-center justify-center gap-2 rounded border border-dashed border-border-subtle bg-surface-default p-4 text-center">
            <img src={emptyChartIcon} alt="" aria-hidden width={36} height={36} />
            <h3 className="m-0 text-base leading-snug font-semibold text-text-primary">
              {builder('emptySheetsTitle')}
            </h3>
            <p className="m-0 text-sm leading-snug text-text-secondary">
              {builder('emptySheetsDescription')}
            </p>
            <Button
              type="button"
              variant="outline"
              className={addButtonClassName}
              onClick={onAddChart}
            >
              <img src={plusIcon} alt="" aria-hidden width={18} height={18} />
              {builder('addSheet')}
            </Button>
          </div>
        )}
      </section>
    </section>
  );
}
