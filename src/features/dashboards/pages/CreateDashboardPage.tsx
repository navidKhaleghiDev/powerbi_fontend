import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  Funnel,
  LineChart,
  MoveDiagonal2,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import { toChartSheet } from '@/features/charts/lib/chart-mapping';
import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { KEY_DASHBOARDS } from '@/features/dashboards/api/dashboard-api';
import { defaultWorkbook } from '@/features/dashboards/lib/local-workbook';
import { readWorkbook, saveWorkbook } from '@/features/dashboards/lib/workbook-storage';
import {
  createKpiChart,
  createKpiChartFilter,
  attachKpiChart,
  createKpiDashboard,
  detachKpiChart,
  getKpiDashboard,
  getKpiChart,
  listKpiCharts,
  type KpiChartFilterSelection,
  type KpiChartType,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_SHEETS,
} from '@/features/kpis/api/query-keys';
import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function CreateDashboardPage({ dashboardId }: { dashboardId?: number }) {
  const local = useTranslations('localWorkbook');
  const kpi = useTranslations('kpis');
  const builder = useTranslations('dashboardBuilder');
  const locale = useLocale();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [title, setTitle] = useState(builder('defaultTitle'));
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'sheets' | 'indicators'>('sheets');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [managedDashboardIds, setManagedDashboardIds] = useState<number[]>([]);
  const [hydratedDashboardId, setHydratedDashboardId] = useState<number | null>(null);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [drawerView, setDrawerView] = useState<'filters' | 'widget'>('filters');
  const [activeWidgetId, setActiveWidgetId] = useState<number | null>(null);
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [draftFilterSelections, setDraftFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [widgetEdits, setWidgetEdits] = useState<
    Record<number, { title: string; type: KpiChartType }>
  >({});
  const [draftWidgetEdits, setDraftWidgetEdits] = useState<
    Record<number, { title: string; type: KpiChartType }>
  >({});
  const [widgetSizes, setWidgetSizes] = useState<Record<number, { width: 1 | 2; height: 1 | 2 }>>(
    {},
  );
  const [createdDashboardId, setCreatedDashboardId] = useState<number | null>(null);
  const [attachedIds, setAttachedIds] = useState<number[]>([]);
  const [createdWidgetIds, setCreatedWidgetIds] = useState<Record<number, number>>({});
  const [libraryWidth, setLibraryWidth] = useState(360);
  const resizeStart = useRef<{ clientX: number; width: number } | null>(null);
  const widgetResizeStart = useRef<{
    chartId: number;
    clientX: number;
    clientY: number;
    width: 1 | 2;
    height: 1 | 2;
  } | null>(null);
  const isEditing = dashboardId !== undefined;

  const dashboard = useQuery({
    queryKey: ['kpi-dashboard', dashboardId],
    queryFn: ({ signal }) => getKpiDashboard(dashboardId ?? 0, signal),
    enabled: isEditing,
  });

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
  if (dashboardId && dashboard.data?.id === dashboardId && hydratedDashboardId !== dashboardId) {
    const currentWorkbook = readWorkbook();
    const dashboardDraft = currentWorkbook?.dashboardDrafts[String(dashboardId)];
    const initialCharts = dashboard.data.charts;
    const initialWidgets = initialCharts.map((chart) => chart.id);
    setTitle(dashboard.data.title);
    setSelectedIds(initialWidgets);
    setManagedDashboardIds(initialCharts.map((chart) => chart.id));
    setWidgetSizes(
      Object.fromEntries(
        initialCharts.map((chart) => {
          const savedSize = dashboardDraft?.dashboardCards[`server-${chart.id}`];
          return [
            chart.id,
            {
              width: savedSize?.width === 4 ? 2 : 1,
              height: savedSize?.height === 2 ? 2 : 1,
            },
          ];
        }),
      ),
    );
    setHydratedDashboardId(dashboardId);
  }
  const filteredCharts = useQueries({
    queries: selectedIds.map((id, index) => {
      const chart = selectedCharts[index]?.data?.chart;
      const filterIds = new Set((chart?.chart_filters ?? []).map(({ id: filterId }) => filterId));
      const selections = filterSelections.filter((selection) => filterIds.has(selection.filter_id));
      return {
        queryKey: [...KEY_KPI_CHART, id, 'dashboard-builder', selections],
        queryFn: ({ signal }: { signal: AbortSignal }) => getKpiChart(id, signal, selections),
        enabled: Boolean(chart && selections.length),
        staleTime: 60_000,
      };
    }),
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
      const targetDashboardId =
        dashboardId ??
        createdDashboardId ??
        (await createKpiDashboard({ title: title.trim(), description: '' })).id;
      if (!isEditing && createdDashboardId === null) setCreatedDashboardId(targetDashboardId);

      const attached = new Set(attachedIds);
      const dashboardChartIds = { ...createdWidgetIds };
      if (isEditing) {
        const existingIds = new Set((dashboard.data?.charts ?? []).map((chart) => chart.id));
        for (const chartId of selectedIds) {
          if (attached.has(chartId)) continue;
          const chart = selectedCharts[selectedIds.indexOf(chartId)]?.data?.chart;
          const edit = widgetEdits[chartId];
          let targetChartId = dashboardChartIds[chartId] ?? chartId;
          if (
            chart &&
            edit &&
            dashboardChartIds[chartId] === undefined &&
            (edit.title.trim() !== chart.title || edit.type !== (chart.info?.chart_type ?? 'bar'))
          ) {
            const createdChart = await createKpiChart({
              table_name: chart.table_name,
              dimensions: chart.dimensions ?? [],
              measure: chart.measure,
              other_field: chart.other_field,
              operator: chart.operator,
              aggregation: chart.aggregation,
              join_table_name: chart.join_table_name,
              join_type: chart.join_type,
              join_left_column: chart.join_left_column,
              join_right_column: chart.join_right_column,
              limit: chart.limit,
              filters: chart.filters,
              title: edit.title.trim() || chart.title,
              description: chart.description ?? '',
              info: {
                ...chart.info,
                chart_type: edit.type,
                ...(edit.type !== (chart.info?.chart_type ?? chart.info?.type ?? 'bar')
                  ? { editor_chart_type: edit.type === 'number' ? 'text' : edit.type }
                  : {}),
              },
            });
            targetChartId = createdChart.id;
            dashboardChartIds[chartId] = targetChartId;
            for (const filter of chart.chart_filters ?? []) {
              await createKpiChartFilter({
                charts: [createdChart.id],
                title: filter.title,
                column: filter.column,
              });
            }
          }
          if (!existingIds.has(targetChartId))
            await attachKpiChart(targetDashboardId, targetChartId);
          if (existingIds.has(chartId) && targetChartId !== chartId) {
            await detachKpiChart(targetDashboardId, chartId);
          }
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
        for (const chartId of managedDashboardIds) {
          if (selectedIds.includes(chartId) || attached.has(chartId)) continue;
          await detachKpiChart(targetDashboardId, chartId);
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
      } else {
        for (const chartId of selectedIds) {
          if (attached.has(chartId)) continue;
          const chart = selectedCharts[selectedIds.indexOf(chartId)]?.data?.chart;
          const edit = widgetEdits[chartId];
          let dashboardChartId = dashboardChartIds[chartId] ?? chartId;
          if (
            chart &&
            edit &&
            dashboardChartIds[chartId] === undefined &&
            (edit.title.trim() !== chart.title || edit.type !== (chart.info?.chart_type ?? 'bar'))
          ) {
            const createdChart = await createKpiChart({
              table_name: chart.table_name,
              dimensions: chart.dimensions ?? [],
              measure: chart.measure,
              other_field: chart.other_field,
              operator: chart.operator,
              aggregation: chart.aggregation,
              join_table_name: chart.join_table_name,
              join_type: chart.join_type,
              join_left_column: chart.join_left_column,
              join_right_column: chart.join_right_column,
              limit: chart.limit,
              filters: chart.filters,
              title: edit.title.trim() || chart.title,
              description: chart.description ?? '',
              info: {
                ...chart.info,
                chart_type: edit.type,
                ...(edit.type !== (chart.info?.chart_type ?? chart.info?.type ?? 'bar')
                  ? { editor_chart_type: edit.type === 'number' ? 'text' : edit.type }
                  : {}),
              },
            });
            dashboardChartId = createdChart.id;
            dashboardChartIds[chartId] = dashboardChartId;
            for (const filter of chart.chart_filters ?? []) {
              await createKpiChartFilter({
                charts: [createdChart.id],
                title: filter.title,
                column: filter.column,
              });
            }
          }
          await attachKpiChart(targetDashboardId, dashboardChartId);
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
      }
      setCreatedWidgetIds(dashboardChartIds);
      return { dashboardId: targetDashboardId, chartIds: dashboardChartIds };
    },
    onSuccess: ({ dashboardId, chartIds }) => {
      const currentWorkbook =
        readWorkbook() ?? defaultWorkbook(local('sheetNumber', { number: 1 }));
      const dashboardCards = Object.fromEntries(
        selectedIds.map((chartId) => {
          const size = widgetSizes[chartId];
          return [
            `server-${chartIds[chartId] ?? chartId}`,
            {
              width: size?.width === 2 ? 4 : 2,
              height: size?.height ?? 1,
              order: selectedIds.indexOf(chartId),
            },
          ];
        }),
      );
      try {
        saveWorkbook({
          ...currentWorkbook,
          dashboardDrafts: {
            ...currentWorkbook.dashboardDrafts,
            [String(dashboardId)]: {
              dashboard: [],
              dashboardCards,
              dashboardNotes: [],
              refreshSeconds: currentWorkbook.refreshSeconds,
            },
          },
        });
      } catch {
        // The dashboard remains created even when browser layout storage is unavailable.
      }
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

  const placeChart = (id: number) => {
    if (selectedIds.includes(id)) return;
    setSelectedIds((current) => [...current, id]);
  };
  const removeChart = (id: number) => {
    if (!selectedIds.includes(id)) return;
    setSelectedIds((current) => current.filter((chartId) => chartId !== id));
  };

  const openFilterDrawer = () => {
    setDraftFilterSelections(filterSelections);
    setDraftWidgetEdits(widgetEdits);
    setDrawerView('filters');
    setActiveWidgetId(selectedIds[0] ?? null);
    setFilterDrawerOpen(true);
  };
  const openWidgetEditor = (id: number) => {
    setDraftFilterSelections(filterSelections);
    setDraftWidgetEdits(widgetEdits);
    setDrawerView('widget');
    setActiveWidgetId(id);
    setFilterDrawerOpen(true);
  };
  const applyDrawerChanges = () => {
    setFilterSelections(draftFilterSelections);
    setWidgetEdits(draftWidgetEdits);
    setFilterDrawerOpen(false);
  };
  const closeDrawer = () => setFilterDrawerOpen(false);
  const drawerCharts = selectedCharts.flatMap((query) => (query.data ? [query.data.chart] : []));
  const activeWidgetIndex = activeWidgetId === null ? -1 : selectedIds.indexOf(activeWidgetId);
  const activeWidgetChart =
    activeWidgetIndex < 0 ? undefined : selectedCharts[activeWidgetIndex]?.data?.chart;
  const activeWidgetEdit = activeWidgetChart
    ? (draftWidgetEdits[activeWidgetChart.id] ?? {
        title: activeWidgetChart.title,
        type: activeWidgetChart.info?.chart_type ?? activeWidgetChart.info?.type ?? 'bar',
      })
    : undefined;
  const chartTypeOptions: KpiChartType[] = ['bar', 'line', 'pie', 'table', 'number'];

  const backLink = (
    <Link
      to="/$locale/reports"
      params={{ locale }}
      aria-label={builder('back')}
      className="nb-dashboard-builder-back"
    >
      {locale === 'fa' ? <ArrowLeft size={20} aria-hidden /> : <ArrowRight size={20} aria-hidden />}
    </Link>
  );
  const titleHeading = <h1>{builder(isEditing ? 'editTitle' : 'title')}</h1>;

  return (
    <div className="nb-dashboard-builder-page" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
      <header className="nb-dashboard-builder-header">
        <div className="nb-dashboard-builder-title-group">
          <div className="nb-dashboard-builder-title-row">
            {locale === 'fa' ? (
              <>
                {backLink}
                {titleHeading}
              </>
            ) : (
              <>
                {titleHeading}
                {backLink}
              </>
            )}
          </div>
          <p>{builder(isEditing ? 'editSubtitle' : 'subtitle')}</p>
        </div>
        <Button
          type="button"
          disabled={
            !title.trim() ||
            selectedIds.length === 0 ||
            selectedCharts.some((query) => !query.data) ||
            create.isPending ||
            (isEditing &&
              (dashboard.isPending || dashboard.isError || hydratedDashboardId !== dashboardId))
          }
          onClick={() => create.mutate()}
        >
          {builder(isEditing ? 'saveChanges' : 'finish')}
        </Button>
      </header>

      <div
        className="nb-dashboard-builder-layout"
        style={{ '--nb-dashboard-library-width': `${libraryWidth}px` } as CSSProperties}
      >
        <main className="nb-dashboard-builder-canvas" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          <section className="nb-dashboard-builder-panel">
            <div className="nb-dashboard-builder-settings">
              <label className="nb-dashboard-builder-name">
                <span>{builder('name')}</span>
                <Input
                  value={title}
                  maxLength={100}
                  aria-label={builder('name')}
                  readOnly={isEditing}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                className="nb-dashboard-builder-filter-button"
                disabled={selectedIds.length === 0}
                onClick={openFilterDrawer}
              >
                {builder('filters')}
                <Funnel size={16} aria-hidden />
              </Button>
            </div>

            {isEditing && dashboard.isPending && <p role="status">{kpi('loading')}</p>}
            {isEditing && dashboard.isError && (
              <p className="nb-dashboard-builder-error" role="alert">
                {dashboard.error.message}
              </p>
            )}
            <section className="nb-dashboard-builder-slots" aria-label={builder('components')}>
              {selectedIds.length === 0 ? (
                <div className="nb-dashboard-builder-empty-canvas">
                  <ChartNoAxesCombined size={36} strokeWidth={1.5} aria-hidden />
                  <span>{builder('emptyCanvas')}</span>
                </div>
              ) : (
                <div className="nb-dashboard-builder-items">
                  {selectedIds.map((chartId) => {
                    const detailIndex = selectedIds.indexOf(chartId);
                    const detail = selectedCharts[detailIndex];
                    const chart = detail?.data?.chart;
                    const result = detail?.data?.query;
                    const visibleResult = filteredCharts[detailIndex]?.data?.query ?? result;
                    const chartTitle = chart ? (widgetEdits[chart.id]?.title ?? chart.title) : '';
                    const chartType = chart
                      ? (widgetEdits[chart.id]?.type ??
                        chart.info?.chart_type ??
                        chart.info?.type ??
                        'bar')
                      : 'bar';
                    const size = chart ? widgetSizes[chart.id] : undefined;
                    const widgetWidth = size?.width ?? 2;
                    const widgetHeight = size?.height ?? 1;

                    if (!chart || !visibleResult) {
                      return (
                        <article
                          key={chartId}
                          className="nb-dashboard-builder-widget nb-dashboard-builder-widget-loading"
                          style={{
                            gridColumn: `span ${widgetWidth}`,
                            gridRow: `span ${widgetHeight}`,
                          }}
                        >
                          {detail?.isError ? (
                            <p className="nb-dashboard-builder-error" role="alert">
                              {detail.error.message}
                            </p>
                          ) : (
                            <p role="status">{kpi('loading')}</p>
                          )}
                        </article>
                      );
                    }

                    return (
                      <article
                        key={chart.id}
                        className="nb-dashboard-builder-widget"
                        style={{
                          gridColumn: `span ${widgetWidth}`,
                          gridRow: `span ${widgetHeight}`,
                        }}
                      >
                        <header className="nb-dashboard-builder-chart-heading">
                          <div className="nb-dashboard-builder-chart-title">
                            <h3>{chartTitle}</h3>
                          </div>
                          <div className="nb-dashboard-builder-chart-actions">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={builder('editWidget', { name: chartTitle })}
                              onClick={() => openWidgetEditor(chart.id)}
                            >
                              <Pencil size={15} aria-hidden />
                            </Button>
                            <button
                              type="button"
                              className="nb-dashboard-builder-widget-resize"
                              aria-label={builder('resizeWidget', { name: chartTitle })}
                              onPointerDown={(event) => {
                                event.preventDefault();
                                event.currentTarget.setPointerCapture(event.pointerId);
                                widgetResizeStart.current = {
                                  chartId: chart.id,
                                  clientX: event.clientX,
                                  clientY: event.clientY,
                                  width: widgetWidth,
                                  height: widgetHeight,
                                };
                              }}
                              onPointerMove={(event) => {
                                const start = widgetResizeStart.current;
                                if (!start || start.chartId !== chart.id) return;
                                const deltaX = event.clientX - start.clientX;
                                const deltaY = event.clientY - start.clientY;
                                const width: 1 | 2 =
                                  Math.abs(deltaX) < 64 ? start.width : deltaX > 0 ? 2 : 1;
                                const height: 1 | 2 =
                                  Math.abs(deltaY) < 64 ? start.height : deltaY > 0 ? 2 : 1;
                                setWidgetSizes((current) => {
                                  const currentSize = current[chart.id];
                                  if (
                                    currentSize?.width === width &&
                                    currentSize?.height === height
                                  )
                                    return current;
                                  return { ...current, [chart.id]: { width, height } };
                                });
                              }}
                              onPointerUp={() => {
                                widgetResizeStart.current = null;
                              }}
                              onPointerCancel={() => {
                                widgetResizeStart.current = null;
                              }}
                            >
                              <MoveDiagonal2 size={15} aria-hidden />
                            </button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={builder('removeChart', { name: chartTitle })}
                              onClick={() => removeChart(chart.id)}
                            >
                              <X size={15} aria-hidden />
                            </Button>
                          </div>
                        </header>
                        <div className="nb-dashboard-builder-chart-preview">
                          <WorkbookResult
                            sheet={{
                              ...toChartSheet(chart, `builder-chart-${chart.id}`),
                              ...(widgetEdits[chart.id]?.type &&
                              chartType !== (chart.info?.chart_type ?? chart.info?.type ?? 'bar')
                                ? { chart: chartType === 'number' ? 'text' : chartType }
                                : {}),
                              widgetTitle: chartTitle,
                            }}
                            queryResult={visibleResult}
                            dashboard
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
            {create.isError && (
              <p className="nb-dashboard-builder-error" role="alert">
                {create.error.message}
              </p>
            )}
          </section>
        </main>

        <div
          className="nb-dashboard-builder-resizer"
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={builder('resizeLibrary')}
          aria-valuemin={260}
          aria-valuemax={640}
          aria-valuenow={libraryWidth}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            resizeStart.current = { clientX: event.clientX, width: libraryWidth };
          }}
          onPointerMove={(event) => {
            if (!resizeStart.current) return;
            const delta = resizeStart.current.clientX - event.clientX;
            setLibraryWidth(Math.min(640, Math.max(260, resizeStart.current.width + delta)));
          }}
          onPointerUp={() => {
            resizeStart.current = null;
          }}
          onPointerCancel={() => {
            resizeStart.current = null;
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              setLibraryWidth((width) => Math.min(640, width + 16));
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              setLibraryWidth((width) => Math.max(260, width - 16));
            } else if (event.key === 'Home') {
              event.preventDefault();
              setLibraryWidth(260);
            } else if (event.key === 'End') {
              event.preventDefault();
              setLibraryWidth(640);
            }
          }}
        />

        <aside
          className="nb-dashboard-builder-library"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
          aria-label={builder('library')}
        >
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
                        aria-label={builder(selected ? 'widgetSelected' : 'addWidget', {
                          name: chart.title,
                        })}
                        onClick={() => placeChart(chart.id)}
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
                        aria-label={builder(selected ? 'widgetSelected' : 'addWidget', {
                          name: chart.title,
                        })}
                        onClick={() => placeChart(chart.id)}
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

      <Dialog open={filterDrawerOpen} onClose={closeDrawer} className="nb-dashboard-builder-drawer">
        <div className="nb-dashboard-builder-drawer-shell" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          <header className="nb-dashboard-builder-drawer-header">
            <div>
              <DialogTitle>
                {drawerView === 'widget' && activeWidgetChart
                  ? builder('editWidget', {
                      name: activeWidgetEdit?.title ?? activeWidgetChart.title,
                    })
                  : builder('filters')}
              </DialogTitle>
              <p>
                {drawerView === 'widget' && activeWidgetChart ? activeWidgetChart.title : title}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="nb-dashboard-builder-drawer-close"
              aria-label={builder('closeDrawer')}
              onClick={closeDrawer}
            >
              <X size={20} aria-hidden />
            </Button>
          </header>
          <div className="nb-dashboard-builder-drawer-body">
            {drawerView === 'filters' ? (
              <>
                <section className="nb-dashboard-builder-drawer-section">
                  <h3>{builder('filters')}</h3>
                  {drawerCharts.length ? (
                    <DashboardFilterControls
                      charts={drawerCharts}
                      selections={draftFilterSelections}
                      onChange={setDraftFilterSelections}
                    />
                  ) : (
                    <p>{builder('filtersEmpty')}</p>
                  )}
                </section>
                <section className="nb-dashboard-builder-drawer-section">
                  <h3>{builder('dashboardWidgets')}</h3>
                  <ul className="nb-dashboard-builder-drawer-widget-list">
                    {selectedIds.map((id, index) => {
                      const chart = selectedCharts[index]?.data?.chart;
                      const name = widgetEdits[id]?.title ?? chart?.title ?? kpi('loading');
                      return (
                        <li key={id}>
                          <button type="button" onClick={() => openWidgetEditor(id)}>
                            <span>{name}</span>
                            <Pencil size={16} aria-hidden />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </>
            ) : activeWidgetChart && activeWidgetEdit ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="nb-dashboard-builder-drawer-back"
                  onClick={() => setDrawerView('filters')}
                >
                  {builder('backToFilters')}
                </Button>
                <label className="nb-dashboard-builder-drawer-field">
                  <span>{builder('widgetTitle')}</span>
                  <Input
                    value={activeWidgetEdit.title}
                    maxLength={100}
                    onChange={(event) =>
                      setDraftWidgetEdits((current) => ({
                        ...current,
                        [activeWidgetChart.id]: {
                          ...activeWidgetEdit,
                          title: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
                <label className="nb-dashboard-builder-drawer-field">
                  <span>{builder('widgetType')}</span>
                  <SelectField
                    value={activeWidgetEdit.type}
                    onValueChange={(value) =>
                      setDraftWidgetEdits((current) => ({
                        ...current,
                        [activeWidgetChart.id]: {
                          ...activeWidgetEdit,
                          type: value as KpiChartType,
                        },
                      }))
                    }
                  >
                    {chartTypeOptions.map((type) => (
                      <SelectOption key={type} value={type}>
                        {kpi(`chartTypes.${type}`)}
                      </SelectOption>
                    ))}
                  </SelectField>
                </label>
                <section className="nb-dashboard-builder-drawer-section">
                  <h3>{builder('dataSource')}</h3>
                  <div className="nb-dashboard-builder-drawer-source">
                    <LineChart size={18} aria-hidden />
                    <div>
                      <strong>{activeWidgetChart.title}</strong>
                      <span>{activeWidgetChart.table_name}</span>
                    </div>
                  </div>
                </section>
              </>
            ) : (
              <p role="status">{kpi('loading')}</p>
            )}
          </div>
          <footer className="nb-dashboard-builder-drawer-actions">
            <Button type="button" onClick={applyDrawerChanges}>
              {drawerView === 'filters' ? builder('applyFilters') : builder('applyChanges')}
            </Button>
            <Button type="button" variant="outline" onClick={closeDrawer}>
              {builder('cancel')}
            </Button>
          </footer>
        </div>
      </Dialog>
    </div>
  );
}
