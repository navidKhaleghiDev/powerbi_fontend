import { Link, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { useGetIndicators, type IndicatorSummary } from '@/features/kpis/api/indicator-api';
import { KpiIndicatorDetails } from '@/features/kpis/components/KpiIndicatorDetails';
import { KpiCard } from '@/features/kpis/molecules/KpiCard';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function KpiListPage() {
  const [selectedIndicator, setSelectedIndicator] = useState<IndicatorSummary | null>(null);
  const { locale } = useParams({ from: '/$locale' });
  const t = useTranslations('kpiListing');
  // for this we should have use the useGetPagination function or with the useInfinitscroll we should have provide that in here
  const { data, isLoading } = useGetIndicators(0);

  return (
    <section className="min-h-full bg-surface-muted p-6 text-text-primary">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-6">
        <h1 className="m-0 text-2xl font-semibold">{t('title')}</h1>
        {/* Todo : this can be a custom button for our layout we should have make component for this  */}
        <Link
          to="/$locale/kpi/new"
          params={{ locale }}
          className="inline-flex min-h-12 items-center rounded-lg bg-[#2647B1] px-5 font-semibold text-white"
        >
          {t('addIndicator')}
        </Link>
      </header>
      {/* // TODO : this can be also layout in action we should have provide for this also layout in action  */}
      <LoadingSkeleton isPending={isLoading} variant="grid" count={4} />

      {data?.results.length === 0 && (
        <div className="mx-auto my-18 grid w-[min(100%,390px)] justify-items-center gap-2.5 p-7 text-center [&_.app-empty-illustration]:mb-1 [&_.app-empty-illustration]:w-[min(100%,260px)]">
          <EmptyStateIllustration />
          <h2 className="m-0 text-lg font-semibold">{t('emptyTitle')}</h2>
          <p className="m-0 text-sm text-text-secondary">{t('emptyHelp')}</p>
        </div>
      )}
      <div className="grid gap-4 min-[621px]:grid-cols-2">
        {data?.results.map((indicator) => (
          <KpiCard
            key={indicator.id}
            indicator={indicator}
            onDetails={() => setSelectedIndicator(indicator)}
          />
        ))}
      </div>
      <Dialog
        open={selectedIndicator !== null}
        onClose={() => setSelectedIndicator(null)}
        className="max-h-[90dvh] w-full overflow-y-auto sm:max-w-6xl"
      >
        <DialogTitle className="sr-only">
          {selectedIndicator ? t('detailsFor', { title: selectedIndicator.title }) : t('details')}
        </DialogTitle>
        {selectedIndicator && (
          <KpiIndicatorDetails
            key={selectedIndicator.id}
            indicatorId={selectedIndicator.id}
            previewOnly
          />
        )}
      </Dialog>
    </section>
  );
}
