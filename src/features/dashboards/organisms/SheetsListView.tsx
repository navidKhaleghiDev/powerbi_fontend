import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { deleteKpiChart, listKpiCharts } from '@/features/kpis/api/kpi-api';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const SheetsListView = ({
  onOpen,
  onCreate,
  openError,
}: {
  onOpen: (id: number) => void;
  onCreate: () => void;
  openError?: string;
}) => {
  const locale = useLocale();
  const listing = useTranslations('dashboardListing');
  const overview = useTranslations('overviewHome');
  const analytics = useTranslations('analytics');
  const kpis = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const client = useQueryClient();
  const [deleting, setDeleting] = useState<{ id: number; title: string } | null>(null);
  const remove = useMutation({
    mutationFn: deleteKpiChart,
    onSuccess: (_, id) => {
      void client.invalidateQueries({ queryKey: ['kpi-charts'] });
      void client.invalidateQueries({ queryKey: ['kpi-chart', id] });
      void client.invalidateQueries({ queryKey: ['kpi-dashboards'] });
      setDeleting(null);
    },
  });
  const charts = useQuery({
    queryKey: ['kpi-charts'],
    queryFn: ({ signal }) => listKpiCharts(signal),
    meta: { errorPresentation: 'inline' },
  });

  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body">
      <div className="nb-workbook-content nb-dashboard-list-page nb-sheets-list-page">
        <nav className="nb-dashboard-list-tabs" aria-label={listing('categories')}>
          <Link to="/$locale/reports" params={{ locale }} search={{ tab: undefined }}>
            {listing('dashboards')}
          </Link>
          <span aria-current="page">{listing('sheets')}</span>
        </nav>
        <header className="nb-dashboard-list-header">
          <Button type="button" onClick={onCreate}>
            <Plus size={16} aria-hidden />
            {overview('createSheet')}
          </Button>
          <div>
            <h1>{listing('sheets')}</h1>
            <p>{listing('sheetsDescription')}</p>
          </div>
        </header>
        {charts.isPending && <p role="status">{kpis('loading')}</p>}
        {charts.isError && (
          <div className="nb-dashboard-overview-error" role="alert">
            <p>{listing('chartsUnavailable')}</p>
            <Button type="button" variant="outline" onClick={() => void charts.refetch()}>
              {listing('retry')}
            </Button>
          </div>
        )}
        {openError && <p role="alert">{openError}</p>}
        {charts.data?.length === 0 ? (
          <div className="nb-dashboard-list-empty">
            <EmptyStateIllustration />
            <h2>{analytics('noSheets')}</h2>
            <p>{analytics('noSheetsHelp')}</p>
          </div>
        ) : charts.data?.length ? (
          <div className="nb-dashboard-overview-grid nb-sheets-list-grid">
            {charts.data.map((chart) => (
              <article className="nb-dashboard-list-item" key={chart.id}>
                <button
                  className="nb-dashboard-overview-simple-card"
                  type="button"
                  onClick={() => onOpen(chart.id)}
                >
                  <span className="nb-dashboard-overview-simple-preview" aria-hidden="true">
                    <span className="nb-dashboard-overview-simple-bars">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  </span>
                  <strong>{chart.title}</strong>
                  <span>{chart.description || overview('openSheet')}</span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="nb-dashboard-overview-delete"
                  aria-label={`${workbook('deleteSavedChart')}: ${chart.title}`}
                  onClick={() => setDeleting({ id: chart.id, title: chart.title })}
                >
                  <Trash2 size={15} aria-hidden />
                </Button>
              </article>
            ))}
          </div>
        ) : null}
        <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
          <header>
            <DialogTitle>
              {workbook('deleteSavedChart')}: {deleting?.title}
            </DialogTitle>
          </header>
          <p>{workbook('confirmDeleteSavedChart')}</p>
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
      </div>
    </div>
  );
};
