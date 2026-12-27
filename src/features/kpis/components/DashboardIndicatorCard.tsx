import { Link } from '@tanstack/react-router';
import { ChartNoAxesCombined, X } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import type { IndicatorDetailResponse } from '@/features/kpis/api/indicator-api';
import type { ReactNode } from 'react';

interface Props {
  detail: IndicatorDetailResponse;
  onRemove?: () => void;
  layoutControls?: ReactNode;
}

export function DashboardIndicatorCard({ detail, onRemove, layoutControls }: Props) {
  const locale = useLocale();
  const t = useTranslations('kpiListing');
  const builder = useTranslations('dashboardBuilder');
  const { indicator, query } = detail;
  const multiplePeriods = indicator.dimensions.length > 1 || query.y.length > 1;
  const index = 0;
  const value = query.y[index];
  const displayValue =
    typeof value === 'number'
      ? new Intl.NumberFormat(locale).format(value)
      : typeof value === 'string'
        ? value
        : '—';

  return (
    <article className="flex h-full min-h-24 min-w-0 items-start gap-3 rounded-lg border border-border-subtle bg-surface-default p-4 text-text-primary">
      <span
        className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-success-subtle text-icon-secondary"
        aria-hidden
      >
        <ChartNoAxesCombined size={19} />
      </span>
      <div className="grid min-w-0 flex-1 gap-1 text-start">
        <h3 className="m-0 truncate text-xs font-medium text-text-tertiary" title={indicator.title}>
          {indicator.title}
        </h3>
        {!query.success ? (
          <p role="alert" className="m-0 text-xs text-text-danger">
            {query.message || t('unavailable')}
          </p>
        ) : multiplePeriods ? (
          <p role="status" className="m-0 text-xs text-text-tertiary">
            {t('comparisonUnavailable')}
          </p>
        ) : (
          <>
            <strong className="text-base leading-tight font-bold break-words tabular-nums">
              {displayValue}
            </strong>
            {query.x[index] && (
              <span className="truncate text-xs text-text-tertiary" title={query.x[index]}>
                {query.x[index]}
              </span>
            )}
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {layoutControls}
        <Link
          to="/$locale/kpi/$kpiId"
          params={{ locale, kpiId: String(indicator.id) }}
          className="rounded text-xs font-medium text-text-link no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label={t('detailsFor', { title: indicator.title })}
        >
          {t('details')}
        </Link>
        {onRemove && (
          <button
            type="button"
            className="grid size-8 place-items-center rounded text-icon-secondary hover:bg-surface-neutral-hover focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label={builder('removeChart', { name: indicator.title })}
            onClick={onRemove}
          >
            <X size={15} aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}
