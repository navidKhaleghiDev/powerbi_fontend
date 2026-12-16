import { Link } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import type { LucideIcon } from 'lucide-react';

interface Props {
  title: string;
  value: number;
  id: string;
  unit?: string;
  period: string;
  icon: LucideIcon;
  iconClassName?: string;
  iconContainerClassName?: string;
  onDetailsClick?: () => void;
}

export function KpiCard({
  title,
  value,
  id,
  unit,
  period,
  icon: Icon,
  iconClassName = 'text-icon-secondary',
  iconContainerClassName = 'bg-surface-warning-subtle',
}: Props) {
  const locale = useLocale();
  const t = useTranslations();

  const formattedValue = new Intl.NumberFormat(locale).format(value);

  return (
    <article className="flex h-31.5 w-full items-start justify-between gap-4 rounded-lg border border-border-subtle bg-surface-default px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-md ${iconContainerClassName} `}
        >
          <Icon size={18} className={iconClassName} aria-hidden="true" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm font-medium text-text-secondary">{title}</p>

          <p className="text-lg font-bold text-text-primary tabular-nums">
            {unit
              ? t('valueWithUnit', {
                  value: formattedValue,
                  unit,
                })
              : formattedValue}
          </p>
          <span className="text-xs text-text-tertiary">{period}</span>
        </div>
      </div>
      <Link
        to="/$locale/kpi/$kpiId"
        params={{ locale, kpiId: id }}
        aria-label={t('detailsFor', { title })}
        className="shrink-0 text-sm font-medium text-text-link underline underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand"
      >
        {t('جزییات بیشتر')}
      </Link>
    </article>
  );
}
