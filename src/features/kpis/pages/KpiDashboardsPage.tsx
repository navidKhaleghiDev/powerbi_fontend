import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { BarChart3, Plus } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { getKpiChart, listKpiCharts, type KpiChart } from '@/features/kpis/api/kpi-api';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';

type ChartSummary = Awaited<ReturnType<typeof listKpiCharts>>[number];

const IndicatorCard = ({ chart }: { chart: ChartSummary }) => {
  const listing = useTranslations('kpiListing');
  const t = useTranslations('kpis');
  const [open, setOpen] = useState(false);
  const detail = useQuery({
    queryKey: ['kpi-chart', chart.id],
    queryFn: ({ signal }) => getKpiChart(chart.id, signal),
    enabled: open,
    meta: { errorPresentation: 'inline' },
  });
  const fullChart: KpiChart | undefined = detail.data?.chart;

  return (
    <article className="kpi-list-card">
      <div className="kpi-list-card-main">
        <span className="kpi-list-card-icon">
          <BarChart3 size={24} aria-hidden />
        </span>
        <div className="kpi-list-card-copy">
          <span>{chart.description || listing('noDescription')}</span>
          <strong>{chart.title}</strong>
        </div>
        <details
          className="kpi-list-card-details"
          onToggle={(event) => setOpen(event.currentTarget.open)}
        >
          <summary>{listing('details')}</summary>
          {detail.isPending && <p role="status">{t('loading')}</p>}
          {detail.isError && <p role="alert">{listing('unavailable')}</p>}
          {fullChart && (
            <dl>
              <div>
                <dt>{listing('source')}</dt>
                <dd>{fullChart.table_name}</dd>
              </div>
              <div>
                <dt>{listing('dimension')}</dt>
                <dd>{fullChart.dimension}</dd>
              </div>
              <div>
                <dt>{listing('aggregation')}</dt>
                <dd>{fullChart.aggregation}</dd>
              </div>
            </dl>
          )}
        </details>
      </div>
    </article>
  );
};

export const KpiDashboardsPage = () => {
  const locale = useLocale();
  const t = useTranslations('kpis');
  const listing = useTranslations('kpiListing');
  const categories = useTranslations('dashboardListing');
  const charts = useQuery({
    queryKey: ['kpi-charts'],
    queryFn: ({ signal }) => listKpiCharts(signal),
    meta: { errorPresentation: 'inline' },
  });

  return (
    <section className="kpi-list-page">
      <nav className="nb-dashboard-list-tabs" aria-label={categories('categories')}>
        <Link to="/$locale/dashboards" params={{ locale }}>
          {categories('dashboards')}
        </Link>
        <Link to="/$locale/sheets" params={{ locale }}>
          {categories('sheets')}
        </Link>
        <span aria-current="page">{categories('indicators')}</span>
      </nav>
      <header className="kpi-list-header">
        <Link className="kpi-list-create" to="/$locale/kpis/charts/new" params={{ locale }}>
          <Plus size={18} aria-hidden />
          {listing('addIndicator')}
        </Link>
        <div>
          <h1>{listing('title')}</h1>
          <p>{listing('description')}</p>
        </div>
      </header>
      {charts.isPending && <p role="status">{t('loading')}</p>}
      {charts.isError && (
        <div className="nb-dashboard-overview-error" role="alert">
          <p>{listing('unavailable')}</p>
          <button type="button" onClick={() => void charts.refetch()}>
            {listing('retry')}
          </button>
        </div>
      )}
      {charts.data?.length === 0 && (
        <div className="kpi-list-empty">
          <EmptyStateIllustration />
          <h2>{listing('emptyTitle')}</h2>
          <p>{listing('emptyHelp')}</p>
        </div>
      )}
      <div className="kpi-list-grid">
        {charts.data?.map((chart) => (
          <IndicatorCard key={chart.id} chart={chart} />
        ))}
      </div>
    </section>
  );
};
