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
import { DashboardFilterForm } from '@/features/dashboards/components/DashboardFilterForm';
import { defaultWorkbook } from '@/features/dashboards/lib/local-workbook';
import { readWorkbook, saveWorkbook } from '@/features/dashboards/lib/workbook-storage';
import {
  attachIndicator,
  detachIndicator,
  getIndicator,
  KEY_INDICATOR,
  KEY_INDICATORS,
  useGetDashboardIndicators,
  useGetIndicators,
} from '@/features/kpis/api/indicator-api';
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
  type KpiOrderDirection,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_SHEETS,
} from '@/features/kpis/api/query-keys';
import { ResizableIndicatorCard } from '@/features/kpis/components/ResizableIndicatorCard';
import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

import { DashboardGrid, DashboardGridItem } from '../components/DashboardGrid';
import { normalizeLayout, type DashboardLayout } from '../lib/dashboard-layout';

export function CreateDashboardPage({ dashboardId }: { dashboardId?: number }) {
  const local = useTranslations('localWorkbook');
  const kpi = useTranslations('kpis');
  const management = useTranslations('chartManagement');
  const builder = useTranslations('dashboardBuilder');
  const locale = useLocale();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [title, setTitle] = useState(builder('defaultTitle'));
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'sheets' | 'indicators'>('sheets');
  const [selectedIndicatorIds, setSelectedIndicatorIds] = useState<number[]>([]);
  const [persistedIndicatorIds, setPersistedIndicatorIds] = useState<number[]>([]);
  const [indicatorsHydrated, setIndicatorsHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [managedDashboardIds, setManagedDashboardIds] = useState<number[]>([]);
  const [hydratedDashboardId, setHydratedDashboardId] = useState<number | null>(null);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [creatingFilter, setCreatingFilter] = useState(false);
  const [drawerView, setDrawerView] = useState<'filters' | 'widget'>('filters');
  const [activeWidgetId, setActiveWidgetId] = useState<number | null>(null);
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [chartOrders, setChartOrders] = useState<Record<number, KpiOrderDirection>>({});
  const [draftFilterSelections, setDraftFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [widgetEdits, setWidgetEdits] = useState<
    Record<number, { title: string; type: KpiChartType }>
  >({});
  const [draftWidgetEdits, setDraftWidgetEdits] = useState<
    Record<number, { title: string; type: KpiChartType }>
  >({});
  const [indicatorSizes, setIndicatorSizes] = useState<
    Record<number, { width: number; height: number }>
  >({});
  const [widgetSizes, setWidgetSizes] = useState<Record<number, { width: number; height: number }>>(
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
    width: number;
    height: number;
    columnWidth: number;
  } | null>(null);
  const isEditing = dashboardId !== undefined;
  const [gridDraft, setGridDraft] = useState<DashboardLayout>({
    version: 1,
    columns: 4,
    items: [],
  });
  const gridLayout = normalizeLayout(gridDraft, [
    ...selectedIndicatorIds.map((id) => ({ type: 'indicator' as const, id })),
    ...selectedIds.map((id) => ({ type: 'chart' as const, id })),
  ]);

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
              width: Math.min(4, Math.max(1, savedSize?.width ?? 4)),
              height: Math.min(4, Math.max(1, savedSize?.height ?? 1)),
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
        queryKey: [...KEY_KPI_CHART, id, 'dashboard-builder', selections, chartOrders[id] ?? 'asc'],
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          getKpiChart(id, signal, selections, chartOrders[id] ?? 'asc'),
        enabled: Boolean(chart && (selections.length || chartOrders[id])),
        staleTime: 60_000,
      };
    }),
  });
  const dashboardIndicators = useGetDashboardIndicators(dashboardId);
  if (isEditing && dashboardIndicators.data && !indicatorsHydrated) {
    const ids = dashboardIndicators.data.map(({ indicator }) => indicator.id);
    setSelectedIndicatorIds((current) => [...new Set([...ids, ...current])]);
    setPersistedIndicatorIds(ids);
    const savedCards = readWorkbook()?.dashboardDrafts[String(dashboardId)]?.dashboardCards;
    setIndicatorSizes(
      Object.fromEntries(
        ids.map((id) => [id, savedCards?.[`indicator-${id}`] ?? { width: 1, height: 1 }]),
      ),
    );
    setIndicatorsHydrated(true);
  }
  const selectedIndicators = useQueries({
    queries: selectedIndicatorIds.map((id) => ({
      queryKey: [...KEY_INDICATOR, String(id)],
      queryFn: ({ signal }: { signal: AbortSignal }) => getIndicator(id, signal),
      meta: { errorPresentation: 'inline' },
    })),
  });
  const indicators = useGetIndicators(0, activeTab === 'indicators', 100);
  const matchingCharts = useMemo(
    () =>
      (catalog.data ?? []).filter((chart) =>
        chart.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
      ),
    [catalog.data, search],
  );
  const availableIndicators = (indicators.data?.results ?? []).filter((indicator) =>
    indicator.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const create = useMutation({
    mutationFn: async () => {
      let targetDashboardId = dashboardId ?? createdDashboardId ?? 0;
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
            dashboardChartIds[chartId] = createdChart.id;
            setCreatedWidgetIds({ ...dashboardChartIds });
            for (const filter of chart.chart_filters ?? []) {
              await createKpiChartFilter({
                charts: [createdChart.id],
                title: filter.title,
                column: filter.column,
              });
            }
          }
        }
        if (!targetDashboardId) {
          const layout = {
            ...gridLayout,
            items: gridLayout.items.map((item) =>
              item.type === 'chart' ? { ...item, id: dashboardChartIds[item.id] ?? item.id } : item,
            ),
          };
          targetDashboardId = (
            await createKpiDashboard({ title: title.trim(), description: '', layout })
          ).id;
          setCreatedDashboardId(targetDashboardId);
        }
        for (const chartId of selectedIds) {
          if (attached.has(chartId)) continue;
          await attachKpiChart(targetDashboardId, dashboardChartIds[chartId] ?? chartId);
          attached.add(chartId);
          setAttachedIds([...attached]);
        }
      }
      setCreatedWidgetIds(dashboardChartIds);
      let persistedIndicators = [...persistedIndicatorIds];
      for (const indicatorId of selectedIndicatorIds) {
        if (persistedIndicators.includes(indicatorId)) continue;
        await attachIndicator(targetDashboardId, indicatorId);
        persistedIndicators = [...persistedIndicators, indicatorId];
        setPersistedIndicatorIds([...persistedIndicators]);
      }
      for (const indicatorId of persistedIndicators) {
        if (selectedIndicatorIds.includes(indicatorId)) continue;
        await detachIndicator(targetDashboardId, indicatorId);
        persistedIndicators = persistedIndicators.filter((id) => id !== indicatorId);
        setPersistedIndicatorIds([...persistedIndicators]);
      }
      if (!isEditing) {
        const persisted = await getKpiDashboard(targetDashboardId);
        if (
          !persisted.layout ||
          typeof persisted.layout !== 'object' ||
          !('version' in persisted.layout) ||
          persisted.layout.version !== 1
        )
          throw new Error(builder('layoutNotPersisted'));
      }
      return { dashboardId: targetDashboardId, chartIds: dashboardChartIds };
    },
    onSuccess: ({ dashboardId, chartIds }) => {
      const currentWorkbook =
        readWorkbook() ?? defaultWorkbook(local('sheetNumber', { number: 1 }));
      const dashboardCards = Object.fromEntries([
        ...selectedIndicatorIds.map(
          (id) => [`indicator-${id}`, indicatorSizes[id] ?? { width: 1, height: 1 }] as const,
        ),
        ...selectedIds.map((chartId) => {
          const size = widgetSizes[chartId];
          return [
            `server-${chartIds[chartId] ?? chartId}`,
            {
              width: size?.width ?? 4,
              height: size?.height ?? 1,
              order: selectedIds.indexOf(chartId),
            },
          ] as const;
        }),
      ]);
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
      void invalidateQueries(KEY_INDICATORS);
      void invalidateQueries(KEY_INDICATOR);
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
    setCreatingFilter(false);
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
      className="grid size-9 place-items-center rounded-md text-[#64748b] no-underline hover:bg-[#e8edf5] hover:text-[#2647b1]"
    >
      {locale === 'fa' ? <ArrowRight size={20} aria-hidden /> : <ArrowLeft size={20} aria-hidden />}
    </Link>
  );
  const titleHeading = <h1>{builder(isEditing ? 'editTitle' : 'title')}</h1>;

  return (
    <div
      className="nb-dashboard-builder-page flex h-full min-h-0 flex-col gap-4 overflow-hidden bg-[#f4f7fa] px-6 pt-5 pb-6 text-[#111827] [@media(max-width:720px)]:overflow-auto [@media(max-width:720px)]:px-3"
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <header className="flex min-h-14 items-center justify-between gap-4 border-b border-[#e5e7eb] px-1 pb-2 [&>[data-slot=button]]:min-h-10! [&>[data-slot=button]]:rounded-lg [&>[data-slot=button]]:bg-[#2647b1]! [&>[data-slot=button]]:px-5! [&>[data-slot=button]]:text-sm [&>[data-slot=button]]:text-white! [&>button[data-slot=button]]:border-[#2647b1]! [&>button[data-slot=button]:hover]:bg-[#1c3998]! [@media(max-width:520px)]:items-start [@media(max-width:520px)]:pt-3 [@media(max-width:520px)]:[&>[data-slot=button]]:px-3!">
        <div className="grid min-w-0 gap-0.5 [&>p]:m-0 [&>p]:text-xs [&>p]:leading-[1.3] [&>p]:text-[#4b5563] [@media(max-width:520px)]:[&>p]:max-w-96">
          <div className="flex items-center gap-2 [&>h1]:m-0 [&>h1]:text-xl [&>h1]:leading-tight [&>h1]:font-semibold [&>h1]:text-[#111827]">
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
            (selectedIds.length === 0 && selectedIndicatorIds.length === 0) ||
            selectedIndicators.some((query) => !query.data) ||
            (isEditing && (!indicatorsHydrated || dashboardIndicators.isError)) ||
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
        className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_8px_minmax(260px,var(--nb-dashboard-library-width,360px))] gap-2 [direction:ltr] [@media(max-width:720px)]:grid-cols-[minmax(0,1fr)]"
        style={{ '--nb-dashboard-library-width': `${libraryWidth}px` } as CSSProperties}
      >
        <main
          inert={create.isPending || (!isEditing && createdDashboardId !== null)}
          className="flex min-h-0 min-w-0 flex-col [@media(max-width:720px)]:row-start-1"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
        >
          <section className="flex min-h-0 flex-1 flex-col gap-4 rounded-[4px] border border-[#e5e7eb] bg-white p-5 [@media(max-width:520px)]:p-3">
            <div className="flex items-end gap-4 [@media(max-width:520px)]:flex-col [@media(max-width:520px)]:items-stretch">
              <label className="grid flex-1 gap-1 text-sm text-[#4b5563] [&_[data-slot=input]]:h-10 [&_[data-slot=input]]:rounded-lg [&_[data-slot=input]]:border-[#d1d5db]! [&_[data-slot=input]]:bg-white! [&_[data-slot=input]]:px-3 [&_[data-slot=input]]:py-2 [&_[data-slot=input]]:text-sm [&_[data-slot=input]]:text-[#111827]!">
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
                className="min-h-10! gap-2 rounded-lg border! border-[#2453cf]! bg-white! px-4.5! text-sm text-[#2647b1]! hover:bg-[#edf3ff]!"
                disabled={selectedIds.length === 0}
                onClick={openFilterDrawer}
              >
                {builder('filters')}
                <Funnel size={16} aria-hidden />
              </Button>
            </div>

            {drawerCharts.some((chart) => (chart.chart_filters ?? []).length > 0) && (
              <section
                aria-label={builder('filters')}
                className="grid max-h-48 flex-none gap-2 overflow-y-auto rounded-md border border-border-subtle bg-surface-subtle p-3"
              >
                <h2 className="m-0 text-sm font-medium text-text-secondary">
                  {builder('filters')}
                </h2>
                <DashboardFilterControls
                  charts={drawerCharts}
                  selections={filterSelections}
                  onChange={setFilterSelections}
                />
              </section>
            )}

            {isEditing && dashboard.isPending && <p role="status">{kpi('loading')}</p>}
            {isEditing && dashboardIndicators.isError && (
              <p role="alert">{builder('indicatorLoadError')}</p>
            )}
            {isEditing && dashboard.isError && (
              <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
                {dashboard.error.message}
              </p>
            )}
            <section
              className="block min-h-0 flex-1 overflow-auto rounded-md border border-[#e5e7eb] bg-[#f9fafb] p-3 [@media(max-width:520px)]:min-h-0 [@media(max-width:720px)]:min-h-120"
              aria-label={builder('components')}
            >
              {selectedIds.length === 0 && selectedIndicatorIds.length === 0 ? (
                <div className="grid min-h-full content-center justify-items-center gap-2 p-6 text-center text-[#94a3b8]">
                  <ChartNoAxesCombined size={36} strokeWidth={1.5} aria-hidden />
                  <span>{builder('emptyCanvas')}</span>
                </div>
              ) : (
                <DashboardGrid
                  legacy={isEditing}
                  layout={gridLayout}
                  onChange={
                    !isEditing && !create.isPending && !createdDashboardId
                      ? setGridDraft
                      : undefined
                  }
                >
                  <div className="grid min-w-0 grid-cols-12 gap-3">
                    {selectedIndicatorIds.map((id, index) => {
                      const detail = selectedIndicators[index];
                      const name = detail?.data?.indicator.title ?? kpi('loading');
                      return detail?.data ? (
                        <DashboardGridItem key={id} type="indicator" id={id}>
                          <ResizableIndicatorCard
                            detail={detail.data}
                            size={indicatorSizes[id] ?? { width: 1, height: 1 }}
                            onResize={
                              isEditing
                                ? (size) =>
                                    setIndicatorSizes((current) => ({ ...current, [id]: size }))
                                : undefined
                            }
                            onRemove={() =>
                              setSelectedIndicatorIds((current) =>
                                current.filter((item) => item !== id),
                              )
                            }
                          />
                        </DashboardGridItem>
                      ) : (
                        <p
                          key={id}
                          className="col-span-full"
                          role={detail?.isError ? 'alert' : 'status'}
                        >
                          {detail?.isError ? builder('indicatorLoadError') : name}
                        </p>
                      );
                    })}
                  </div>
                  <div className="grid auto-rows-[220px] grid-cols-4 content-start gap-3 [@media(max-width:520px)]:grid-cols-1">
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
                      const widgetWidth = size?.width ?? 4;
                      const widgetHeight = size?.height ?? 1;

                      if (!chart || !visibleResult) {
                        return (
                          <DashboardGridItem key={chartId} type="chart" id={chartId}>
                            <article
                              className="relative flex min-h-55 min-w-0 flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-[#b4c1d1] bg-white p-3 text-[#64748b] [@media(max-width:520px)]:col-span-full!"
                              style={{
                                gridColumn: `span ${widgetWidth}`,
                                gridRow: `span ${widgetHeight}`,
                              }}
                            >
                              {detail?.isError ? (
                                <p
                                  className="m-0 text-xs leading-normal text-[#b42332]"
                                  role="alert"
                                >
                                  {detail.error.message}
                                </p>
                              ) : (
                                <p role="status">{kpi('loading')}</p>
                              )}
                            </article>
                          </DashboardGridItem>
                        );
                      }

                      return (
                        <DashboardGridItem key={chart.id} type="chart" id={chart.id}>
                          <article
                            className="relative flex min-h-55 min-w-0 flex-col overflow-hidden rounded-md border border-dashed border-[#b4c1d1] bg-white [@media(max-width:520px)]:col-span-full!"
                            style={{
                              gridColumn: `span ${widgetWidth}`,
                              gridRow: `span ${widgetHeight}`,
                            }}
                          >
                            <header className="flex min-h-[53px] items-center justify-between gap-1.5 bg-white px-2.5 py-1.5 [&_h3]:m-0 [&_h3]:truncate [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#111827]">
                              <div className="min-w-0 flex-1">
                                <h3>{chartTitle}</h3>
                              </div>
                              <div className="flex flex-none items-center gap-1">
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
                                  className="absolute end-1.5 bottom-1.5 z-1 grid size-7 cursor-nwse-resize touch-none place-items-center rounded-[5px] border border-[#dbe3ee] bg-white text-[#64748b] hover:border-[#93c5fd] hover:text-[#2647b1] focus-visible:border-[#93c5fd] focus-visible:text-[#2647b1] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2453cf]"
                                  hidden={!isEditing}
                                  aria-label={builder('resizeWidget', { name: chartTitle })}
                                  onKeyDown={(event) => {
                                    const horizontal =
                                      event.key === 'ArrowRight'
                                        ? 1
                                        : event.key === 'ArrowLeft'
                                          ? -1
                                          : 0;
                                    const vertical =
                                      event.key === 'ArrowDown'
                                        ? 1
                                        : event.key === 'ArrowUp'
                                          ? -1
                                          : 0;
                                    if (!horizontal && !vertical) return;
                                    event.preventDefault();
                                    setWidgetSizes((current) => ({
                                      ...current,
                                      [chart.id]: {
                                        width: Math.min(
                                          4,
                                          Math.max(
                                            1,
                                            widgetWidth + horizontal * (locale === 'fa' ? -1 : 1),
                                          ),
                                        ),
                                        height: Math.min(4, Math.max(1, widgetHeight + vertical)),
                                      },
                                    }));
                                  }}
                                  onPointerDown={(event) => {
                                    event.preventDefault();
                                    event.currentTarget.setPointerCapture(event.pointerId);
                                    widgetResizeStart.current = {
                                      chartId: chart.id,
                                      clientX: event.clientX,
                                      clientY: event.clientY,
                                      width: widgetWidth,
                                      height: widgetHeight,
                                      columnWidth:
                                        (event.currentTarget.closest('article')?.parentElement
                                          ?.clientWidth ?? 400) / 4,
                                    };
                                  }}
                                  onPointerMove={(event) => {
                                    const start = widgetResizeStart.current;
                                    if (!start || start.chartId !== chart.id) return;
                                    const deltaX =
                                      (event.clientX - start.clientX) * (locale === 'fa' ? -1 : 1);
                                    const deltaY = event.clientY - start.clientY;
                                    const width = Math.min(
                                      4,
                                      Math.max(
                                        1,
                                        start.width + Math.round(deltaX / start.columnWidth),
                                      ),
                                    );
                                    const height = Math.min(
                                      4,
                                      Math.max(1, start.height + Math.round(deltaY / 232)),
                                    );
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
                            <div className="flex min-h-0 min-w-0 flex-1 overflow-auto px-3 pt-2 pb-3">
                              {filteredCharts[detailIndex]?.isError && (
                                <p role="alert">{filteredCharts[detailIndex].error.message}</p>
                              )}
                              <WorkbookResult
                                sheet={{
                                  ...toChartSheet(chart, `builder-chart-${chart.id}`),
                                  ...(widgetEdits[chart.id]?.type &&
                                  chartType !==
                                    (chart.info?.chart_type ?? chart.info?.type ?? 'bar')
                                    ? { chart: chartType === 'number' ? 'text' : chartType }
                                    : {}),
                                  widgetTitle: chartTitle,
                                }}
                                queryResult={visibleResult}
                                orderDirection={chartOrders[chart.id] ?? 'asc'}
                                onOrderDirectionChange={(direction) =>
                                  setChartOrders((current) => ({
                                    ...current,
                                    [chart.id]: direction,
                                  }))
                                }
                                dashboard
                              />
                            </div>
                          </article>
                        </DashboardGridItem>
                      );
                    })}
                  </div>
                </DashboardGrid>
              )}
            </section>
            {create.isError && (
              <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
                {create.error.message}
              </p>
            )}
          </section>
        </main>

        <div
          className="relative grid min-w-2 cursor-col-resize touch-none place-items-center rounded-md before:h-10 before:w-0.5 before:rounded-[2px] before:bg-[#cbd5e1] before:content-[''] hover:before:bg-[#2647b1] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2647b1] focus-visible:before:bg-[#2647b1] [@media(max-width:720px)]:hidden"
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
          inert={create.isPending || (!isEditing && createdDashboardId !== null)}
          className="flex min-h-0 min-w-0 flex-col gap-3 overflow-auto rounded-[4px] border border-[#e5e7eb] bg-white p-4 [@media(max-width:720px)]:row-start-2 [@media(max-width:720px)]:max-h-112"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
          aria-label={builder('library')}
        >
          <div
            className="flex min-h-10 gap-1 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-1 [&>button]:flex-1 [&>button]:cursor-pointer [&>button]:rounded-md [&>button]:border-0 [&>button]:bg-transparent [&>button]:text-xs [&>button]:text-[#4b5563] [&>button[aria-selected=true]]:bg-[#dbeafe] [&>button[aria-selected=true]]:font-medium [&>button[aria-selected=true]]:text-[#1d4ed8]"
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
          <label className="flex min-h-10 items-center gap-2 rounded-lg border border-[#d1d5db] px-3 text-[#64748b] [&>input]:w-full [&>input]:min-w-0 [&>input]:border-0 [&>input]:bg-transparent [&>input]:text-[13px] [&>input]:text-[#172033] [&>input]:[outline:0]">
            <Search size={16} aria-hidden />
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={builder('search')}
              aria-label={builder('search')}
            />
          </label>
          {activeTab === 'sheets' ? (
            <>
              <div className="flex justify-between gap-2 text-xs text-[#4b5563]">
                <span>{builder('availableSheets')}</span>
                <span>{new Intl.NumberFormat(locale).format(matchingCharts.length)}</span>
              </div>
              {catalog.isPending && <p role="status">{kpi('loading')}</p>}
              {catalog.isError && (
                <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
                  {catalog.error.message}
                </p>
              )}
              {catalog.data?.length === 0 && <p>{builder('emptyLibrary')}</p>}
              <ul className="m-0 grid list-none content-start gap-2 p-0 [&>li>button]:flex [&>li>button]:min-h-15 [&>li>button]:w-full [&>li>button]:cursor-pointer [&>li>button]:items-center [&>li>button]:gap-2 [&>li>button]:rounded-md [&>li>button]:border [&>li>button]:border-[#d1d5db] [&>li>button]:bg-white [&>li>button]:px-2.5 [&>li>button]:py-2 [&>li>button]:text-start [&>li>button]:text-[#111827] [&>li>button:disabled]:cursor-not-allowed [&>li>button:disabled]:opacity-55 [&>li>button:hover]:border-[#9db6ed] [&>li>button:hover]:bg-[#f3f7ff] [&>li>button[aria-pressed=true]]:border-[#9db6ed] [&>li>button[aria-pressed=true]]:bg-[#f3f7ff]">
                {matchingCharts.map((chart) => {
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
                        <span
                          className="grid flex-none place-items-center text-[#64748b]"
                          aria-hidden
                        >
                          <LineChart size={17} />
                        </span>
                        <span className="grid min-w-0 flex-1 gap-[3px] [&>small]:truncate [&>small]:text-[11px] [&>small]:text-[#64748b] [&>strong]:truncate [&>strong]:text-[13px] [&>strong]:font-semibold">
                          <strong>{chart.title}</strong>
                          <small>{chart.description || builder('chartDescription')}</small>
                        </span>
                        <span
                          className="grid size-8 flex-none place-items-center text-[#2647b1]"
                          aria-hidden
                        >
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
              <div className="flex justify-between gap-2 text-xs text-[#4b5563]">
                <span>{builder('availableIndicators')}</span>
                <span>{new Intl.NumberFormat(locale).format(availableIndicators.length)}</span>
              </div>
              {indicators.isPending && <p role="status">{kpi('loading')}</p>}
              {indicators.isError && (
                <p role="alert" className="text-xs text-(--text-danger)">
                  {builder('indicatorLoadError')}
                </p>
              )}
              <ul className="m-0 grid list-none content-start gap-2 p-0">
                {availableIndicators.map((indicator) => {
                  const selected = selectedIndicatorIds.includes(indicator.id);
                  return (
                    <li key={indicator.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-label={builder(selected ? 'widgetSelected' : 'addWidget', {
                          name: indicator.title,
                        })}
                        onClick={() =>
                          setSelectedIndicatorIds((current) =>
                            current.includes(indicator.id) ? current : [...current, indicator.id],
                          )
                        }
                        className="flex w-full items-center gap-3 rounded-md border border-(--border-default) bg-(--surface-default) p-3 text-start hover:bg-(--surface-neutral-hover) aria-pressed:bg-(--surface-info-subtle)"
                      >
                        <ChartNoAxesCombined
                          size={17}
                          className="shrink-0 text-(--text-tertiary)"
                          aria-hidden
                        />
                        <span className="grid min-w-0 flex-1 gap-1">
                          <strong className="truncate text-sm">{indicator.title}</strong>
                          {indicator.description && (
                            <span className="text-xs text-(--text-tertiary)">
                              {indicator.description}
                            </span>
                          )}
                        </span>
                        {!selected && <Plus size={18} aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!indicators.isPending && !indicators.isError && availableIndicators.length === 0 && (
                <p>{builder('emptyIndicators')}</p>
              )}
            </>
          )}
        </aside>
      </div>

      <Dialog
        open={filterDrawerOpen}
        onClose={closeDrawer}
        className="nb-dashboard-builder-drawer [inset:0_auto_0_0]! flex! h-dvh! max-h-dvh! w-[min(400px,100vw)]! max-w-screen! [translate:0_0]! flex-col overflow-hidden! rounded-[0_8px_8px_0]! border-0! bg-white! p-0! text-[#111827]! scheme-light shadow-[8px_0_24px_#0a14242e]! [&>.app-dialog-close]:hidden"
      >
        <div
          className="flex min-h-0 flex-1 flex-col text-[#111827]"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
        >
          <header className="flex flex-none items-center justify-between gap-4 px-6 pt-6 pb-4 [&_h2]:m-0 [&_h2]:text-xl [&_h2]:leading-[1.4] [&_h2]:font-semibold [&_h2]:text-[#111827] [&_p]:mt-0.5 [&_p]:text-xs [&_p]:text-[#4b5563]">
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
              className="flex-none text-[#4b5563]"
              aria-label={builder('closeDrawer')}
              onClick={closeDrawer}
            >
              <X size={20} aria-hidden />
            </Button>
          </header>
          <div className="flex min-h-0 flex-1 flex-col gap-5.5 overflow-y-auto px-6 pt-2 pb-6">
            {drawerView === 'filters' ? (
              <>
                <section className="grid gap-3 [&>h3]:m-0 [&>h3]:border-b [&>h3]:border-[#e5e7eb] [&>h3]:pb-2 [&>h3]:text-sm [&>h3]:font-medium [&>h3]:text-[#374151] [&>p]:m-0 [&>p]:text-[13px] [&>p]:text-[#64748b]">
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
                  {creatingFilter ? (
                    <DashboardFilterForm
                      chartIds={selectedIds}
                      onComplete={() => setCreatingFilter(false)}
                    />
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!selectedIds.length}
                      onClick={() => setCreatingFilter(true)}
                    >
                      {management('createFilter')}
                    </Button>
                  )}
                </section>
              </>
            ) : activeWidgetChart && activeWidgetEdit ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="self-start px-0! text-[#2647b1]!"
                  onClick={() => setDrawerView('filters')}
                >
                  {builder('backToFilters')}
                </Button>
                <label className="grid gap-1 text-sm text-[#374151] [&_:is([data-slot=input],[data-slot=select-trigger])]:min-h-10 [&_:is([data-slot=input],[data-slot=select-trigger])]:rounded-[4px] [&_:is([data-slot=input],[data-slot=select-trigger])]:border-[#d1d5db]! [&_:is([data-slot=input],[data-slot=select-trigger])]:bg-white! [&_:is([data-slot=input],[data-slot=select-trigger])]:text-sm [&_:is([data-slot=input],[data-slot=select-trigger])]:text-[#111827]! [&_:is([data-slot=input],[data-slot=select-trigger])]:scheme-light [&_:is([data-slot=input],[data-slot=select-trigger])]:[-webkit-text-fill-color:#111827]">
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
                <label className="grid gap-1 text-sm text-[#374151] [&_:is([data-slot=input],[data-slot=select-trigger])]:min-h-10 [&_:is([data-slot=input],[data-slot=select-trigger])]:rounded-[4px] [&_:is([data-slot=input],[data-slot=select-trigger])]:border-[#d1d5db]! [&_:is([data-slot=input],[data-slot=select-trigger])]:bg-white! [&_:is([data-slot=input],[data-slot=select-trigger])]:text-sm [&_:is([data-slot=input],[data-slot=select-trigger])]:text-[#111827]! [&_:is([data-slot=input],[data-slot=select-trigger])]:scheme-light [&_:is([data-slot=input],[data-slot=select-trigger])]:[-webkit-text-fill-color:#111827]">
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
                <section className="grid gap-3 [&>h3]:m-0 [&>h3]:border-b [&>h3]:border-[#e5e7eb] [&>h3]:pb-2 [&>h3]:text-sm [&>h3]:font-medium [&>h3]:text-[#374151] [&>p]:m-0 [&>p]:text-[13px] [&>p]:text-[#64748b]">
                  <h3>{builder('dataSource')}</h3>
                  <div className="flex min-h-16 items-center gap-3 rounded-md border border-[#e5e7eb] bg-white px-3 py-2.5 text-[#475569] [&_span]:truncate [&_span]:text-xs [&_span]:text-[#64748b] [&_strong]:truncate [&_strong]:text-sm [&_strong]:text-[#111827] [&>div]:grid [&>div]:min-w-0 [&>div]:gap-1">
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
          <footer className="flex flex-none gap-3 border-t border-[#e5e7eb] bg-[#f4f7fa] px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] [direction:ltr] [&>button]:min-h-10 [&>button]:min-w-[90px] [&>button]:flex-1 [&>button[data-variant=outline]]:border! [&>button[data-variant=outline]]:border-[#2453cf]! [&>button[data-variant=outline]]:bg-white! [&>button[data-variant=outline]]:text-[#2647b1]!">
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
