import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { listKpiDashboards } from '@/features/kpis/api/kpi-api';
import { CreateKpiDashboardForm } from '@/features/kpis/organisms/CreateKpiDashboardForm';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const DashboardOverview = ({ onOpen }: { onOpen: (id: number) => void }) => {
  const t = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const [creating, setCreating] = useState(false);
  const dashboards = useQuery({
    queryKey: ['kpi-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body">
      <div className="nb-workbook-content nb-dashboard-overview">
        <header className="nb-dashboard-overview-header">
          <div>
            <h1>{workbook('workspace')}</h1>
            <p>{t('overviewDescription')}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden />
            {t('createDashboard')}
          </Button>
        </header>
        {dashboards.isPending && <p role="status">{t('loading')}</p>}
        {dashboards.isError && <p role="alert">{dashboards.error.message}</p>}
        {dashboards.data?.length === 0 && (
          <div className="nb-dashboard-overview-empty">
            <LayoutDashboard size={28} aria-hidden />
            <h2>{t('noDashboards')}</h2>
            <p>{t('createFirstDashboard')}</p>
            <Button type="button" onClick={() => setCreating(true)}>
              {t('createDashboard')}
            </Button>
          </div>
        )}
        <div className="nb-dashboard-overview-grid">
          {dashboards.data?.map((dashboard) => (
            <button
              className="nb-dashboard-overview-card"
              type="button"
              key={dashboard.id}
              onClick={() => onOpen(dashboard.id)}
            >
              <span className="nb-dashboard-overview-icon">
                <LayoutDashboard size={20} aria-hidden />
              </span>
              <strong>{dashboard.title}</strong>
              <span>{dashboard.description || t('openDashboard')}</span>
              <small>{t('chartCount', { count: dashboard.charts.length })}</small>
            </button>
          ))}
        </div>
        <Dialog
          open={creating}
          onClose={() => setCreating(false)}
          className="nb-workbook-create-dashboard-dialog"
        >
          <header>
            <DialogTitle>{t('createDashboard')}</DialogTitle>
          </header>
          <CreateKpiDashboardForm
            onCreated={(id) => {
              setCreating(false);
              onOpen(id);
            }}
          />
        </Dialog>
      </div>
    </div>
  );
};
