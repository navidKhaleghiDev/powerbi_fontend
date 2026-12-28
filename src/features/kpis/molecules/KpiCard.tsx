import { ChartNoAxesCombined } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

import type { IndicatorSummary } from '../api/types';

// TODO : for the text that we have in this component we should have use the typography component every where we should have fix this
interface PropsType {
  indicator: IndicatorSummary;
  onDetails: () => void;
}

export function KpiCard({ indicator, onDetails }: PropsType) {
  const locale = useLocale();
  const t = useTranslations('kpiListing');
  // This code converts the number to the custom language that user has been chose for example fa and the en should provide different response for this.
  // Memoize this for in action that that do not show that in the several renders in action.
  const formattedTarget = new Intl.NumberFormat(locale).format(indicator.target_value);

  return (
    <article className="flex min-h-31.5 w-full items-start justify-between gap-4 rounded-lg border border-border-subtle bg-surface-default px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-warning-subtle">
          {/* TODO :  Make this custom base icon in action that we have */}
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
      <Button
        type="button"
        variant="link"
        aria-haspopup="dialog"
        onClick={onDetails}
        aria-label={t('detailsFor', { title: indicator.title })}
        className="shrink-0 text-sm font-medium text-text-link underline underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand"
      >
        {t('details')}
      </Button>
    </article>
  );
}
