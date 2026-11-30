import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import { listKpiDashboards } from '@/features/kpis/api/kpi-api';
import { Typography } from '@/shared/ui/atoms/typography/typography';

export const KpiDashboardsPage = () => {
  const t = useTranslations('kpis');
  const m = useTranslations('chartManagement');
  const locale = useLocale();
  const dashboards = useQuery({
    queryKey: ['kpi-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  return (
    <section className="kpi-management-page mx-auto max-w-6xl space-y-6 p-6">
      <header className="space-y-2">
        <Typography as="h1" variant={null} className="text-2xl font-semibold">
          {t('title')}
        </Typography>
        <p>{t('description')}</p>
      </header>
      <section className="kpi-management-panel space-y-3">
        <Typography as="h2" variant={null} className="text-xl font-semibold">
          {t('savedDashboards')}
        </Typography>
        <Link
          to="/$locale/dashboard"
          params={{ locale }}
          className="inline-flex rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50"
        >
          {m('openDashboard')}
        </Link>
        {dashboards.isPending && <p role="status">{t('loading')}</p>}
        {dashboards.isError && <p role="alert">{dashboards.error.message}</p>}
        {dashboards.data?.length === 0 && <p>{t('noDashboards')}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {dashboards.data?.map((dashboard) => (
            <Link
              key={dashboard.id}
              to="/$locale/kpis/$dashboardId"
              params={{ locale, dashboardId: String(dashboard.id) }}
              className="kpi-dashboard-link rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400"
            >
              <strong>{dashboard.title}</strong>
              <p className="text-sm text-slate-600">{dashboard.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </section>
  );
};
