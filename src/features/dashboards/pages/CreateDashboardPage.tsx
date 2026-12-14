import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  Funnel,
  LayoutGrid,
  LineChart,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import { KEY_DASHBOARDS } from '@/features/dashboards/api/dashboard-api';
import {
  attachKpiChart,
  createKpiDashboard,
  getKpiChart,
  listKpiCharts,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_SHEETS,
} from '@/features/kpis/api/query-keys';
import { KpiResultView } from '@/features/kpis/organisms/KpiResultView';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function CreateDashboardPage() {
  const t = useTranslations('localWorkbook');
  const kpi = useTranslations('kpis');
  const builder = useTranslations('dashboardBuilder');
  const locale = useLocale();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [title, setTitle] = useState(builder('defaultTitle'));
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'sheets' | 'indicators'>('sheets');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [filterHelpOpen, setFilterHelpOpen] = useState(false);
  const [createdDashboardId, setCreatedDashboardId] = useState<number | null>(null);
  const [attachedIds, setAttachedIds] = useState<number[]>([]);

  const catalog = useQuery({
    queryKey: [...KEY_KPI_CHARTS],
    queryFn: ({ signal }) => listKpiCharts(signal),
  });
  const selectedCharts = useQueries({
    queries: selectedIds.map((id) => ({
      queryKey: [...KEY_KPI_CHART, id],
      queryFn: ({ signal }: { signal: AbortSignal }) => getKpiChart(id, signal),
      staleTime: 60_000,
    })),
  });
  const indicatorCharts = useQueries({
    queries: (catalog.data ?? []).map((chart) => ({
      queryKey: [...KEY_KPI_CHART, chart.id],
      queryFn: ({ signal }: { signal: AbortSignal }) => getKpiChart(chart.id, signal),
      enabled: activeTab === 'indicators',
      staleTime: 60_000,
    })),
  });
  const matchingCharts = useMemo(
    () =>
      (catalog.data ?? []).filter((chart) =>
        chart.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
      ),
    [catalog.data, search],
  );
  const availableIndicators = matchingCharts.filter((chart) => {
    const index = (catalog.data ?? []).findIndex((item) => item.id === chart.id);
    return indicatorCharts[index]?.data?.chart.info?.chart_type === 'number';
  });
  const visibleCharts = activeTab === 'sheets' ? matchingCharts : availableIndicators;
  const create = useMutation({
    mutationFn: async () => {
      const dashboardId =
        createdDashboardId ??
        (await createKpiDashboard({ title: title.trim(), description: '' })).id;
      if (createdDashboardId === null) setCreatedDashboardId(dashboardId);

      const attached = new Set(attachedIds);
      for (const chartId of selectedIds) {
        if (attached.has(chartId)) continue;
        await attachKpiChart(dashboardId, chartId);
        attached.add(chartId);
        setAttachedIds([...attached]);
      }
      return dashboardId;
    },
    onSuccess: (dashboardId) => {
      void invalidateQueries(KEY_DASHBOARDS);
      void client.invalidateQueries({ queryKey: [...KEY_KPI_DASHBOARDS] });
      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_CHARTS] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_SHEETS] });
      void navigate({
        to: '/$locale/reports/dashboard/$dashboardId',
        params: { locale, dashboardId: String(dashboardId) },
        replace: true,
      });
    },
  });

  const toggleChart = (id: number) =>
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((chartId) => chartId !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });

  return (
    <div className="nb-dashboard-builder-page" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
      <header className="nb-dashboard-builder-header">
        <div className="nb-dashboard-builder-title-group">
          <div className="nb-dashboard-builder-title-row">
            <h1>{builder('title')}</h1>
            <Link
              to="/$locale/reports"
              params={{ locale }}
              aria-label={builder('back')}
              className="nb-dashboard-builder-back"
            >
              {locale === 'fa' ? (
                <ArrowLeft size={20} aria-hidden />
              ) : (
                <ArrowRight size={20} aria-hidden />
              )}
            </Link>
          </div>
          <p>{builder('subtitle')}</p>
        </div>
        <Button
          type="button"
          disabled={!title.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          {builder('save')}
        </Button>
      </header>

      <div className="nb-dashboard-builder-layout">
        <main className="nb-dashboard-builder-canvas" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          <section className="nb-dashboard-builder-panel">
            <header className="nb-dashboard-builder-panel-heading">
              <div className="nb-dashboard-builder-panel-icon" aria-hidden>
                <LayoutGrid size={18} />
              </div>
              <div>
                <h2>{builder('canvas')}</h2>
                <p>{builder('canvasDescription')}</p>
              </div>
              <span className="nb-dashboard-builder-status">{builder('draft')}</span>
            </header>

            <div className="nb-dashboard-builder-settings">
              <label className="nb-dashboard-builder-name">
                <span>{builder('name')}</span>
                <Input
                  value={title}
                  maxLength={100}
                  aria-label={builder('name')}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                className="nb-dashboard-builder-filter-button"
                onClick={() => setFilterHelpOpen(true)}
              >
                {builder('filters')}
                <Funnel size={16} aria-hidden />
              </Button>
            </div>

            <section className="nb-dashboard-builder-slots" aria-label={builder('components')}>
              {[0, 1, 2].map((slot) => {
                const chartId = selectedIds[slot];
                const detailIndex = chartId === undefined ? -1 : selectedIds.indexOf(chartId);
                const detail = detailIndex < 0 ? undefined : selectedCharts[detailIndex];
                const chart = detail?.data?.chart;
                const result = detail?.data?.query;
                return (
                  <article
                    key={slot}
                    className={`nb-dashboard-builder-slot${slot === 2 ? 'nb-dashboard-builder-slot-wide' : ''}${chart ? 'is-filled' : ''}`}
                  >
                    {chart && result ? (
                      <>
                        <header className="nb-dashboard-builder-chart-heading">
                          <div>
                            <h3>{chart.title}</h3>
                            <p>{chart.description || builder('chartDescription')}</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={builder('removeChart', { name: chart.title })}
                            onClick={() => toggleChart(chart.id)}
                          >
                            <X size={15} aria-hidden />
                          </Button>
                        </header>
                        <div className="nb-dashboard-builder-chart-preview">
                          <KpiResultView
                            result={result}
                            title={chart.title}
                            kind={chart.info?.chart_type ?? 'bar'}
                            dashboard
                          />
                        </div>
                      </>
                    ) : chart ? (
                      <p role="status">{kpi('loading')}</p>
                    ) : (
                      <div className="nb-dashboard-builder-empty-slot">
                        <ChartNoAxesCombined size={36} strokeWidth={1.5} aria-hidden />
                        <span>{builder('emptySlot')}</span>
                        {detail?.isError && <p role="alert">{detail.error.message}</p>}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
            <footer className="nb-dashboard-builder-footer">
              <span>{builder('selectedCount', { count: selectedIds.length })}</span>
              <span>{builder('components')}</span>
            </footer>
            {create.isError && (
              <p className="nb-dashboard-builder-error" role="alert">
                {create.error.message}
              </p>
            )}
          </section>
        </main>

        <aside
          className="nb-dashboard-builder-library"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
          aria-label={builder('library')}
        >
          <header className="nb-dashboard-builder-library-heading">
            <h2>{builder('library')}</h2>
          </header>
          <div
            className="nb-dashboard-builder-tabs"
            role="tablist"
            aria-label={builder('libraryTypes')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'indicators'}
              onClick={() => setActiveTab('indicators')}
            >
              {builder('indicators')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sheets'}
              onClick={() => setActiveTab('sheets')}
            >
              {builder('sheets')}
            </button>
          </div>
          <label className="nb-dashboard-builder-search">
            <Search size={16} aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={builder('search')}
              aria-label={builder('search')}
            />
          </label>
          {activeTab === 'sheets' ? (
            <>
              <div className="nb-dashboard-builder-list-heading">
                <span>{builder('availableSheets')}</span>
                <span>{new Intl.NumberFormat(locale).format(matchingCharts.length)}</span>
              </div>
              {catalog.isPending && <p role="status">{kpi('loading')}</p>}
              {catalog.isError && (
                <p className="nb-dashboard-builder-error" role="alert">
                  {catalog.error.message}
                </p>
              )}
              {catalog.data?.length === 0 && <p>{builder('emptyLibrary')}</p>}
              <ul className="nb-dashboard-builder-list">
                {visibleCharts.map((chart) => {
                  const selected = selectedIds.includes(chart.id);
                  return (
                    <li key={chart.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        disabled={!selected && selectedIds.length >= 3}
                        onClick={() => toggleChart(chart.id)}
                      >
                        <span className="nb-dashboard-builder-chart-icon" aria-hidden>
                          <LineChart size={17} />
                        </span>
                        <span className="nb-dashboard-builder-chart-copy">
                          <strong>{chart.title}</strong>
                          <small>{chart.description || builder('chartDescription')}</small>
                        </span>
                        <span className="nb-dashboard-builder-add" aria-hidden>
                          {selected ? <Pencil size={15} /> : <Plus size={18} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {selectedIds.length >= 3 && (
                <p className="nb-dashboard-builder-limit">{builder('slotLimit')}</p>
              )}
            </>
          ) : (
            <>
              <div className="nb-dashboard-builder-list-heading">
                <span>{builder('availableIndicators')}</span>
                <span>{new Intl.NumberFormat(locale).format(availableIndicators.length)}</span>
              </div>
              {indicatorCharts.some((query) => query.isPending) && (
                <p role="status">{kpi('loading')}</p>
              )}
              <ul className="nb-dashboard-builder-list">
                {visibleCharts.map((chart) => {
                  const selected = selectedIds.includes(chart.id);
                  return (
                    <li key={chart.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        disabled={!selected && selectedIds.length >= 3}
                        onClick={() => toggleChart(chart.id)}
                      >
                        <span className="nb-dashboard-builder-chart-icon" aria-hidden>
                          <ChartNoAxesCombined size={17} />
                        </span>
                        <span className="nb-dashboard-builder-chart-copy">
                          <strong>{chart.title}</strong>
                          <small>{chart.description || builder('chartDescription')}</small>
                        </span>
                        <span className="nb-dashboard-builder-add" aria-hidden>
                          {selected ? <Pencil size={15} /> : <Plus size={18} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!indicatorCharts.some((query) => query.isPending) &&
                availableIndicators.length === 0 && (
                  <div className="nb-dashboard-builder-empty-library">
                    <ChartNoAxesCombined size={28} aria-hidden />
                    <p>{builder('emptyIndicators')}</p>
                  </div>
                )}
              {indicatorCharts.some((query) => query.isError) && (
                <p className="nb-dashboard-builder-error" role="alert">
                  {builder('indicatorLoadError')}
                </p>
              )}
            </>
          )}
        </aside>
      </div>

      <Dialog open={filterHelpOpen} onClose={() => setFilterHelpOpen(false)}>
        <header>
          <DialogTitle>{builder('filters')}</DialogTitle>
        </header>
        <p>{builder('filtersHelp')}</p>
        <footer className="app-confirm-actions">
          <Button type="button" onClick={() => setFilterHelpOpen(false)}>
            {t('back')}
          </Button>
        </footer>
      </Dialog>
    </div>
  );
}
