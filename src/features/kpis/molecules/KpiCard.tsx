import { Link } from '@tanstack/react-router';
import { ChartNoAxesCombined } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import type { IndicatorSummary } from '@/features/kpis/api/indicator-api';

export function KpiCard({ indicator }: { indicator: IndicatorSummary }) {
  const locale = useLocale();
  const t = useTranslations('kpiListing');
  const formattedTarget = new Intl.NumberFormat(locale).format(indicator.target_value);

  return (
    <article className="flex min-h-31.5 w-full items-start justify-between gap-4 rounded-lg border border-border-subtle bg-surface-default px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-warning-subtle">
          <ChartNoAxesCombined size={18} className="text-icon-secondary" aria-hidden="true" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="m-0 text-base font-semibold text-text-primary">{indicator.title}</h2>
          <p className="m-0 text-sm text-text-secondary">
            {indicator.description || t('noDescription')}
          </p>
          <p className="m-0 text-xs text-text-tertiary">
            {t('target')}: <span className="tabular-nums">{formattedTarget}</span>
          </p>
        </div>
      </div>
      <Link
        to="/$locale/kpi/$kpiId"
        params={{ locale, kpiId: String(indicator.id) }}
        aria-label={t('detailsFor', { title: indicator.title })}
        className="shrink-0 text-sm font-medium text-text-link underline underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand"
      >
        {t('details')}
      </Link>
    </article>
  );
}
