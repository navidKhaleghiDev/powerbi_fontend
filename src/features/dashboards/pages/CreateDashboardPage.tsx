import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, ChartNoAxesCombined, Funnel } from 'lucide-react';
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useGetDashboardIndicators } from '@/features/kpis/api/indicator-api';
import { ResizableIndicatorCard } from '@/features/kpis/components/ResizableIndicatorCard';
import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

import {
  useGetBuilderCharts,
  useGetBuilderDashboard,
  useGetBuilderIndicators,
  usePostBuilderDashboard,
} from '../api/dashboard-builder-api';
import { DashboardBuilderChart } from '../components/DashboardBuilderChart';
import {
  DashboardBuilderDrawer,
  type DashboardBuilderDrawerState,
} from '../components/DashboardBuilderDrawer';
import { DashboardBuilderLibrary } from '../components/DashboardBuilderLibrary';
import { DashboardGrid, DashboardGridItem } from '../components/DashboardGrid';
import { normalizeLayout, type DashboardLayout } from '../lib/dashboard-layout';
import { readWorkbook } from '../lib/workbook-storage';

import type { DashboardWidgetEdit, DashboardWidgetSize } from '../lib/dashboard-builder';
import type { KpiChartFilterSelection, KpiOrderDirection } from '@/features/kpis/api/kpi-api';

interface CreateDashboardPageProps {
  dashboardId?: number;
}

export function CreateDashboardPage({ dashboardId }: CreateDashboardPageProps) {
  const kpi = useTranslations('kpis');
  const builder = useTranslations('dashboardBuilder');
  const locale = useLocale();
  const [title, setTitle] = useState(builder('defaultTitle'));
  const [selectedIndicatorIds, setSelectedIndicatorIds] = useState<number[]>([]);
  const [persistedIndicatorIds, setPersistedIndicatorIds] = useState<number[]>([]);
  const [indicatorsHydrated, setIndicatorsHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [managedDashboardIds, setManagedDashboardIds] = useState<number[]>([]);
  const [hydratedDashboardId, setHydratedDashboardId] = useState<number | null>(null);
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [chartOrders, setChartOrders] = useState<Record<number, KpiOrderDirection>>({});
  const [widgetEdits, setWidgetEdits] = useState<Record<number, DashboardWidgetEdit>>({});
  const [indicatorSizes, setIndicatorSizes] = useState<Record<number, DashboardWidgetSize>>({});
  const [widgetSizes, setWidgetSizes] = useState<Record<number, DashboardWidgetSize>>({});
  const [libraryWidth, setLibraryWidth] = useState(360);
  const resizeStart = useRef<{ clientX: number; width: number } | null>(null);
  const isEditing = dashboardId !== undefined;
  const [gridDraft, setGridDraft] = useState<DashboardLayout>({
    version: 1,
    columns: 4,
    items: [],
  });
  const [drawer, setDrawer] = useState<DashboardBuilderDrawerState | null>(null);
  const gridLayout = useMemo(
    () =>
      normalizeLayout(gridDraft, [
        ...selectedIndicatorIds.map((id) => ({ type: 'indicator' as const, id })),
        ...selectedIds.map((id) => ({ type: 'chart' as const, id })),
      ]),
    [gridDraft, selectedIndicatorIds, selectedIds],
  );

  const dashboard = useGetBuilderDashboard(dashboardId);
  const selectedCharts = useGetBuilderCharts(selectedIds);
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
  const selectedIndicators = useGetBuilderIndicators(selectedIndicatorIds);
  const drawerCharts = useMemo(
    () => selectedCharts.flatMap((query) => (query.data ? [query.data.chart] : [])),
    [selectedCharts],
  );
  const chartsById = useMemo(
    () => new Map(drawerCharts.map((chart) => [chart.id, chart])),
    [drawerCharts],
  );
  const { create, createdDashboardId } = usePostBuilderDashboard({
    dashboardId,
    title,
    selectedIds,
    selectedIndicatorIds,
    persistedIndicatorIds,
    onPersistedIndicatorIdsChange: setPersistedIndicatorIds,
    managedDashboardIds,
    existingChartIds: dashboard.data?.charts.map((chart) => chart.id) ?? [],
    chartsById,
    widgetEdits,
    widgetSizes,
    indicatorSizes,
    gridLayout,
  });
  const placeChart = useCallback((id: number) => {
    setSelectedIds((current) => (current.includes(id) ? current : [...current, id]));
  }, []);
  const placeIndicator = useCallback((id: number) => {
    setSelectedIndicatorIds((current) => (current.includes(id) ? current : [...current, id]));
  }, []);
  const removeChart = useCallback((id: number) => {
    setSelectedIds((current) => current.filter((chartId) => chartId !== id));
  }, []);
  const openWidgetEditor = useCallback(
    (id: number) => setDrawer({ view: 'widget', widgetId: id }),
    [],
  );
  const resizeChart = useCallback((id: number, size: DashboardWidgetSize) => {
    setWidgetSizes((current) => ({ ...current, [id]: size }));
  }, []);
  const changeChartOrder = useCallback((id: number, direction: KpiOrderDirection) => {
    setChartOrders((current) => ({ ...current, [id]: direction }));
  }, []);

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
                onClick={() => setDrawer({ view: 'filters', widgetId: selectedIds[0] ?? null })}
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
                          role={detail?.error ? 'alert' : 'status'}
                        >
                          {detail?.error ? builder('indicatorLoadError') : name}
                        </p>
                      );
                    })}
                  </div>
                  <div className="grid auto-rows-[220px] grid-cols-4 content-start gap-3 [@media(max-width:520px)]:grid-cols-1">
                    {selectedIds.map((chartId, index) => {
                      const detail = selectedCharts[index];
                      return (
                        <DashboardGridItem key={chartId} type="chart" id={chartId}>
                          <DashboardBuilderChart
                            chartId={chartId}
                            chart={detail?.data?.chart}
                            result={detail?.data?.query}
                            error={detail?.error ?? null}
                            edit={widgetEdits[chartId]}
                            size={widgetSizes[chartId]}
                            isEditing={isEditing}
                            filterSelections={filterSelections}
                            orderDirection={chartOrders[chartId]}
                            onEdit={openWidgetEditor}
                            onRemove={removeChart}
                            onResize={resizeChart}
                            onOrderChange={changeChartOrder}
                          />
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

        <DashboardBuilderLibrary
          disabled={create.isPending || (!isEditing && createdDashboardId !== null)}
          selectedIds={selectedIds}
          selectedIndicatorIds={selectedIndicatorIds}
          onAddChart={placeChart}
          onAddIndicator={placeIndicator}
        />
      </div>
      {drawer && (
        <DashboardBuilderDrawer
          title={title}
          initialState={drawer}
          selectedIds={selectedIds}
          drawerCharts={drawerCharts}
          filterSelections={filterSelections}
          widgetEdits={widgetEdits}
          onApply={(filters, edits) => {
            setFilterSelections(filters);
            setWidgetEdits(edits);
            setDrawer(null);
          }}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
