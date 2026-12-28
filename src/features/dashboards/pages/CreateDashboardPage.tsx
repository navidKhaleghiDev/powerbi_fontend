import { Funnel } from 'lucide-react';
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useGetDashboardIndicators } from '@/features/kpis/api/indicator-api';
import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

import {
  useGetBuilderCharts,
  useGetBuilderDashboard,
  useGetBuilderIndicators,
  usePostBuilderDashboard,
} from '../api/dashboard-builder-api';
import { CreateDashboardPageHeader } from '../components/CreateDashboardPageHeader';
import { DashboardBuilderCanvas } from '../components/DashboardBuilderCanvas';
import { DashboardBuilderChart } from '../components/DashboardBuilderChart';
import {
  DashboardBuilderDrawer,
  type DashboardBuilderDrawerState,
} from '../components/DashboardBuilderDrawer';
import { DashboardBuilderLibrary } from '../components/DashboardBuilderLibrary';
import { DashboardGrid, DashboardGridItem } from '../components/DashboardGrid';
import {
  normalizeLayout,
  restoreBuilderDashboardLayout,
  type DashboardLayout,
} from '../lib/dashboard-layout';
import { readWorkbook } from '../lib/workbook-storage';

import type { DashboardWidgetEdit, DashboardWidgetSize } from '../lib/dashboard-builder';
import type { KpiChartFilterSelection } from '@/features/kpis/api/kpi-api';

interface PropsType {
  dashboardId?: number;
}

export function CreateDashboardPage({ dashboardId }: PropsType) {
  const locale = useLocale();
  const builder = useTranslations('dashboardBuilder');
  const [title, setTitle] = useState('');
  const [selectedIndicatorIds, setSelectedIndicatorIds] = useState<number[]>([]);
  const [persistedIndicatorIds, setPersistedIndicatorIds] = useState<number[]>([]);
  const [indicatorsHydrated, setIndicatorsHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [managedDashboardIds, setManagedDashboardIds] = useState<number[]>([]);
  const [hydratedDashboardId, setHydratedDashboardId] = useState<number | null>(null);
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [widgetEdits, setWidgetEdits] = useState<Record<number, DashboardWidgetEdit>>({});
  const [indicatorSizes, setIndicatorSizes] = useState<Record<number, DashboardWidgetSize>>({});
  const [libraryWidth, setLibraryWidth] = useState(360);
  const [libraryTab, setLibraryTab] = useState<'sheets' | 'indicators'>('sheets');
  const libraryRef = useRef<HTMLElement>(null);
  const resizeStart = useRef<{ clientX: number; width: number; multiplier: number } | null>(null);
  const isEditing = dashboardId !== undefined;
  const [gridDraft, setGridDraft] = useState<DashboardLayout>({
    version: 1,
    columns: 4,
    items: [],
  });
  const [drawer, setDrawer] = useState<DashboardBuilderDrawerState | null>(null);
  const gridLayout = useMemo(
    () =>
      normalizeLayout(
        gridDraft,
        selectedIds.map((id) => ({ type: 'chart' as const, id })),
      ),
    [gridDraft, selectedIds],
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
    setGridDraft(
      restoreBuilderDashboardLayout(
        dashboard.data.layout,
        initialCharts,
        dashboardDraft?.dashboardCards ?? {},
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
    indicatorSizes,
    gridLayout,
  });
  const openLibrary = useCallback((tab: 'sheets' | 'indicators') => {
    setLibraryTab(tab);
    libraryRef.current?.scrollIntoView({ block: 'nearest' });
    libraryRef.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, []);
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
  const openChartFilters = useCallback(
    (id: number) => setDrawer({ view: 'filters', widgetId: id, filterScope: 'chart' }),
    [],
  );

  return (
    <div
      className="nb-dashboard-builder-page flex h-full min-h-0 flex-col gap-4 overflow-hidden bg-[#f4f7fa] px-6 pt-5 pb-6 text-[#111827] [@media(max-width:720px)]:overflow-auto [@media(max-width:720px)]:px-3"
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <CreateDashboardPageHeader isEditing={isEditing} onSave={() => create.mutate()} />
      <div
        className="grid min-h-0 flex-1 grid-cols-[minmax(260px,var(--nb-dashboard-library-width,360px))_8px_minmax(0,1fr)] gap-2 [@media(max-width:720px)]:flex-none [@media(max-width:720px)]:grid-cols-[minmax(0,1fr)]"
        style={{ '--nb-dashboard-library-width': `${libraryWidth}px` } as CSSProperties}
      >
        <DashboardBuilderLibrary
          activeTab={libraryTab}
          onTabChange={setLibraryTab}
          libraryRef={libraryRef}
          disabled={create.isPending || (!isEditing && createdDashboardId !== null)}
          selectedIds={selectedIds}
          selectedIndicatorIds={selectedIndicatorIds}
          onAddChart={placeChart}
          onEditChart={openWidgetEditor}
          onAddIndicator={placeIndicator}
        />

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
            resizeStart.current = {
              clientX: event.clientX,
              width: libraryWidth,
              multiplier: getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 : -1,
            };
          }}
          onPointerMove={(event) => {
            if (!resizeStart.current) return;
            const delta =
              (resizeStart.current.clientX - event.clientX) * resizeStart.current.multiplier;
            setLibraryWidth(Math.min(640, Math.max(260, resizeStart.current.width + delta)));
          }}
          onPointerUp={() => {
            resizeStart.current = null;
          }}
          onPointerCancel={() => {
            resizeStart.current = null;
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              const multiplier = getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 : -1;
              const delta = (event.key === 'ArrowLeft' ? 16 : -16) * multiplier;
              setLibraryWidth((width) => Math.min(640, Math.max(260, width + delta)));
            } else if (event.key === 'Home') {
              event.preventDefault();
              setLibraryWidth(260);
            } else if (event.key === 'End') {
              event.preventDefault();
              setLibraryWidth(640);
            }
          }}
        />

        <main
          inert={create.isPending || (!isEditing && createdDashboardId !== null)}
          className="flex min-h-0 min-w-0 flex-col [@media(max-width:720px)]:row-start-1"
        >
          <section className="flex min-h-0 flex-1 flex-col gap-4 rounded-[4px] border border-[#e5e7eb] bg-white p-5 [@media(max-width:520px)]:p-3">
            <div className="flex items-end gap-4 [@media(max-width:520px)]:flex-col [@media(max-width:520px)]:items-stretch">
              <label className="grid w-full max-w-[366px] min-w-0 flex-1 gap-1 text-sm text-[#4b5563] [&_[data-slot=input]]:h-10 [&_[data-slot=input]]:rounded-lg [&_[data-slot=input]]:border-[#d1d5db]! [&_[data-slot=input]]:bg-white! [&_[data-slot=input]]:px-3 [&_[data-slot=input]]:py-2 [&_[data-slot=input]]:text-sm [&_[data-slot=input]]:text-[#111827]!">
                <span>{builder('name')}</span>
                <Input
                  value={title}
                  maxLength={100}
                  aria-label={builder('name')}
                  readOnly={isEditing}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <div className="ms-auto flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10! gap-2 rounded-lg border! border-[#2453cf]! bg-white! px-4.5! text-sm text-[#2647b1]! hover:bg-[#edf3ff]!"
                  disabled={selectedIds.length === 0}
                  onClick={() => setDrawer({ view: 'filters', widgetId: selectedIds[0] ?? null })}
                >
                  <Funnel size={16} aria-hidden />
                  {builder('filters')}
                </Button>
              </div>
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

            {isEditing && dashboardIndicators.isError && (
              <p role="alert">{builder('indicatorLoadError')}</p>
            )}
            {isEditing && dashboard.isError && (
              <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
                {dashboard.error.message}
              </p>
            )}
            <DashboardBuilderCanvas
              indicatorsPending={isEditing && dashboardIndicators.isPending}
              chartsPending={isEditing && dashboard.isPending}
              indicators={selectedIndicatorIds.map((id, index) => ({
                id,
                detail: selectedIndicators[index]?.data,
                error: selectedIndicators[index]?.error,
              }))}
              hasCharts={selectedIds.length > 0}
              onAddIndicator={() => openLibrary('indicators')}
              onAddChart={() => openLibrary('sheets')}
              onRemoveIndicator={(id) =>
                setSelectedIndicatorIds((current) => current.filter((item) => item !== id))
              }
            >
              <DashboardGrid
                layout={gridLayout}
                onChange={!create.isPending && !createdDashboardId ? setGridDraft : undefined}
              >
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
                          filterSelections={filterSelections}
                          onFilter={openChartFilters}
                          onRemove={removeChart}
                        />
                      </DashboardGridItem>
                    );
                  })}
                </div>
              </DashboardGrid>
            </DashboardBuilderCanvas>
            {create.isError && (
              <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
                {create.error.message}
              </p>
            )}
          </section>
        </main>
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
