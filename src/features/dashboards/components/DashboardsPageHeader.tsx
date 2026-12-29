import { useNavigate } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

export function DashboardsPageHeader() {
  const locale = useLocale();
  const t = useTranslations();
  const navigate = useNavigate();

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="min-w-0 text-2xl font-semibold wrap-break-word">
        {t('overviewHome.dashboards')}
      </h1>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            void navigate({ to: '/$locale/reports/financial', params: { locale }, search: {} })
          }
        >
          {t('financialDashboards.title')}
        </Button>
        <Button
          type="button"
          size="lg"
          className="bg-button-primary-bg-default text-text-on-brand hover:bg-button-primary-bg-hover focus-visible:border-border-brand focus-visible:ring-border-brand/50"
          onClick={() =>
            void navigate({ to: '/$locale/reports/dashboard/new', params: { locale } })
          }
        >
          {t('dashboardListing.addDashboard')}
        </Button>
      </div>
    </header>
  );
}
