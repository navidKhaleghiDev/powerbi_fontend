import { useTranslations } from 'use-intl';

import { useGetCharts } from '@/features/charts/api/chart-api';
import { OverviewSheetCard } from '@/features/dashboards/molecules/OverviewSheetCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';

export function ChartsPage() {
  const t = useTranslations();
  const { data: charts, isPending } = useGetCharts();

  return (
    <main className="h-full overflow-auto bg-[#f4f7fa] p-6 text-[#111827] scheme-light">
      <div className="flex flex-col gap-6">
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
