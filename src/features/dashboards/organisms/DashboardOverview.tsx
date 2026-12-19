import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
  BarChart3,
  ChevronDown,
  Database,
  Layers3,
  LayoutDashboard,
  PanelsTopLeft,
  Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useGetUserProfile } from '@/features/auth/api/profile-api';
import {
  deleteKpiChart,
  deleteKpiDashboard,
  listKpiCharts,
  listKpiDashboards,
} from '@/features/kpis/api/kpi-api';
import { KEY_KPI_CHART, KEY_KPI_CHARTS, KEY_KPI_DASHBOARDS } from '@/features/kpis/api/query-keys';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const overviewCreateClassName = `
  relative flex-none [&>button]:inline-flex [&>button]:items-center
  [&>button]:justify-center [&>button]:gap-[9px] [&>button]:min-w-29.5 [&>button]:min-h-11.5!
  [&>button]:px-4! [&>button]:py-2.5! [&>button]:rounded-[10px]! [&>button]:border-0!
  [&>button]:bg-[#2647b1]! [&>button]:text-white! [&>button]:text-base [&>button]:font-bold
  [&>button]:shadow-[0_4px_12px_rgb(38_71_177/20%)] [&>button:hover]:bg-[#1c3998]! [&>button[aria-expanded=true]]:bg-[#1c3998]! [&>button:focus-visible]:outline-3
  [&>button:focus-visible]:outline-[#9db8f1] [&>button:focus-visible]:outline-offset-3
`;

const overviewCreateMenuClassName = `
  absolute left-0 top-[calc(100%+6px)] z-20
  grid min-w-52.5 rounded-lg border
  border-[#e5e7eb] bg-white p-1.5 shadow-[0_10px_24px_rgb(22_39_75/14%)]
  [&_button]:w-full [&_button]:justify-start [&_button]:border-0! [&_button]:bg-white!
  [&_button]:text-[#1f2937]! [&_button:hover]:bg-[#edf4ff]!
`;

const overviewGreetingClassName = `
  text-end rtl:text-right [&_h1]:mb-1 [&_h1]:mt-0
  [&_h1]:text-[32px] [&_h1]:font-[750] [&_h1]:leading-[1.4] [&_h1]:text-[#111827]
  [&_p]:m-0 [&_p]:text-sm [&_p]:text-[#64748b]
`;

const nbReportsPageIconClassName = `
  grid size-12 flex-none place-items-center
  rounded-[0.9rem] border border-[#dce7f7] bg-[linear-gradient(145deg,#edf4ff,#e4edfc)]
  text-[#315fb7] shadow-[0_4px_12px_rgb(40_73_125/7%)]
`;

const overviewSectionClassName = `
  mb-8 [.nb-reports-overview_&]:rounded-2xl [.nb-reports-overview_&]:border [.nb-reports-overview_&]:border-[#e1e8f2]
  [.nb-reports-overview_&]:bg-white/82 [.nb-reports-overview_&]:p-[clamp(1rem,2vw,1.5rem)] [.nb-reports-overview_&]:shadow-[0_8px_24px_rgb(30_55_94/4%)]
`;

const overviewSectionHeadingClassName = `
  mb-[15px] flex items-center justify-end
  gap-3 rtl:flex-row-reverse [&>div]:flex [&>div]:items-center
  [&>div]:gap-2.5 [&_h2]:m-0 [&_h2]:text-[19px] [&_h2]:font-[750]
  [&_h2]:text-[#111827] [&_span]:text-sm [&_span]:text-[#71809a] [.nb-reports-overview_&]:border-b
  [.nb-reports-overview_&]:border-[#edf1f7] [.nb-reports-overview_&]:pb-[0.85rem]
`;

const overviewErrorClassName = `
  mx-auto my-4 flex max-w-168
  items-center justify-between gap-4 rounded-[0.7rem]
  border border-[#e8caca] bg-[#fff7f7] px-4
  py-3 text-[#9c3434] [&_p]:m-0
`;

const overviewEmptyClassName = `
  mx-auto flex min-h-28 w-full
  items-center justify-start gap-5 rounded-[14px]
  border border-[#dbe6f5] bg-white px-6
  py-5 text-start text-[#62738e] shadow-[0_8px_26px_rgb(34_65_111/5%)]
  [@media(max-width:620px)]:flex-wrap [&_h3]:mb-[3px] [&_h3]:mt-0 [&_h3]:text-[17px]
  [&_h3]:font-[750] [&_h3]:text-[#18345b] [&_p]:m-0 [&_p]:text-[13px]
  [&_p]:leading-[1.75] [&_p]:text-[#64748b]
`;

const overviewEmptyIconClassName = `
  grid size-14 flex-none place-items-center
  rounded-[14px] bg-[#eaf2ff] text-[#275cb4]
`;

const overviewEmptyCopyClassName = `
  min-w-0 flex-1
`;

const overviewGridClassName = `
  grid grid-cols-3 gap-4.5 [@media(max-width:900px)]:grid-cols-2
  [@media(max-width:620px)]:grid-cols-1 [.nb-reports-overview_&]:grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] [.nb-reports-overview_&]:gap-4
`;

const overviewCardClassName = `
  group relative min-w-0 overflow-hidden
  rounded-[0.9rem]! border! border-[#d4dfed]! bg-white!
  text-[#253b5c]! shadow-[0_4px_18px_rgb(30_54_94/6%)] transition-[border-color,box-shadow,transform] duration-160
  hover:-translate-y-0.5 hover:border-[#719ddb]! hover:shadow-[0_10px_26px_rgb(39_75_137/13%)] focus-within:-translate-y-0.5
  focus-within:border-[#719ddb]! focus-within:shadow-[0_10px_26px_rgb(39_75_137/13%)]
`;

const overviewOpenClassName = `
  block! w-full min-w-0 rounded-none!
  border-0! bg-transparent! p-0! text-start
  text-inherit! focus-visible:outline-2 focus-visible:outline-[#4779d0] focus-visible:outline-offset-[-3px]
`;

const overviewPreviewTilesClassName = `
  flex h-8 gap-1.5 [&>i]:flex-1
  [&>i]:rounded-[5px] [&>i]:border [&>i]:border-[#e1e5eb] [&>i]:bg-[linear-gradient(#fff_70%,#d7e4ff_70%)]
  group-data-[variant=3]/preview:[&>i]:bg-[linear-gradient(#fff_70%,#cbe8e4_70%)]
`;

const overviewPreviewBarsClassName = `
  flex flex-1 items-end justify-around
  gap-1.25 overflow-hidden rounded-[6px] border
  border-[#e1e5eb] bg-white px-2 pt-2
  [&>i]:h-[45%] [&>i]:flex-1 [&>i]:rounded-t-[3px] [&>i]:bg-[#b9d8fa]
  [&>i:nth-child(2)]:h-[70%] [&>i:nth-child(3)]:h-[55%] [&>i:nth-child(4)]:h-[85%] [&>i:nth-child(4)]:bg-[#536dc3]
  [&>i:nth-child(5)]:h-[65%] group-data-[variant=1]/preview:[&>i:nth-child(odd)]:h-[75%] group-data-[variant=1]/preview:[&>i:nth-child(odd)]:bg-[#7aa4de] group-data-[variant=2]/preview:[&>i:nth-child(even)]:h-[35%]
  group-data-[variant=2]/preview:[&>i:nth-child(even)]:bg-[#7c9bd4] group-data-[variant=3]/preview:[&>i]:bg-[#85bdbd]
`;

const overviewPreviewLineClassName = `
  relative flex flex-1 items-end
  justify-around overflow-hidden rounded-[6px] border
  border-[#e1e5eb] bg-[repeating-linear-gradient(to_bottom,white_0_25%,#eef0f4_26%_27%)] after:h-[55%] after:w-[90%]
  after:border-b after:border-[#aebfe0] after:bg-[#dce4f6] after:content-['']
  after:[clip-path:polygon(0_75%,18%_60%,30%_67%,48%_35%,62%_42%,78%_15%,90%_25%,100%_0,100%_100%,0_100%)] group-data-[variant=1]/preview:after:[clip-path:polygon(0_40%,20%_65%,40%_25%,60%_48%,80%_10%,100%_32%,100%_100%,0_100%)] group-data-[variant=1]/sheet:after:[clip-path:polygon(0_45%,20%_68%,40%_30%,60%_48%,80%_12%,100%_26%,100%_100%,0_100%)] group-data-[variant=1]/sheet:after:bg-[#cce5e4]
  group-data-[variant=2]/sheet:after:[clip-path:polygon(0_75%,18%_25%,35%_48%,53%_10%,70%_40%,100%_15%,100%_100%,0_100%)] group-data-[variant=2]/sheet:after:bg-[#d7ddf6] group-data-[variant=3]/sheet:after:[clip-path:polygon(0_65%,15%_50%,32%_65%,50%_20%,67%_30%,85%_5%,100%_22%,100%_100%,0_100%)] group-data-[variant=3]/sheet:after:bg-[#d3e8f5]
`;

const overviewCardFooterClassName = `
  col-start-1 mt-1 flex items-center
  justify-between border-0 pt-[0.35rem] text-[#64748b]
  [&_small]:font-[650] [&_small]:text-[#3268ae]
`;

const overviewDeleteClassName = `
  pointer-events-none absolute end-[0.65rem] top-[0.65rem]
  z-1 bg-white/92! text-[#8a4050]! opacity-0
  shadow-[0_1px_5px_rgb(25_45_75/10%)] hover:bg-[#fff0f2]! hover:text-[#b4233e]! group-hover:pointer-events-auto
  group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100
`;

const overviewSimpleCardClassName = `
  grid! h-full w-full min-w-0
  justify-items-start gap-2.5 rounded-[14px]! border!
  border-[#dfe7f1]! bg-white! p-3! text-start
  text-[#111827]! no-underline shadow-[0_5px_18px_rgb(29_57_100/4%)] transition-[border-color,box-shadow,transform]
  duration-160 hover:-translate-y-0.5 hover:border-[#2453cf]! hover:shadow-[0_12px_28px_rgb(29_57_100/10%)]
  [&>strong]:px-[5px] [&>strong]:text-[15px]
`;

interface DashboardOverviewProps {
  mode?: 'overview' | 'reports';
  initialTab?: 'dashboards' | 'sheets';
  onOpen: (id: number) => void;
  onOpenChart: (id: number) => void;
  chartOpenError?: string;
  onCreateSheet: () => void;
  onOpenSemanticLayer: () => void;
  onOpenMarts: () => void;
}

export function DashboardOverview({
  mode = 'overview',
  initialTab = 'dashboards',
  onOpen,
  onOpenChart,
  chartOpenError,
  onCreateSheet,
  onOpenSemanticLayer,
  onOpenMarts,
}: DashboardOverviewProps) {
  const t = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const overview = useTranslations('overviewHome');
  const analytics = useTranslations('analytics');
  const datasets = useTranslations('datasetsLanding');
  const locale = useLocale();
  const { data: profile } = useGetUserProfile();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<{ id: number; title: string } | null>(null);
  const [deletingChart, setDeletingChart] = useState<{ id: number; title: string } | null>(null);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const createMenuRef = useRef<HTMLDivElement>(null);
  useOutsideClick(createMenuRef, () => setCreateMenuOpen(false), createMenuOpen);
  const dashboards = useQuery({
    queryKey: [...KEY_KPI_DASHBOARDS],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  const charts = useQuery({
    queryKey: [...KEY_KPI_CHARTS],
    queryFn: ({ signal }) => listKpiCharts(signal),
    meta: { errorPresentation: 'inline' },
  });
  const listing = useTranslations('dashboardListing');
  const displayName = profile?.first_name?.trim() || profile?.username?.trim();
  const formattedDate = new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-CA', {
    dateStyle: 'long',
  }).format(new Date());
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);
  const remove = useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: () => void client.invalidateQueries({ queryKey: [...KEY_KPI_DASHBOARDS] }),
  });
  const removeChart = useMutation({
    mutationFn: deleteKpiChart,
    onSuccess: (_, id) => {
      void client.invalidateQueries({ queryKey: [...KEY_KPI_CHARTS] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_CHART, id] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_DASHBOARDS] });
      setDeletingChart(null);
    },
  });
  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] bg-[#f5f8fc] [.workspace-editor-shell_&]:min-h-full">
      <div
        className={
          mode === 'reports'
            ? 'nb-reports-overview block min-h-full min-w-0 bg-[#f5f8fc] px-5 py-8'
            : 'block min-h-full min-w-0 bg-[#f5f8fc] px-5 py-8'
        }
      >
        <header
          className={
            mode === 'reports'
              ? 'mb-7 flex min-h-21 items-center justify-between gap-4 border-b border-[#dce5f0] pb-6 rtl:flex-row-reverse [@media(max-width:620px)]:items-start'
              : 'mb-7 flex min-h-21 items-center justify-between gap-4 border-b border-[#dce5f0] pb-6 rtl:flex-row-reverse [@media(max-width:620px)]:items-start'
          }
        >
          <div ref={createMenuRef} className={overviewCreateClassName}>
            <Button
              type="button"
              aria-expanded={createMenuOpen}
              onClick={() => setCreateMenuOpen((open) => !open)}
            >
              {overview('create')}
              <ChevronDown size={15} aria-hidden />
            </Button>
            {createMenuOpen && (
              <div className={overviewCreateMenuClassName}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    void navigate({
                      to: '/$locale/reports/dashboard/new',
                      params: { locale },
                    });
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
          <div className={overviewGreetingClassName}>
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
              <div className="flex items-center gap-4 [&_h1]:m-0 [&_p]:mt-[0.2rem] [&_p]:text-[0.9rem]">
                <span className={nbReportsPageIconClassName} aria-hidden>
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
        {(mode !== 'reports' || initialTab === 'dashboards') && (
          <section
            id={mode === 'reports' ? 'reports-dashboards-panel' : undefined}
            aria-labelledby="overview-dashboards-heading"
            className={overviewSectionClassName}
          >
            <header className={overviewSectionHeadingClassName}>
              <div>
                <h2 id="overview-dashboards-heading">{overview('dashboards')}</h2>
                <span>
                  {overview('itemCount', { count: formatCount(dashboards.data?.length ?? 0) })}
                </span>
              </div>
            </header>
            {dashboards.isPending && <p role="status">{t('loading')}</p>}
            {dashboards.isError && (
              <div className={overviewErrorClassName} role="alert">
                <p>{dashboards.error.message}</p>
                <Button type="button" variant="outline" onClick={() => void dashboards.refetch()}>
                  {workbook('catalogRetry')}
                </Button>
              </div>
            )}
            {remove.isError && <p role="alert">{remove.error.message}</p>}
            {!dashboards.isError && dashboards.data?.length === 0 && (
              <div className={overviewEmptyClassName}>
                <span className={overviewEmptyIconClassName} aria-hidden>
                  <LayoutDashboard size={28} />
                </span>
                <div className={overviewEmptyCopyClassName}>
                  <h3>{t('noDashboards')}</h3>
                  <p>{t('createFirstDashboard')}</p>
                </div>
              </div>
            )}
            <div id="overview-dashboards-grid" className={overviewGridClassName}>
              {dashboards.data?.map((dashboard) => (
                <article className={overviewCardClassName} key={dashboard.id}>
                  <button
                    className={overviewOpenClassName}
                    type="button"
                    aria-label={`${t('openDashboard')}: ${dashboard.title}`}
                    onClick={() => onOpen(dashboard.id)}
                  >
                    <span
                      className="group/preview mx-3 mt-3 grid h-37.5 gap-2 overflow-hidden rounded-xl border-0 bg-[#f3f5f8] p-2.5"
                      data-variant={dashboard.id % 4}
                      data-has-charts={dashboard.charts.length > 0 || undefined}
                      aria-hidden
                    >
                      <span className={overviewPreviewTilesClassName}>
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="flex min-h-0 gap-1.75 group-data-[variant=2]/preview:flex-row-reverse">
                        <span className={overviewPreviewBarsClassName}>
                          <i />
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                        <span className={overviewPreviewLineClassName} />
                      </span>
                    </span>
                    <span className="grid min-w-0 grid-cols-1 items-center gap-1.5 p-4 [&>strong]:min-w-0 [&>strong]:truncate [&>strong]:text-[0.95rem]">
                      <strong title={dashboard.title}>{dashboard.title}</strong>
                      <span className="col-start-1 truncate text-[0.82rem] text-[#62738e]">
                        {dashboard.description || t('openDashboard')}
                      </span>
                      <span className={overviewCardFooterClassName}>
                        <small>{t('chartCount', { count: dashboard.charts.length })}</small>
                      </span>
                    </span>
                  </button>
                  <IconTooltip label={workbook('deleteDashboardNamed', { name: dashboard.title })}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className={overviewDeleteClassName}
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
        {(mode !== 'reports' || initialTab === 'sheets') && (
          <section
            id={mode === 'reports' ? 'reports-sheets-panel' : undefined}
            aria-labelledby="overview-sheets-heading"
            className={overviewSectionClassName}
          >
            <header className={overviewSectionHeadingClassName}>
              <div>
                <h2 id="overview-sheets-heading">{overview('sheets')}</h2>
                {charts.data && (
                  <span>{overview('itemCount', { count: formatCount(charts.data.length) })}</span>
                )}
              </div>
            </header>
            {charts.isPending && <p role="status">{t('loading')}</p>}
            {charts.isError && (
              <div className={overviewErrorClassName} role="alert">
                <p>{listing('chartsUnavailable')}</p>
                <Button type="button" variant="outline" onClick={() => void charts.refetch()}>
                  {listing('retry')}
                </Button>
              </div>
            )}
            {chartOpenError && <p role="alert">{chartOpenError}</p>}
            {charts.data?.length ? (
              <div className={overviewGridClassName}>
                {charts.data.map((chart) => (
                  <article className="group relative min-w-0" key={chart.id}>
                    <button
                      className={overviewSimpleCardClassName}
                      type="button"
                      onClick={() => onOpenChart(chart.id)}
                    >
                      <span
                        className="group/sheet grid h-37.5 w-full place-items-center rounded-[10px] bg-[#f5f6f8] p-2.5 text-[#2647b1]"
                        data-variant={chart.id % 4}
                        aria-hidden="true"
                      >
                        <span className="flex size-full rounded-lg border border-[#e1e5eb] bg-white p-2.5 [&>span]:w-full [&>span]:border-0">
                          <span className={overviewPreviewLineClassName} />
                        </span>
                      </span>
                      <strong>{chart.title}</strong>
                      <span className="flex w-full items-center justify-between px-[5px] text-xs text-[#667892]">
                        <span>{chart.description || overview('openSheet')}</span>
                      </span>
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className={overviewDeleteClassName}
                      aria-label={`${workbook('deleteSavedChart')}: ${chart.title}`}
                      onClick={() => setDeletingChart({ id: chart.id, title: chart.title })}
                    >
                      <Trash2 size={15} aria-hidden />
                    </Button>
                  </article>
                ))}
              </div>
            ) : charts.data?.length === 0 ? (
              <div className={overviewEmptyClassName}>
                <span className={overviewEmptyIconClassName} aria-hidden>
                  <BarChart3 size={28} />
                </span>
                <div className={overviewEmptyCopyClassName}>
                  <h3>{overview('noSheets')}</h3>
                  <p>{analytics('noSheetsHelp')}</p>
                </div>
              </div>
            ) : null}
          </section>
        )}
        <Dialog open={Boolean(deletingChart)} onClose={() => setDeletingChart(null)}>
          <header>
            <DialogTitle>
              {workbook('deleteSavedChart')}: {deletingChart?.title}
            </DialogTitle>
          </header>
          <p>{workbook('confirmDeleteSavedChart')}</p>
          {removeChart.isError && <p role="alert">{removeChart.error.message}</p>}
          <footer dir="ltr" className="mt-4 flex justify-start gap-2">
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
          <footer dir="ltr" className="mt-4 flex justify-start gap-2">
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
}
