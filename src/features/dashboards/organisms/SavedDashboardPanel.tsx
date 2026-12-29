import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChartNoAxesCombined, GripVertical, List, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { toChartSheet } from '@/features/charts/lib/chart-mapping';
import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { useGetDashboardIndicators } from '@/features/kpis/api/indicator-api';
import {
  detachKpiChart,
  getKpiChart,
  getKpiDashboard,
  attachKpiChart,
  listKpiCharts,
  type KpiChart,
  type KpiChartFilterSelection,
  type KpiOrderDirection,
} from '@/features/kpis/api/kpi-api';
import { KEY_KPI_CHART, KEY_KPI_CHARTS, KEY_KPI_SHEETS } from '@/features/kpis/api/query-keys';
import { DashboardIndicatorCard } from '@/features/kpis/components/DashboardIndicatorCard';
import { ResizableIndicatorCard } from '@/features/kpis/components/ResizableIndicatorCard';
import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import {
  dashboardChartDragType,
  DashboardChartManager,
} from '@/features/kpis/organisms/DashboardChartManager';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

import { DashboardLayoutGrid } from '../components/DashboardLayoutGrid';
import { restoreIndicatorLayout } from '../lib/dashboard-builder-form';
import { restoreDashboardLayout, restoreBuilderDashboardLayout } from '../lib/dashboard-layout';
import { readWorkbook } from '../lib/workbook-storage';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

interface SavedChartCardProps {
  chart: KpiChart;
  refreshSeconds: number;
  size: { width: number; height: number };
  onResize: (field: 'width' | 'height', value: number) => void;
  onDragStart: () => void;
  onDrop: () => void;
  onDetach: () => void;
  detaching: boolean;
  filterSelections: KpiChartFilterSelection[];
  sharedSelection: { column: string; value: string } | null;
  onSelectValue: (column: string, value: string) => void;
  editing: boolean;
}

function SavedChartCard({
  chart,
  refreshSeconds,
  size,
  onResize,
  onDragStart,
  onDrop,
  onDetach,
  detaching,
  filterSelections,
  sharedSelection,
  onSelectValue,
  editing,
}: SavedChartCardProps) {
  const [orderDirection, setOrderDirection] = useState<KpiOrderDirection>('asc');
  const t = useTranslations('kpis');
  const management = useTranslations('chartManagement');
  const matchingFilter = chart.chart_filters?.find(
    ({ column }) => column === sharedSelection?.column,
  );
  const filterIds = new Set((chart.chart_filters ?? []).map(({ id }) => id));
  const selections = filterSelections.filter(({ filter_id }) => filterIds.has(filter_id));
  if (
    matchingFilter &&
    sharedSelection &&
    !selections.some(({ filter_id }) => filter_id === matchingFilter.id)
  ) {
    selections.push({ filter_id: matchingFilter.id, value: [sharedSelection.value] });
  }
  const result = useQuery({
    queryKey: [...KEY_KPI_CHART, chart.id, selections, orderDirection],
    queryFn: ({ signal }) => getKpiChart(chart.id, signal, selections, orderDirection),
    refetchInterval: refreshSeconds > 0 ? refreshSeconds * 1000 : false,
    placeholderData: keepPreviousData,
  });
  const sheet = result.data ? toChartSheet(result.data.chart, `dashboard-chart-${chart.id}`) : null;
  return (
    <section
      id={`dashboard-chart-${chart.id}`}
      className="nb-workbook-saved-chart flex min-h-64 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 p-4 shadow-sm transition duration-200 focus-within:border-slate-300 focus-within:shadow-md hover:border-slate-300 hover:shadow-md [&_.kpi-reference-copy>span]:hidden [@media(max-width:900px)]:col-span-2!"
      style={{
        gridColumn: `span ${size.width}`,
        height: editing ? `${14 + size.height * 12}rem` : `${8 + size.height * 11}rem`,
      }}
      onDragOver={(event) => {
        if (editing) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!editing) return;
        event.preventDefault();
        onDrop();
      }}
    >
      <header
        draggable={editing}
        className={`flex min-w-0 items-center gap-2 border-b border-slate-100 pb-3 ${
          editing ? 'cursor-grab' : 'cursor-default'
        }`}
        onDragStart={(event) => {
          if (!editing) return;
          event.dataTransfer.setData('text/plain', String(chart.id));
          onDragStart();
        }}
      >
        {editing && <GripVertical size={16} aria-hidden />}
        <h3 className="m-0 min-w-0 flex-1 text-start text-sm leading-5 font-semibold text-slate-700">
          {chart.title}
        </h3>
        {editing && (
          <div className="flex items-center gap-1 [&_button]:text-slate-500 [&_button:hover]:text-[#b42332]">
            {(['width', 'height'] as const).map((field) => (
              <select
                key={field}
                className="h-7 w-11 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                aria-label={`${chart.title} ${field}`}
                value={size[field]}
                onChange={(event) => onResize(field, Number(event.target.value))}
              >
                {[1, 2, 3, 4].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${management('detach')}: ${chart.title}`}
              disabled={detaching}
              onClick={onDetach}
            >
              <Trash2 size={16} aria-hidden />
            </Button>
          </div>
        )}
      </header>
      {result.isPending && <p role="status">{t('loading')}</p>}
      {result.isFetching && result.data && <span role="status">{t('loading')}</span>}
      {result.isError && (
        <div role="alert">
          <p>{t('chartLoadError')}</p>
          <Button type="button" variant="ghost" onClick={() => void result.refetch()}>
            {t('retry')}
          </Button>
        </div>
      )}
      {result.data && sheet && (
        <WorkbookResult
          sheet={sheet}
          refreshSeconds={refreshSeconds}
          dashboard
          queryResult={result.data.query}
          orderDirection={orderDirection}
          onOrderDirectionChange={setOrderDirection}
          onSelectValue={(value) => {
            const dimensions =
              chart.dimensions ?? (chart.dimension ? [{ column: chart.dimension }] : []);
            if (dimensions.length === 1) onSelectValue(dimensions[0].column, value);
          }}
        />
      )}
    </section>
  );
}

interface SavedDashboardPanelProps {
  layout: Workbook;
  change: (update: (current: Workbook) => Workbook) => void;
  selectedId: number | null;
  mode?: 'controls' | 'charts';
  onCreateSheet?: () => void;
  editing?: boolean;
}

export function SavedDashboardPanel({
  layout,
  change,
  selectedId,
  mode = 'charts',
  onCreateSheet,
  editing = false,
}: SavedDashboardPanelProps) {
  const [previewOrder, setPreviewOrder] = useState<KpiOrderDirection>('asc');
  const t = useTranslations('kpis');
  const management = useTranslations('chartManagement');
  const local = useTranslations('localWorkbook');
  const builder = useTranslations('dashboardBuilder');
  const overview = useTranslations('overviewHome');
  const locale = useLocale();
  const client = useQueryClient();
  const [draggedChartId, setDraggedChartId] = useState<number | null>(null);
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [sharedSelection, setSharedSelection] = useState<{ column: string; value: string } | null>(
    null,
  );
  const dashboardId = selectedId;
  const [actionError, setActionError] = useState('');
  const [chooseExistingOpen, setChooseExistingOpen] = useState(false);
  const [chosenChartId, setSelectedExistingChartId] = useState<number | null>(null);
  const availableSheets = useQuery({
    queryKey: [...KEY_KPI_CHARTS],
    queryFn: ({ signal }) => listKpiCharts(signal),
    enabled: chooseExistingOpen,
    meta: { errorPresentation: 'inline' },
  });
  const dashboard = useQuery({
    queryKey: ['kpi-dashboard', dashboardId],
    queryFn: ({ signal }) => getKpiDashboard(dashboardId ?? 0, signal),
    enabled: dashboardId !== null,
  });
  const dashboardIndicators = useGetDashboardIndicators(dashboardId ?? undefined);
  const savedGridLayout = restoreDashboardLayout(
    dashboard.data?.layout,
    dashboard.data?.charts ?? [],
    (dashboardIndicators.data ?? []).map(({ indicator }) => indicator.id),
  );
  const builderDraft = readWorkbook()?.dashboardDrafts[String(dashboardId)];
  const sheetLayout = restoreBuilderDashboardLayout(
    dashboard.data?.layout ?? builderDraft?.builderLayouts?.sheets,
    dashboard.data?.charts ?? [],
    builderDraft?.dashboardCards ?? {},
  );
  const indicatorLayout = restoreIndicatorLayout(
    (dashboardIndicators.data ?? []).map(({ indicator }) => indicator.id),
    dashboard.data?.indicators ?? [],
    builderDraft?.builderLayouts?.kpis,
    builderDraft?.dashboardCards ?? {},
  );
  const availableSheetsToAdd = (availableSheets.data ?? []).filter(
    (chart) => !dashboard.data?.charts.some((attachedChart) => attachedChart.id === chart.id),
  );
  const selectedExistingChartId = availableSheetsToAdd.some((chart) => chart.id === chosenChartId)
    ? chosenChartId
    : (availableSheetsToAdd[0]?.id ?? null);
  const selectedExistingChart = useQuery({
    queryKey: [...KEY_KPI_CHART, selectedExistingChartId, 'dashboard-picker-preview', previewOrder],
    queryFn: ({ signal }) => getKpiChart(selectedExistingChartId ?? 0, signal, [], previewOrder),
    enabled: chooseExistingOpen && selectedExistingChartId !== null,
    meta: { errorPresentation: 'inline' },
  });
  const attach = useMutation({
    mutationFn: (chartId: number) => attachKpiChart(dashboardId ?? 0, chartId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_SHEETS] });
      setChooseExistingOpen(false);
    },
  });
  const detach = useMutation({
    mutationFn: (chartId: number) => detachKpiChart(dashboardId ?? 0, chartId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_SHEETS] });
    },
  });
  return (
    <>
      <section
        onDragOver={(event) => {
          if (
            editing &&
            mode === 'charts' &&
            event.dataTransfer.types.includes(dashboardChartDragType)
          )
            event.preventDefault();
        }}
        onDrop={(event) => {
          if (!editing || mode !== 'charts' || dashboardId === null) return;
          const value = event.dataTransfer.getData(dashboardChartDragType);
          if (!value) return;
          event.preventDefault();
          const chartId = Number(value);
          if (
            Number.isInteger(chartId) &&
            !dashboard.data?.charts.some((chart) => chart.id === chartId)
          )
            attach.mutate(chartId);
        }}
        className={
          mode === 'controls'
            ? 'nb-workbook-saved-controls'
            : 'nb-workbook-saved-dashboards space-y-3 rounded-xl border p-4'
        }
      >
        {dashboardId !== null && (
          <>
            {mode === 'controls' && dashboard.isPending && <p role="status">{t('loading')}</p>}
            {mode === 'controls' && dashboard.isError && (
              <p role="alert">{dashboard.error.message}</p>
            )}
            {dashboard.data && (
              <>
                {mode === 'controls' && editing && (
                  <>
                    <DashboardChartManager
                      onCreateSheet={onCreateSheet}
                      dashboardId={dashboardId}
                      charts={dashboard.data.charts}
                      onChanged={() => {
                        void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
                        void client.invalidateQueries({ queryKey: [...KEY_KPI_SHEETS] });
                        void client.invalidateQueries({ queryKey: [...KEY_KPI_CHART] });
                      }}
                    />
                  </>
                )}
                {mode === 'charts' && (
                  <>
                    {onCreateSheet && (
                      <div className="flex flex-wrap gap-3">
                        <Button type="button" onClick={onCreateSheet}>
                          <Plus size={16} aria-hidden />
                          {overview('createSheet')}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setSelectedExistingChartId(null);
                            setChooseExistingOpen(true);
                          }}
                        >
                          <List size={16} aria-hidden />
                          {local('chooseExistingSheet')}
                        </Button>
                      </div>
                    )}
                    <DashboardFilterControls
                      charts={dashboard.data.charts}
                      selections={filterSelections}
                      onChange={setFilterSelections}
                    />
                    {savedGridLayout || builderDraft?.builderLayouts ? (
                      <div className="flex flex-col gap-4">
                        {indicatorLayout.items.length > 0 && (
                          <section aria-label={builder('keyIndicators')}>
                            <h2 className="mb-2 text-base font-semibold">
                              {builder('keyIndicators')}
                            </h2>
                            <DashboardLayoutGrid
                              type="indicator"
                              layout={indicatorLayout}
                              titleFor={(id) =>
                                dashboardIndicators.data?.find(
                                  ({ indicator }) => indicator.id === id,
                                )?.indicator.title ?? ''
                              }
                            >
                              {(item) => {
                                const detail = dashboardIndicators.data?.find(
                                  ({ indicator }) => indicator.id === item.id,
                                );
                                return detail ? <DashboardIndicatorCard detail={detail} /> : null;
                              }}
                            </DashboardLayoutGrid>
                          </section>
                        )}
                        {sheetLayout.items.length > 0 && (
                          <section aria-label={builder('dashboardSheets')}>
                            <h2 className="mb-2 text-base font-semibold">
                              {builder('dashboardSheets')}
                            </h2>
                            <DashboardLayoutGrid
                              type="chart"
                              layout={sheetLayout}
                              titleFor={(id) =>
                                dashboard.data?.charts.find((chart) => chart.id === id)?.title ?? ''
                              }
                            >
                              {(item) => {
                                const chart = dashboard.data?.charts.find(
                                  (entry) => entry.id === item.id,
                                );
                                return chart ? (
                                  <SavedChartCard
                                    chart={chart}
                                    refreshSeconds={layout.refreshSeconds}
                                    size={{ width: 4, height: 1 }}
                                    onResize={() => undefined}
                                    onDragStart={() => undefined}
                                    onDrop={() => undefined}
                                    onDetach={() => undefined}
                                    detaching={false}
                                    filterSelections={filterSelections}
                                    sharedSelection={sharedSelection}
                                    onSelectValue={(column, value) =>
                                      setSharedSelection({ column, value })
                                    }
                                    editing={false}
                                  />
                                ) : null;
                              }}
                            </DashboardLayoutGrid>
                          </section>
                        )}
                      </div>
                    ) : (
                      <div className="nb-workbook-saved-chart-grid grid grid-cols-4 gap-[0.85rem] [@media(max-width:900px)]:grid-cols-2">
                        {dashboardIndicators.isPending && <p role="status">{t('loading')}</p>}
                        {dashboardIndicators.isError && (
                          <p role="alert">{dashboardIndicators.error.message}</p>
                        )}
                        {!!dashboardIndicators.data?.length && (
                          <div className="col-span-full grid min-w-0 grid-cols-12 gap-3">
                            {dashboardIndicators.data.map((detail) => (
                              <ResizableIndicatorCard
                                key={detail.indicator.id}
                                detail={detail}
                                size={
                                  layout.dashboardCards[`indicator-${detail.indicator.id}`] ?? {
                                    width: 1,
                                    height: 1,
                                  }
                                }
                                onResize={
                                  editing
                                    ? (size) =>
                                        change((current) => ({
                                          ...current,
                                          dashboardCards: {
                                            ...current.dashboardCards,
                                            [`indicator-${detail.indicator.id}`]: size,
                                          },
                                        }))
                                    : undefined
                                }
                              />
                            ))}
                          </div>
                        )}
                        {!dashboard.data.charts.length &&
                          dashboardIndicators.isSuccess &&
                          dashboardIndicators.data.length === 0 &&
                          !layout.dashboard.length &&
                          !layout.dashboardNotes.length && (
                            <div
                              className="col-span-full grid min-h-105 grid-cols-2 gap-3 rounded-[6px] border border-[#e5e7eb] bg-[#f9fafb] p-3 [.nb-workbook-dashboard-detail_.nb-workbook-dashboard--empty_&]:min-h-[clamp(28rem,calc(100dvh-15rem),60rem)] [@media(max-width:600px)]:grid-cols-1"
                              role="status"
                              aria-label={local('emptyDashboardHint')}
                            >
                              {[0, 1, 2].map((slot) => (
                                <div
                                  className="grid min-h-33 place-items-center rounded-[6px] border border-dashed border-[#b4c1d1] bg-[#f4f7fa] text-[#94a3b8] last:col-span-full last:min-h-65 [@media(max-width:600px)]:last:col-span-1"
                                  key={slot}
                                >
                                  <ChartNoAxesCombined size={32} strokeWidth={1.5} aria-hidden />
                                </div>
                              ))}
                            </div>
                          )}
                        {(actionError || attach.isError || detach.isError) && (
                          <p role="alert">
                            {actionError || attach.error?.message || detach.error?.message}
                          </p>
                        )}
                        {sharedSelection && (
                          <div className="col-span-full flex items-center gap-[0.6rem] rounded-[0.55rem] border border-[#b6ccef] bg-[#edf4ff] px-[0.7rem] py-2 text-[#244f8f]">
                            <span>
                              {sharedSelection.column}: {sharedSelection.value}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setSharedSelection(null)}
                            >
                              {local('clearFilter')}
                            </Button>
                          </div>
                        )}
                        {[...dashboard.data.charts]
                          .sort(
                            (a, b) =>
                              (layout.dashboardCards[`server-${a.id}`]?.order ??
                                dashboard.data.charts.indexOf(a)) -
                              (layout.dashboardCards[`server-${b.id}`]?.order ??
                                dashboard.data.charts.indexOf(b)),
                          )
                          .map((chart) => (
                            <SavedChartCard
                              key={chart.id}
                              chart={chart}
                              filterSelections={filterSelections}
                              sharedSelection={sharedSelection}
                              onSelectValue={(column, value) =>
                                setSharedSelection({ column, value })
                              }
                              editing={editing}
                              refreshSeconds={layout.refreshSeconds}
                              size={
                                layout.dashboardCards[`server-${chart.id}`] ?? {
                                  width: 2,
                                  height: 1,
                                }
                              }
                              onDragStart={() => setDraggedChartId(chart.id)}
                              detaching={detach.isPending}
                              onDetach={() => {
                                if (
                                  dashboardId === null ||
                                  !confirmDestructiveAction(t('confirmRemove'))
                                )
                                  return;
                                setActionError('');
                                detach.mutate(chart.id, {
                                  onError: (error) => setActionError(error.message),
                                });
                              }}
                              onDrop={() => {
                                if (draggedChartId === null || draggedChartId === chart.id) return;
                                change((current) => {
                                  const order = [...dashboard.data.charts]
                                    .sort(
                                      (a, b) =>
                                        (current.dashboardCards[`server-${a.id}`]?.order ??
                                          dashboard.data.charts.indexOf(a)) -
                                        (current.dashboardCards[`server-${b.id}`]?.order ??
                                          dashboard.data.charts.indexOf(b)),
                                    )
                                    .map(({ id }) => id);
                                  const from = order.indexOf(draggedChartId);
                                  const to = order.indexOf(chart.id);
                                  if (from < 0 || to < 0) return current;
                                  order.splice(to, 0, ...order.splice(from, 1));
                                  const dashboardCards = { ...current.dashboardCards };
                                  order.forEach((id, position) => {
                                    const key = `server-${id}`;
                                    dashboardCards[key] = {
                                      width: dashboardCards[key]?.width ?? 2,
                                      height: dashboardCards[key]?.height ?? 1,
                                      order: position,
                                    };
                                  });
                                  return { ...current, dashboardCards };
                                });
                                setDraggedChartId(null);
                              }}
                              onResize={(field, value) =>
                                change((current) => {
                                  const key = `server-${chart.id}`;
                                  return {
                                    ...current,
                                    dashboardCards: {
                                      ...current.dashboardCards,
                                      [key]: {
                                        width: current.dashboardCards[key]?.width ?? 2,
                                        height: current.dashboardCards[key]?.height ?? 1,
                                        order: current.dashboardCards[key]?.order,
                                        [field]: value,
                                      },
                                    },
                                  };
                                })
                              }
                            />
                          ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </section>
      <Dialog
        open={chooseExistingOpen}
        onClose={() => setChooseExistingOpen(false)}
        className="flex! h-[min(720px,calc(100dvh-32px))] w-[min(1060px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl! border border-[#dce5f1] bg-white! shadow-[0_24px_72px_rgb(21_40_77/20%)]! [&>header]:mb-[1.15rem] [&>header]:flex-none [&>header]:border-b [&>header]:border-[#e6edf7] [&>header]:pb-[0.85rem] [@media(max-width:700px)]:p-4!"
      >
        <header>
          <DialogTitle>{local('addExistingSheetTitle')}</DialogTitle>
        </header>
        {availableSheets.isPending && <p role="status">{t('loading')}</p>}
        {availableSheets.isError && <p role="alert">{availableSheets.error.message}</p>}
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(16rem,0.7fr)_minmax(0,1.5fr)] gap-5 [@media(max-width:700px)]:grid-cols-1 [@media(max-width:700px)]:grid-rows-[minmax(9rem,0.75fr)_minmax(13rem,1fr)]">
          {availableSheets.data && availableSheetsToAdd.length > 0 ? (
            <ul
              className="m-0 flex min-h-0 [scrollbar-gutter:stable] list-none flex-col gap-[0.65rem] overflow-auto p-[0.2rem]"
              aria-label={management('availableCharts')}
            >
              {availableSheetsToAdd.map((chart) => (
                <li key={chart.id}>
                  <label className="flex min-w-0 cursor-pointer items-center gap-[0.65rem] rounded-xl border border-[#dce5f1] bg-white p-[0.85rem] text-[#23395f] transition-[border-color,background-color,box-shadow] duration-140 ease-[ease] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#4d79de] hover:border-[#9db8ec] hover:bg-[#f8faff] has-checked:border-[#7093e8] has-checked:bg-[#f3f7ff] has-checked:shadow-[0_0_0_2px_rgb(49_86_191/8%)] [&>input]:size-4 [&>input]:flex-none [&>input]:accent-[#3156bf]">
                    <input
                      type="radio"
                      name="dashboard-existing-sheet"
                      checked={selectedExistingChartId === chart.id}
                      onChange={() => setSelectedExistingChartId(chart.id)}
                    />
                    <span
                      className="grid size-[2.1rem] flex-none place-items-center rounded-[0.6rem] bg-[#eaf1ff] text-[#3156bf]"
                      aria-hidden="true"
                    >
                      <ChartNoAxesCombined size={16} />
                    </span>
                    <span className="grid min-w-0 flex-1 gap-[0.2rem] [&>small]:w-fit [&>small]:rounded-full [&>small]:bg-[#eef3fb] [&>small]:px-[0.45rem] [&>small]:py-[0.12rem] [&>small]:text-[0.66rem] [&>small]:font-semibold [&>small]:text-slate-500 [&>strong]:truncate [&>strong]:text-[0.82rem] [&>strong]:font-[650]">
                      <strong title={chart.title}>{chart.title}</strong>
                      <small>{locale === 'fa' ? 'برگه تحلیلی' : 'Analytics sheet'}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : availableSheets.data ? (
            <p className="grid min-h-48 flex-1 place-content-center justify-items-center gap-[0.65rem] p-6 text-center text-[#8091ac]">
              {local('noExistingSheetsToAdd')}
            </p>
          ) : null}
          <section
            className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[0.9rem] border border-[#dce5f1] bg-[#f8faff]"
            aria-label={locale === 'fa' ? 'پیش‌نمایش برگه' : 'Sheet preview'}
          >
            {selectedExistingChartId !== null && selectedExistingChart.isPending && (
              <p role="status">{t('loading')}</p>
            )}
            {selectedExistingChart.isError && (
              <p role="alert">{selectedExistingChart.error.message}</p>
            )}
            {selectedExistingChart.data ? (
              <>
                <header className="flex flex-none items-center justify-between gap-3 border-b border-[#e6edf7] px-4 py-[0.85rem] [&_h3]:m-0 [&_h3]:truncate [&_h3]:text-[0.88rem] [&_h3]:font-bold [&_h3]:text-[#1d3154] [&>div]:grid [&>div]:min-w-0 [&>div]:gap-[0.15rem] [&>div>span]:text-[0.67rem] [&>div>span]:font-semibold [&>div>span]:text-[#71819a]">
                  <div>
                    <span>{locale === 'fa' ? 'پیش‌نمایش برگه' : 'Sheet preview'}</span>
                    <h3>{selectedExistingChart.data.chart.title}</h3>
                  </div>
                  <span className="w-fit rounded-full bg-[#eef3fb] px-[0.45rem] py-[0.12rem] text-[0.66rem] font-semibold text-slate-500">
                    {selectedExistingChart.data.chart.info?.chart_type ??
                      selectedExistingChart.data.chart.info?.type ??
                      'bar'}
                  </span>
                </header>
                <div className="flex min-h-0 flex-1 items-stretch p-4 [&>*]:w-full [&>*]:min-w-0">
                  <WorkbookResult
                    sheet={toChartSheet(
                      selectedExistingChart.data.chart,
                      `dashboard-preview-${selectedExistingChart.data.chart.id}`,
                    )}
                    dashboard
                    queryResult={selectedExistingChart.data.query}
                    orderDirection={previewOrder}
                    onOrderDirectionChange={setPreviewOrder}
                  />
                </div>
              </>
            ) : selectedExistingChartId === null && availableSheetsToAdd.length > 0 ? (
              <div className="grid min-h-48 flex-1 place-content-center justify-items-center gap-[0.65rem] p-6 text-center text-[#8091ac] [&_svg]:text-[#91a6c7]">
                <ChartNoAxesCombined size={28} aria-hidden="true" />
                <span>
                  {locale === 'fa'
                    ? 'یک برگه را برای پیش‌نمایش انتخاب کنید'
                    : 'Select a sheet to preview'}
                </span>
              </div>
            ) : null}
          </section>
        </div>
        {attach.isError && <p role="alert">{attach.error.message}</p>}
        <footer className="mt-4 flex justify-end border-t border-slate-200 pt-3">
          <Button
            type="button"
            disabled={selectedExistingChartId === null || attach.isPending}
            onClick={() =>
              selectedExistingChartId !== null && attach.mutate(selectedExistingChartId)
            }
          >
            <Plus size={16} aria-hidden />
            {management('attach')}
          </Button>
        </footer>
      </Dialog>
    </>
  );
}
