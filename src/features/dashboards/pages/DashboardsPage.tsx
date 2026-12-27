import { useNavigate } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import { useGetDashboards } from '@/features/dashboards/api/dashboard-api';
import { OverviewDashboardCard } from '@/features/dashboards/molecules/OverviewDashboardCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

export function DashboardsPage() {
  const locale = useLocale();
  const t = useTranslations();
  const navigate = useNavigate();
  const { data: dashboards, isPending } = useGetDashboards();

  return (
    <main className="h-full min-w-0 overflow-auto bg-background-canvas p-4 text-text-primary sm:p-6">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="min-w-0 text-2xl font-semibold wrap-break-word">
            {t('overviewHome.dashboards')}
          </h1>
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
        </header>
        {isPending ? (
          <LoadingSkeleton isPending />
        ) : !dashboards?.length ? (
          <p className="text-sm text-text-secondary">{t('kpis.noDashboards')}</p>
        ) : (
          <div className="grid grid-cols-[minmax(0,442px)] gap-4 min-[621px]:grid-cols-[repeat(2,minmax(0,442px))] min-[901px]:grid-cols-[repeat(3,minmax(0,442px))]">
            {dashboards.map((dashboard) => (
              <OverviewDashboardCard key={dashboard.id} dashboard={dashboard} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
