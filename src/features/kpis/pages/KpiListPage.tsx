import { Link, useParams } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { getFakeKpis } from '@/features/kpis/lib/fake-kpis';
import { KpiCard } from '@/features/kpis/molecules/KpiCard';

export function KpiListPage() {
  const { locale } = useParams({ from: '/$locale' });
  const listing = useTranslations('kpiListing');

  const kpis = getFakeKpis();

  return (
    <section className="min-h-full bg-surface-muted text-text-primary">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-6">
        <p className="m-0 text-2xl leading-normal font-semibold">{listing('title')}</p>

        <Link
          to="/$locale/kpi/new"
          params={{ locale }}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#2647B1] px-5 text-base font-semibold text-button-primary-text-default no-underline transition-colors hover:bg-button-primary-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand"
        >
          {listing('addIndicator')}
        </Link>
      </header>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(576px,1fr))] gap-4">
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.id}
            id={kpi.id}
            title={kpi.title}
            value={kpi.value}
            unit={kpi.unit}
            period={kpi.period}
            icon={kpi.icon}
            iconClassName={kpi.iconClassName}
            iconContainerClassName={kpi.iconContainerClassName}
          />
        ))}
      </div>
    </section>
  );
}
