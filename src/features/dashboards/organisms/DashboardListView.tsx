import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { deleteKpiDashboard, listKpiDashboards } from '@/features/kpis/api/kpi-api';
import { CreateKpiDashboardForm } from '@/features/kpis/organisms/CreateKpiDashboardForm';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const DashboardListView = ({ onOpen }: { onOpen: (id: number) => void }) => {
  const locale = useLocale();
  const t = useTranslations('kpis');
  const listing = useTranslations('dashboardListing');
  const workbook = useTranslations('localWorkbook');
  const client = useQueryClient();
  const [deleting, setDeleting] = useState<{ id: number; title: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const remove = useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboards'] });
      setDeleting(null);
    },
  });
  const dashboards = useQuery({
    queryKey: ['kpi-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
    meta: { errorPresentation: 'inline' },
  });

  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body">
      <div className="nb-workbook-content nb-dashboard-list-page">
        <nav className="nb-dashboard-list-tabs" aria-label={listing('categories')}>
          <span aria-current="page">{listing('dashboards')}</span>
          <Link to="/$locale/sheets" params={{ locale }}>
            {listing('sheets')}
          </Link>
        </nav>
        <header className="nb-dashboard-list-header">
          <Button type="button" onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden />
            {listing('addDashboard')}
          </Button>
          <div>
            <h1>{listing('dashboards')}</h1>
            <p>{listing('description')}</p>
          </div>
        </header>
        {dashboards.isPending && <p role="status">{t('loading')}</p>}
        {dashboards.isError && (
          <div className="nb-dashboard-overview-error" role="alert">
            <p>{listing('unavailable')}</p>
            <Button type="button" variant="outline" onClick={() => void dashboards.refetch()}>
              {listing('retry')}
            </Button>
          </div>
        )}
        {dashboards.data?.length === 0 && (
          <div className="nb-dashboard-list-empty">
            <EmptyStateIllustration />
            <h2>{t('noDashboards')}</h2>
            <p>{t('createFirstDashboard')}</p>
          </div>
        )}
        <div className="nb-dashboard-list-grid">
          {dashboards.data?.map((dashboard) => (
            <article className="nb-dashboard-list-item" key={dashboard.id}>
              <button
                className="nb-dashboard-list-card nb-dashboard-list-reference-card"
                type="button"
                onClick={() => onOpen(dashboard.id)}
              >
                <span className="nb-dashboard-overview-preview" aria-hidden="true">
                  <span className="overview-preview-tiles">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="overview-preview-panels">
                    <span className="overview-preview-bars">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="overview-preview-line" />
                  </span>
                </span>
                <strong>{dashboard.title}</strong>
                <span>{dashboard.description || t('openDashboard')}</span>
                <small>{t('chartCount', { count: dashboard.charts.length })}</small>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="nb-dashboard-overview-delete"
                aria-label={workbook('deleteDashboardNamed', { name: dashboard.title })}
                onClick={() => setDeleting({ id: dashboard.id, title: dashboard.title })}
              >
                <Trash2 size={15} aria-hidden />
              </Button>
            </article>
          ))}
        </div>
        <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
          <header>
            <DialogTitle>
              {deleting && workbook('deleteDashboardNamed', { name: deleting.title })}
            </DialogTitle>
          </header>
          <p>{deleting && workbook('confirmDeleteDashboardNamed', { name: deleting.title })}</p>
          {remove.isError && <p role="alert">{remove.error.message}</p>}
          <footer className="app-confirm-actions">
            <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
              {locale === 'fa' ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="button"
              disabled={remove.isPending}
              onClick={() => {
                if (deleting) remove.mutate(deleting.id);
              }}
            >
              {locale === 'fa' ? 'حذف' : 'Delete'}
            </Button>
          </footer>
        </Dialog>
        <Dialog
          open={creating}
          onClose={() => setCreating(false)}
          className="nb-workbook-create-dashboard-dialog"
        >
          <header>
            <DialogTitle>{t('createDashboard')}</DialogTitle>
          </header>
          <CreateKpiDashboardForm
            onCancel={() => setCreating(false)}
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
