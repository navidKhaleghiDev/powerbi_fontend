import { useNavigate } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import { useGetCharts } from '@/features/charts/api/chart-api';
import { OverviewSheetCard } from '@/features/dashboards/molecules/OverviewSheetCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

export function ChartsPage() {
  const locale = useLocale();
  const t = useTranslations();
  const navigate = useNavigate();
  const { data: charts, isPending } = useGetCharts();

  return (
    <main className="h-full overflow-auto bg-[#f4f7fa] p-6 text-[#111827] scheme-light">
      <div className="flex flex-col gap-6">
        <header className="flex items-center justify-between gap-4">
          <p className="m-0 text-[24px] leading-[1.4] font-semibold text-[#111827]">
            {t('overviewHome.sheets')}
          </p>
          <Button
            type="button"
            className="h-12! min-w-22.5! shrink-0 rounded-sm! border-0! bg-[#2647b1]! px-5! text-base! leading-none! font-semibold! text-white! shadow-none! hover:bg-[#1c3998]!"
            onClick={() => void navigate({ to: '/$locale/reports/sheet/new', params: { locale } })}
          >
            {t('dashboardListing.addSheet')}
          </Button>
        </header>
        {isPending ? (
          <LoadingSkeleton isPending />
        ) : !charts?.length ? (
          <p className="m-0 text-sm text-[#374151]">{t('overviewHome.noSheets')}</p>
        ) : (
          <div className="grid grid-cols-[minmax(0,442px)] gap-4 min-[621px]:grid-cols-[repeat(2,minmax(0,442px))] min-[901px]:grid-cols-[repeat(3,minmax(0,442px))]">
            {charts.map((chart) => (
              <OverviewSheetCard key={chart.id} chart={chart} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
