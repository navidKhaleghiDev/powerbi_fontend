import { Link } from '@tanstack/react-router';
import { ArrowUpRight, WalletCards } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

export function FinancialDashboardEntry() {
  const locale = useLocale();
  const t = useTranslations('financialDashboards');
  return (
    <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-subtle bg-surface-default p-5">
      <div className="flex min-w-0 items-start gap-3">
        <WalletCards className="mt-1 size-5 shrink-0 text-icon-brand" aria-hidden />
        <div className="grid gap-1">
          <h2 className="m-0 text-base font-semibold">{t('title')}</h2>
          <p className="m-0 max-w-2xl text-sm leading-6 text-text-tertiary">{t('description')}</p>
        </div>
      </div>
      <Link
        to="/$locale/reports/financial"
        params={{ locale }}
        search={{}}
        className="flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-text-link hover:bg-surface-info-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-info"
      >
        {t('browse')}
        <ArrowUpRight className="size-4 rtl:-rotate-90" aria-hidden />
      </Link>
    </section>
  );
}
