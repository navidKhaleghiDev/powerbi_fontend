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

  // TODO : Refactor the style and the desgin that we have for this page in action i mean the styles that we have with the tailwind
  return (
    <main className="h-full overflow-auto bg-[#f4f7fa] p-6 text-[#111827] scheme-light">
      <div className="flex flex-col gap-6">
        <header className="flex items-center justify-between gap-4">
          <p className="m-0 text-[24px] leading-[1.4] font-semibold text-[#111827]">
            {t('overviewHome.dashboards')}
          </p>
          <Button
            type="button"
            className="h-12! min-w-22.5! shrink-0 rounded-sm! border-0! bg-[#2647b1]! px-5! text-base! leading-none! font-semibold! text-white! shadow-none! hover:bg-[#1c3998]!"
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
          <p className="m-0 text-sm text-[#374151]">{t('kpis.noDashboards')}</p>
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
