import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
  BarChart3,
  ChevronDown,
  Database,
  Layers3,
  LayoutDashboard,
  Plus,
  PanelsTopLeft,
  Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useUserProfile } from '@/features/auth/lib/use-user-profile';
import {
  deleteKpiChart,
  deleteKpiDashboard,
  listKpiCharts,
  listKpiDashboards,
  getKpiChart,
  getKpiDashboard,
} from '@/features/kpis/api/kpi-api';
import { CreateKpiDashboardForm } from '@/features/kpis/organisms/CreateKpiDashboardForm';
import { KpiResultView } from '@/features/kpis/organisms/KpiResultView';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';
import { SegmentedTabs } from '@/shared/ui/molecules/segmented-tabs/segmented-tabs';

const PreviewSkeleton = ({ label }: { label: string }) => (
  <div className="nb-preview-skeleton" role="status" aria-label={label}>
    <span className="nb-preview-skeleton-title" />
    <span className="nb-preview-skeleton-chart" />
  </div>
);

const OverviewChartPreview = ({ chartId, title }: { chartId: number; title: string }) => {
  const t = useTranslations('kpis');
  const result = useQuery({
    queryKey: ['kpi-chart', chartId, []],
    queryFn: ({ signal }) => getKpiChart(chartId, signal),
  });
  return (
    <section className="nb-overview-modal-chart">
      <h3>{title}</h3>
      {result.isPending && <PreviewSkeleton label={t('loading')} />}
      {result.isError && <p role="alert">{result.error.message}</p>}
      {result.data && (
        <KpiResultView
          result={result.data.query}
          title={title}
          kind={result.data.chart.info?.chart_type ?? result.data.chart.info?.type ?? 'bar'}
        />
      )}
    </section>
  );
};

export const DashboardOverview = ({
  mode = 'overview',
  initialTab = 'dashboards',
  onOpen,
  onOpenChart,
  chartOpenError,
  onCreateSheet,
  onOpenSemanticLayer,
  onOpenMarts,
}: {
  mode?: 'overview' | 'reports';
  initialTab?: 'dashboards' | 'sheets';
  onOpen: (id: number) => void;
  onOpenChart: (id: number) => void;
  chartOpenError?: string;
  onCreateSheet: () => void;
  onOpenSemanticLayer: () => void;
  onOpenMarts: () => void;
}) => {
  const t = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const overview = useTranslations('overviewHome');
  const analytics = useTranslations('analytics');
  const datasets = useTranslations('datasetsLanding');
  const locale = useLocale();
  const profile = useUserProfile();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<{
    kind: 'dashboard' | 'chart';
    id: number;
    title: string;
    description: string | null;
  } | null>(null);
  const previewDashboard = useQuery({
    queryKey: ['kpi-dashboard', preview?.id],
    queryFn: ({ signal }) => getKpiDashboard(preview?.id ?? 0, signal),
    enabled: preview?.kind === 'dashboard',
  });
  const [deleting, setDeleting] = useState<{ id: number; title: string } | null>(null);
  const [deletingChart, setDeletingChart] = useState<{ id: number; title: string } | null>(null);
  const [reportsTab, setReportsTab] = useState<'dashboards' | 'sheets'>(initialTab);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [createDashboardOpen, setCreateDashboardOpen] = useState(false);
  const createMenuRef = useRef<HTMLDivElement>(null);
  useOutsideClick(createMenuRef, () => setCreateMenuOpen(false), createMenuOpen);
  const dashboards = useQuery({
    queryKey: ['kpi-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  const charts = useQuery({
    queryKey: ['kpi-charts'],
    queryFn: ({ signal }) => listKpiCharts(signal),
    meta: { errorPresentation: 'inline' },
  });
  const listing = useTranslations('dashboardListing');
  const displayName = profile.data?.first_name?.trim() || profile.data?.username?.trim();
  const formattedDate = new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-CA', {
    dateStyle: 'long',
  }).format(new Date());
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);
  const remove = useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: () => void client.invalidateQueries({ queryKey: ['kpi-dashboards'] }),
  });
  const removeChart = useMutation({
    mutationFn: deleteKpiChart,
    onSuccess: (_, id) => {
      void client.invalidateQueries({ queryKey: ['kpi-charts'] });
      void client.invalidateQueries({ queryKey: ['kpi-chart', id] });
      void client.invalidateQueries({ queryKey: ['kpi-dashboards'] });
      setDeletingChart(null);
    },
  });
  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body">
      <div
        className={
          mode === 'reports'
            ? 'nb-workbook-content nb-dashboard-overview nb-reports-overview'
            : 'nb-workbook-content nb-dashboard-overview'
        }
      >
        <header
          className={
            mode === 'reports'
              ? 'nb-dashboard-overview-header nb-reports-overview-header'
              : 'nb-dashboard-overview-header'
          }
        >
          <div ref={createMenuRef} className="nb-dashboard-overview-create">
            <Button
              type="button"
              aria-expanded={createMenuOpen}
              onClick={() => setCreateMenuOpen((open) => !open)}
            >
              <Plus size={18} aria-hidden />
              {overview('create')}
              <ChevronDown size={15} aria-hidden />
            </Button>
            {createMenuOpen && (
              <div className="nb-dashboard-overview-create-menu">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    setCreateDashboardOpen(true);
                  }}
                >
                  <LayoutDashboard size={16} aria-hidden />
                  {t('createDashboard')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onCreateSheet();
                  }}
                >
                  <BarChart3 size={16} aria-hidden />
                  {workbook('newSheet')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onOpenSemanticLayer();
                  }}
                >
                  <Layers3 size={16} aria-hidden />
                  {datasets('semanticTitle')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    onOpenMarts();
                  }}
                >
                  <Database size={16} aria-hidden />
                  {datasets('martsTitle')}
                </Button>
              </div>
            )}
          </div>
          <div className="nb-dashboard-overview-greeting">
            {mode === 'overview' ? (
              <>
                <h1>
                  {displayName
                    ? overview('welcomeNamed', { name: displayName })
                    : overview('welcome')}
                </h1>
                <p>{formattedDate}</p>
              </>
            ) : (
              <div className="nb-reports-page-title">
                <span className="nb-reports-page-icon" aria-hidden>
                  <PanelsTopLeft size={20} />
                </span>
                <div>
                  <h1>{overview('reportsTitle')}</h1>
                  <p>{overview('reportsDescription')}</p>
                </div>
              </div>
            )}
          </div>
        </header>
        {mode === 'reports' && (
          <SegmentedTabs
            ariaLabel={overview('reportsSections')}
            idPrefix="reports"
            value={reportsTab}
            onValueChange={setReportsTab}
            tabs={[
              {
                value: 'dashboards',
                label: overview('dashboards'),
                icon: <LayoutDashboard size={17} aria-hidden />,
                count: formatCount(dashboards.data?.length ?? 0),
              },
              {
                value: 'sheets',
                label: overview('sheets'),
                icon: <BarChart3 size={17} aria-hidden />,
                count: formatCount(charts.data?.length ?? 0),
              },
            ]}
          />
        )}
        {(mode !== 'reports' || reportsTab === 'dashboards') && (
          <section
            id={mode === 'reports' ? 'reports-dashboards-panel' : undefined}
            role={mode === 'reports' ? 'tabpanel' : undefined}
            aria-labelledby={
              mode === 'reports' ? 'reports-dashboards-tab' : 'overview-dashboards-heading'
            }
            className="nb-dashboard-overview-section"
            tabIndex={mode === 'reports' ? 0 : undefined}
          >
            <header className="nb-dashboard-overview-section-heading">
              <div>
                <h2 id="overview-dashboards-heading">{overview('dashboards')}</h2>
                <span>
                  {overview('itemCount', { count: formatCount(dashboards.data?.length ?? 0) })}
                </span>
              </div>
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
                <div className="nb-dashboard-overview-empty-copy">
                  <h3>{t('noDashboards')}</h3>
                  <p>{t('createFirstDashboard')}</p>
                </div>
              </div>
            )}
            <div id="overview-dashboards-grid" className="nb-dashboard-overview-grid">
              {dashboards.data?.map((dashboard) => (
                <article className="nb-dashboard-overview-card" key={dashboard.id}>
                  <button
                    className="nb-dashboard-overview-open"
                    type="button"
                    aria-label={`${t('openDashboard')}: ${dashboard.title}`}
                    onClick={() =>
                      setPreview({
                        kind: 'dashboard',
                        id: dashboard.id,
                        title: dashboard.title,
                        description: dashboard.description,
                      })
                    }
                  >
                    <span
                      className="nb-dashboard-overview-preview"
                      data-variant={dashboard.id % 4}
                      data-has-charts={dashboard.charts.length > 0 || undefined}
                      aria-hidden
                    >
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
                    <span className="nb-dashboard-overview-card-content">
                      <strong title={dashboard.title}>{dashboard.title}</strong>
                      <span className="nb-dashboard-overview-description">
                        {dashboard.description || t('openDashboard')}
                      </span>
                      <span className="nb-dashboard-overview-card-footer">
                        <small>{t('chartCount', { count: dashboard.charts.length })}</small>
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
                      onClick={() => setDeleting({ id: dashboard.id, title: dashboard.title })}
                    >
                      <Trash2 size={15} aria-hidden />
                    </Button>
                  </IconTooltip>
                </article>
              ))}
            </div>
          </section>
        )}
        {(mode !== 'reports' || reportsTab === 'sheets') && (
          <section
            id={mode === 'reports' ? 'reports-sheets-panel' : undefined}
            role={mode === 'reports' ? 'tabpanel' : undefined}
            aria-labelledby={mode === 'reports' ? 'reports-sheets-tab' : 'overview-sheets-heading'}
            className="nb-dashboard-overview-section"
            tabIndex={mode === 'reports' ? 0 : undefined}
          >
            <header className="nb-dashboard-overview-section-heading">
              <div>
                <h2 id="overview-sheets-heading">{overview('sheets')}</h2>
                {charts.data && (
                  <span>{overview('itemCount', { count: formatCount(charts.data.length) })}</span>
                )}
              </div>
            </header>
            {charts.isPending && <p role="status">{t('loading')}</p>}
            {charts.isError && (
              <div className="nb-dashboard-overview-error" role="alert">
                <p>{listing('chartsUnavailable')}</p>
                <Button type="button" variant="outline" onClick={() => void charts.refetch()}>
                  {listing('retry')}
                </Button>
              </div>
            )}
            {chartOpenError && <p role="alert">{chartOpenError}</p>}
            {charts.data?.length ? (
              <div className="nb-dashboard-overview-grid">
                {charts.data.map((chart) => (
                  <article className="nb-dashboard-list-item" key={chart.id}>
                    <button
                      className="nb-dashboard-overview-simple-card"
                      type="button"
                      onClick={() =>
                        setPreview({
                          kind: 'chart',
                          id: chart.id,
                          title: chart.title,
                          description: chart.description,
                        })
                      }
                    >
                      <span
                        className="nb-dashboard-overview-simple-preview"
                        data-variant={chart.id % 4}
                        aria-hidden="true"
                      >
                        <span className="overview-sheet-chart">
                          <span className="overview-preview-line" />
                        </span>
                      </span>
                      <strong>{chart.title}</strong>
                      <span className="nb-dashboard-overview-simple-card-footer">
                        <span>{chart.description || overview('openSheet')}</span>
                      </span>
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="nb-dashboard-overview-delete"
                      aria-label={`${workbook('deleteSavedChart')}: ${chart.title}`}
                      onClick={() => setDeletingChart({ id: chart.id, title: chart.title })}
                    >
                      <Trash2 size={15} aria-hidden />
                    </Button>
                  </article>
                ))}
              </div>
            ) : charts.data?.length === 0 ? (
              <div className="nb-dashboard-overview-empty">
                <span className="nb-dashboard-overview-empty-icon" aria-hidden>
                  <BarChart3 size={28} />
                </span>
                <div className="nb-dashboard-overview-empty-copy">
                  <h3>{overview('noSheets')}</h3>
                  <p>{analytics('noSheetsHelp')}</p>
                </div>
              </div>
            ) : null}
          </section>
        )}
        <Dialog
          open={Boolean(preview)}
          onClose={() => setPreview(null)}
          className="nb-overview-preview-dialog"
        >
          <header>
            <DialogTitle>{preview?.title}</DialogTitle>
            {preview?.description && <p>{preview.description}</p>}
          </header>
          {preview?.kind === 'dashboard' && previewDashboard.isPending && (
            <div className="nb-overview-modal-grid">
              <PreviewSkeleton label={t('loading')} />
              <PreviewSkeleton label={t('loading')} />
            </div>
          )}
          {preview?.kind === 'dashboard' && previewDashboard.isError && (
            <p role="alert">{previewDashboard.error.message}</p>
          )}
          <div className="nb-overview-modal-grid">
            {preview?.kind === 'dashboard' ? (
              previewDashboard.data?.charts.map((chart) => (
                <OverviewChartPreview key={chart.id} chartId={chart.id} title={chart.title} />
              ))
            ) : preview?.kind === 'chart' ? (
              <OverviewChartPreview chartId={preview.id} title={preview.title} />
            ) : null}
            {preview?.kind === 'dashboard' && previewDashboard.data?.charts.length === 0 && (
              <p>{t('noResults')}</p>
            )}
          </div>
          <footer className="app-confirm-actions">
            <Button type="button" variant="outline" onClick={() => setPreview(null)}>
              {locale === 'fa' ? 'بستن' : 'Close'}
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!preview) return;
                if (preview.kind === 'dashboard') onOpen(preview.id);
                else onOpenChart(preview.id);
                setPreview(null);
              }}
            >
              {preview?.kind === 'dashboard' ? t('openDashboard') : overview('openSheet')}
            </Button>
          </footer>
        </Dialog>
        <Dialog
          open={createDashboardOpen}
          onClose={() => setCreateDashboardOpen(false)}
          className="nb-workbook-create-dashboard-dialog"
        >
          <header>
            <DialogTitle>{t('createDashboard')}</DialogTitle>
          </header>
          <CreateKpiDashboardForm
            onCancel={() => setCreateDashboardOpen(false)}
            onCreated={(dashboardId) => {
              setCreateDashboardOpen(false);
              void navigate({
                to: '/$locale/reports/dashboard/$dashboardId',
                params: { locale, dashboardId: String(dashboardId) },
              });
            }}
          />
        </Dialog>
        <Dialog open={Boolean(deletingChart)} onClose={() => setDeletingChart(null)}>
          <header>
            <DialogTitle>
              {workbook('deleteSavedChart')}: {deletingChart?.title}
            </DialogTitle>
          </header>
          <p>{workbook('confirmDeleteSavedChart')}</p>
          {removeChart.isError && <p role="alert">{removeChart.error.message}</p>}
          <footer className="app-confirm-actions">
            <Button type="button" variant="outline" onClick={() => setDeletingChart(null)}>
              {locale === 'fa' ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="button"
              disabled={removeChart.isPending}
              onClick={() => {
                if (deletingChart) removeChart.mutate(deletingChart.id);
              }}
            >
              {locale === 'fa' ? 'حذف' : 'Delete'}
            </Button>
          </footer>
        </Dialog>
        <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
          <header>
            <DialogTitle>
              {deleting && workbook('deleteDashboardNamed', { name: deleting.title })}
            </DialogTitle>
          </header>
          <p>{deleting && workbook('confirmDeleteDashboardNamed', { name: deleting.title })}</p>
          <footer className="app-confirm-actions">
            <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
              {locale === 'fa' ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              type="button"
              disabled={remove.isPending}
              onClick={() => {
                if (deleting) remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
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
