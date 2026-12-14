import { useLocale, useTranslations } from 'use-intl';

import { useGetCharts } from '@/features/charts/api/chart-api';
import { useGetDashboards } from '@/features/dashboards/api/dashboard-api';
import { OverviewDashboardCard } from '@/features/dashboards/molecules/OverviewDashboardCard';
import { OverviewSheetCard } from '@/features/dashboards/molecules/OverviewSheetCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { PageHeader } from '@/shared/components/molecules/PageHeader';

export function OverviewPage() {
  const t = useTranslations();
  const locale = useLocale();

  const { isPending: isDashboardsPending, data: dashboards } = useGetDashboards();
  const { isPending: isChartsPending, data: charts } = useGetCharts();

  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);
  // TODO : check the class that we have in this module in action and make the more performant
  // TODO : after adding the custom design system we should have refactor this page in action.
  return (
    <div className="flex h-full flex-col overflow-hidden bg-(--overview-surface) text-[13px] leading-[1.35] text-[#202d42] [--overview-surface:#fff] rtl:text-sm rtl:leading-6">
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-auto">
        <div className="min-h-full bg-[#f5f8fc] px-5 py-8">
          <PageHeader />
          {(isDashboardsPending || (dashboards?.length ?? 0) > 0) && (
            <section className="mb-8">
              <header className="mb-3.75 flex items-center justify-start gap-3">
                <div className="flex items-center gap-2.5">
                  <p className="text-xl font-semibold text-[#111827]">
                    {t('overviewHome.dashboards')}
                  </p>
                  {dashboards && (
                    <span className="text-sm text-slate-500">
                      {t('overviewHome.itemCount', {
                        count: formatCount(dashboards.length),
                      })}
                    </span>
                  )}
                </div>
              </header>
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
              <header className="mb-3.75 flex items-center justify-start gap-3">
                <div className="flex items-center gap-2.5">
                  <p className="text-xl font-semibold text-[#111827]">{t('overviewHome.sheets')}</p>
                  {charts && (
                    <span className="text-sm text-slate-500">
                      {t('overviewHome.itemCount', { count: formatCount(charts.length) })}
                    </span>
                  )}
                </div>
              </header>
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
        </div>
      </div>
    </div>
  );
}
