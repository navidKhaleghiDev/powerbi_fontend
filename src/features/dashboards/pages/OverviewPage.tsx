import { useTranslations } from 'use-intl';

import { useGetCharts } from '@/features/charts/api/chart-api';
import { useGetDashboards } from '@/features/dashboards/api/dashboard-api';
import { FinancialDashboardEntry } from '@/features/dashboards/components/FinancialDashboardEntry';
import { OverviewSectionHeader } from '@/features/dashboards/components/OverviewSectionHeader';
import { OverviewDashboardCard } from '@/features/dashboards/molecules/OverviewDashboardCard';
import { OverviewSheetCard } from '@/features/dashboards/molecules/OverviewSheetCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { PageHeader } from '@/shared/components/molecules/PageHeader';

export function OverviewPage() {
  const t = useTranslations();

  const { isPending: isDashboardsPending, data: dashboards } = useGetDashboards();
  const { isPending: isChartsPending, data: charts } = useGetCharts();

  return (
    <main className="h-full min-w-0 overflow-auto bg-background-canvas p-4 text-sm leading-6 text-text-primary sm:px-5 sm:py-8">
      <PageHeader />
      <FinancialDashboardEntry />
      {(isDashboardsPending || (dashboards?.length ?? 0) > 0) && (
        <section className="mb-8">
          <OverviewSectionHeader title={t('overviewHome.dashboards')} count={dashboards?.length} />
          {isDashboardsPending ? (
            <LoadingSkeleton isPending />
          ) : (
            <div
              id="overview-dashboards-grid"
              className="grid grid-cols-[minmax(0,442px)] gap-4 min-[621px]:grid-cols-[repeat(2,minmax(0,442px))] min-[901px]:grid-cols-[repeat(3,minmax(0,442px))]"
            >
              {dashboards?.map((dashboard) => (
                <OverviewDashboardCard key={dashboard.id} dashboard={dashboard} />
              ))}
            </div>
          )}
        </section>
      )}
      {(isChartsPending || (charts?.length ?? 0) > 0) && (
        <section className="mb-8">
          <OverviewSectionHeader title={t('overviewHome.sheets')} count={charts?.length} />
          {isChartsPending ? (
            <LoadingSkeleton isPending variant="carousel" />
          ) : charts?.length ? (
            <div className="subtle-scrollbar flex min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto px-0.5 pb-3">
              {charts.map((chart) => (
                <div
                  key={chart.id}
                  className="w-[min(85vw,360px)] max-w-110.5 shrink-0 snap-start min-[621px]:w-[calc((100%-1rem)/2)] min-[901px]:w-[calc((100%-2rem)/3)]"
                >
                  <OverviewSheetCard chart={chart} />
                </div>
              ))}
            </div>
          ) : null}
        </section>
      )}
    </main>
  );
}
