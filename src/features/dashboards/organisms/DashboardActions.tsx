import { Link } from '@tanstack/react-router';
import { ArrowUpRight, BarChart3, Database, Workflow } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

export const DashboardActions = ({
  openSource,
  createSheet,
}: {
  openSource: () => void;
  createSheet: () => void;
}) => {
  const locale = useLocale();
  const t = useTranslations('dashboardHome');

  return (
    <section className="nb-dashboard-actions" aria-label={t('title')}>
      <p className="nb-dashboard-actions-description">{t('description')}</p>
      <div className="nb-dashboard-actions-grid">
        <button type="button" onClick={createSheet} className="nb-dashboard-action-card group">
          <span className="nb-dashboard-action-icon-wrap">
            <BarChart3 className="nb-dashboard-action-icon" aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center justify-between gap-3">
              <h3>{t('createChart')}</h3>
              <ArrowUpRight className="nb-dashboard-action-arrow" aria-hidden="true" />
            </div>
            <p>{t('createChartHelp')}</p>
          </div>
        </button>
        <button type="button" onClick={openSource} className="nb-dashboard-action-card group">
          <span className="nb-dashboard-action-icon-wrap">
            <Database className="nb-dashboard-action-icon" aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center justify-between gap-3">
              <h3>{t('dataSources')}</h3>
              <ArrowUpRight className="nb-dashboard-action-arrow" aria-hidden="true" />
            </div>
            <p>{t('dataSourcesHelp')}</p>
          </div>
        </button>
        <Link
          to="/$locale/data-flows/new"
          params={{ locale }}
          className="nb-dashboard-action-card group"
        >
          <span className="nb-dashboard-action-icon-wrap">
            <Workflow className="nb-dashboard-action-icon" aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center justify-between gap-3">
              <h3>{t('createDataFlow')}</h3>
              <ArrowUpRight className="nb-dashboard-action-arrow" aria-hidden="true" />
            </div>
            <p>{t('createDataFlowHelp')}</p>
          </div>
        </Link>
      </div>
    </section>
  );
};
