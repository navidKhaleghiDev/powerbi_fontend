import { useTranslations } from 'use-intl';

import { useGetDashboards } from '@/features/dashboards/api/dashboard-api';
import { DashboardsPageHeader } from '@/features/dashboards/components/DashboardsPageHeader';
import { OverviewDashboardCard } from '@/features/dashboards/molecules/OverviewDashboardCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';

export function DashboardsPage() {
  const t = useTranslations();
  const { data: dashboards, isPending } = useGetDashboards();

  return (
    <main className="h-full min-w-0 overflow-auto bg-background-canvas p-4 text-text-primary sm:p-6">
      <div className="flex min-w-0 flex-col gap-6">
        <DashboardsPageHeader />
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
