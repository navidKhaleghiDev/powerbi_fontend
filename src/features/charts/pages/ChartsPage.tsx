import { useNavigate } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import { useGetCharts } from '@/features/charts/api/chart-api';
import { OverviewSheetCard } from '@/features/dashboards/molecules/OverviewSheetCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

export function ChartsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const navigate = useNavigate();
  const { data: charts, isPending } = useGetCharts();

  return (
    <main className="h-full overflow-auto bg-[#f4f7fa] p-6 text-[#111827] scheme-light">
      <div className="flex flex-col gap-6">
        <header className="flex items-center justify-between gap-6 rtl:flex-row-reverse">
          <Button
            type="button"
            className="inline-flex min-h-12! items-center justify-center gap-2 rounded-lg border-0 bg-[#2647b1]! px-5! py-2! text-base font-semibold text-white! no-underline"
            onClick={() => void navigate({ to: '/$locale/reports/sheet/new', params: { locale } })}
          >
            <Plus size={16} aria-hidden />
            {t('overviewHome.createSheet')}
          </Button>

          <div className="text-end rtl:text-right">
            <h1 className="m-0 text-2xl font-semibold">{t('dashboardListing.sheets')}</h1>
          </div>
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
