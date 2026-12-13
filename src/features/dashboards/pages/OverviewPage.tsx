import { useLocale, useTranslations } from 'use-intl';

import { useGetUserProfile } from '@/features/auth/api/profile-api';
import { OverviewDashboardCard } from '@/features/dashboards/molecules/OverviewDashboardCard';
import { OverviewSheetCard } from '@/features/dashboards/molecules/OverviewSheetCard';
import { OverviewCreateMenu } from '@/features/dashboards/organisms/OverviewCreateMenu';
import { useGetKpiCharts, useGetKpiDashboards } from '@/features/kpis/api/kpi-hooks';
import { Button } from '@/shared/ui/atoms/button/button';

export function OverviewPage() {
  const t = useTranslations();
  const locale = useLocale();

  const profile = useGetUserProfile();
  const dashboards = useGetKpiDashboards();
  const charts = useGetKpiCharts();

  const displayName = profile.data?.first_name?.trim() || profile.data?.username?.trim();
  const formattedDate = new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-CA', {
    dateStyle: 'long',
  }).format(new Date());
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);
  return (
    <div
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      className="flex h-full flex-col overflow-hidden bg-(--overview-surface) font-[Vazirmatn_Variable,Tahoma,sans-serif] text-[13px] leading-[1.35] text-[#202d42] [--overview-surface:#fff] rtl:text-sm rtl:leading-6"
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-auto">
        <div className="min-h-full bg-[#f5f8fc] px-5 py-8">
          <header className="mb-7 flex min-h-21 items-center justify-between gap-4 border-b border-[#dce5f0] pb-6 max-[620px]:items-start">
            <div className="text-start">
              <h1>
                {displayName
                  ? t('overviewHome.welcomeNamed', { name: displayName })
                  : t('overviewHome.welcome')}
              </h1>
              <p className="m-0 text-sm text-slate-500">{formattedDate}</p>
            </div>
            <OverviewCreateMenu />
          </header>

          {(dashboards.isPending || dashboards.isError || (dashboards.data?.length ?? 0) > 0) && (
            <section className="mb-8">
              <header className="mb-3.75 flex items-center justify-start gap-3">
                <div className="flex items-center gap-2.5">
                  <h2
                    id="overview-dashboards-heading"
                    className="m-0 text-[19px] font-[750] text-[#111827]"
                  >
                    {t('overviewHome.dashboards')}
                  </h2>
                  {dashboards.data && (
                    <span className="text-sm text-slate-500">
                      {t('overviewHome.itemCount', {
                        count: formatCount(dashboards.data?.length ?? 0),
                      })}
                    </span>
                  )}
                </div>
              </header>
              {dashboards.isPending && <p role="status">{t('kpis.loading')}</p>}
              {dashboards.isError && (
                <div
                  className="mx-auto my-4 flex max-w-2xl items-center justify-between gap-4 rounded-[0.7rem] border border-[#e8caca] bg-[#fff7f7] px-4 py-3 text-[#9c3434]"
                  role="alert"
                >
                  <p className="m-0">{dashboards.error.message}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-red-200 bg-(--overview-surface) text-[#991b1b] hover:bg-red-50 hover:text-[#7f1d1d]"
                    onClick={() => void dashboards.refetch()}
                  >
                    {t('localWorkbook.catalogRetry')}
                  </Button>
                </div>
              )}
              <div
                id="overview-dashboards-grid"
                className="grid grid-cols-1 gap-4.5 min-[621px]:grid-cols-2 min-[901px]:grid-cols-3"
              >
                {dashboards.data?.map((dashboard) => (
                  <OverviewDashboardCard key={dashboard.id} dashboard={dashboard} />
                ))}
              </div>
            </section>
          )}

          {(charts.isPending || charts.isError || (charts.data?.length ?? 0) > 0) && (
            <section className="mb-8">
              <header className="mb-3.75 flex items-center justify-start gap-3">
                <div className="flex items-center gap-2.5">
                  <h2
                    id="overview-sheets-heading"
                    className="m-0 text-[19px] font-[750] text-[#111827]"
                  >
                    {t('overviewHome.sheets')}
                  </h2>
                  {charts.data && (
                    <span className="text-sm text-slate-500">
                      {t('overviewHome.itemCount', { count: formatCount(charts.data.length) })}
                    </span>
                  )}
                </div>
              </header>
              {charts.isPending && <p role="status">{t('kpis.loading')}</p>}
              {charts.isError && (
                <div
                  className="mx-auto my-4 flex max-w-2xl items-center justify-between gap-4 rounded-[0.7rem] border border-[#e8caca] bg-[#fff7f7] px-4 py-3 text-[#9c3434]"
                  role="alert"
                >
                  <p className="m-0">{t('dashboardListing.chartsUnavailable')}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-red-200 bg-(--overview-surface) text-[#991b1b] hover:bg-red-50 hover:text-[#7f1d1d]"
                    onClick={() => void charts.refetch()}
                  >
                    {t('dashboardListing.retry')}
                  </Button>
                </div>
              )}
              {charts.data?.length ? (
                <div className="grid grid-cols-1 gap-4.5 min-[621px]:grid-cols-2 min-[901px]:grid-cols-3">
                  {charts.data.map((chart) => (
                    <OverviewSheetCard key={chart.id} chart={chart} />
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
