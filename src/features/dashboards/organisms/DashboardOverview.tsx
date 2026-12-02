import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpLeft, BarChart3, LayoutDashboard, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { deleteKpiDashboard, listKpiDashboards } from '@/features/kpis/api/kpi-api';
import { CreateKpiDashboardForm } from '@/features/kpis/organisms/CreateKpiDashboardForm';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const DashboardOverview = ({ onOpen }: { onOpen: (id: number) => void }) => {
  const t = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const client = useQueryClient();
  const [creating, setCreating] = useState(false);
  const dashboards = useQuery({
    queryKey: ['kpi-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  const remove = useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: () => void client.invalidateQueries({ queryKey: ['kpi-dashboards'] }),
  });
  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body">
      <div className="nb-workbook-content nb-dashboard-overview">
        <header className="nb-dashboard-overview-header">
          <div>
            <h1>{workbook('workspace')}</h1>
            <p>{t('overviewDescription')}</p>
          </div>
          {Boolean(dashboards.data?.length) && (
            <Button type="button" variant="outline" onClick={() => setCreating(true)}>
              <Plus size={16} aria-hidden />
              {t('createDashboard')}
            </Button>
          )}
        </header>
        {dashboards.isPending && <p role="status">{t('loading')}</p>}
        {dashboards.isError && (
          <div className="nb-dashboard-overview-error" role="alert">
            <p>{dashboards.error.message}</p>
            <Button type="button" variant="outline" onClick={() => void dashboards.refetch()}>
              {workbook('catalogRetry')}
            </Button>
          </div>
        )}
        {remove.isError && <p role="alert">{remove.error.message}</p>}
        {!dashboards.isError && dashboards.data?.length === 0 && (
          <div className="nb-dashboard-overview-empty">
            <span className="nb-dashboard-overview-empty-icon" aria-hidden>
              <LayoutDashboard size={28} />
            </span>
            <h2>{t('noDashboards')}</h2>
            <p>{t('createFirstDashboard')}</p>
            <Button type="button" onClick={() => setCreating(true)}>
              <Plus size={16} aria-hidden />
              {t('createDashboard')}
            </Button>
          </div>
        )}
        <div className="nb-dashboard-overview-grid">
          {dashboards.data?.map((dashboard) => (
            <article className="nb-dashboard-overview-card" key={dashboard.id}>
              <button
                className="nb-dashboard-overview-open"
                type="button"
                aria-label={`${t('openDashboard')}: ${dashboard.title}`}
                onClick={() => onOpen(dashboard.id)}
              >
                <span
                  className="nb-dashboard-overview-preview"
                  data-has-charts={dashboard.charts.length > 0 || undefined}
                  aria-hidden
                >
                  <span className="nb-dashboard-overview-preview-head">
                    <LayoutDashboard size={15} />
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="nb-dashboard-overview-preview-chart">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="nb-dashboard-overview-preview-lines">
                    <span />
                    <span />
                  </span>
                </span>
                <span className="nb-dashboard-overview-card-content">
                  <span className="nb-dashboard-overview-icon">
                    <BarChart3 size={17} aria-hidden />
                  </span>
                  <strong title={dashboard.title}>{dashboard.title}</strong>
                  <span className="nb-dashboard-overview-description">
                    {dashboard.description || t('openDashboard')}
                  </span>
                  <span className="nb-dashboard-overview-card-footer">
                    <small>{t('chartCount', { count: dashboard.charts.length })}</small>
                    <ArrowUpLeft size={16} aria-hidden />
                  </span>
                </span>
              </button>
              <IconTooltip label={workbook('deleteDashboardNamed', { name: dashboard.title })}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="nb-dashboard-overview-delete"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (
                      confirmDestructiveAction(
                        workbook('confirmDeleteDashboardNamed', { name: dashboard.title }),
                      )
                    )
                      remove.mutate(dashboard.id);
                  }}
                >
                  <Trash2 size={15} aria-hidden />
                </Button>
              </IconTooltip>
            </article>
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
