import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GripVertical } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  attachKpiChart,
  createKpiChart,
  getKpiChart,
  getKpiDashboard,
  type KpiChartType,
  type KpiChart,
} from '@/features/kpis/api/kpi-api';
import { parseChartInfo } from '@/features/kpis/lib/chart-draft';
import { DashboardChartManager } from '@/features/kpis/organisms/DashboardChartManager';
import { KpiResultView } from '@/features/kpis/organisms/KpiResultView';
import { Button } from '@/shared/ui/atoms/button/button';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

const SavedChartCard = ({
  chart,
  refreshSeconds,
  size,
  onResize,
  onDragStart,
  onDrop,
  sharedSelection,
  onSelectValue,
}: {
  chart: KpiChart;
  refreshSeconds: number;
  size: { width: number; height: number };
  onResize: (field: 'width' | 'height', value: number) => void;
  onDragStart: () => void;
  onDrop: () => void;
  sharedSelection: { column: string; value: string } | null;
  onSelectValue: (column: string, value: string) => void;
}) => {
  const t = useTranslations('kpis');
  const matchingFilter = chart.chart_filters?.find(
    ({ column }) => column === sharedSelection?.column,
  );
  const selections =
    matchingFilter && sharedSelection
      ? [{ filter_id: matchingFilter.id, values: [sharedSelection.value] }]
      : [];
  const result = useQuery({
    queryKey: ['kpi-chart', chart.id, selections],
    queryFn: ({ signal }) => getKpiChart(chart.id, signal, selections),
    refetchInterval: refreshSeconds > 0 ? refreshSeconds * 1000 : false,
  });
  return (
    <section
      id={`dashboard-chart-${chart.id}`}
      className="nb-workbook-saved-chart"
      style={{ gridColumn: `span ${size.width}`, minHeight: `${size.height * 15}rem` }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
    >
      <header
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData('text/plain', String(chart.id));
          onDragStart();
        }}
      >
        <GripVertical size={16} aria-hidden />
        <h3>{chart.title}</h3>
        <div>
          {(['width', 'height'] as const).map((field) => (
            <select
              key={field}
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
        </div>
      </header>
      {result.isPending && <p role="status">{t('loading')}</p>}
      {result.isError && <p role="alert">{result.error.message}</p>}
      {result.data && (
        <KpiResultView
          result={result.data.query}
          title={chart.title}
          kind={chart.info?.chart_type ?? chart.info?.type ?? 'bar'}
          onSelectValue={(value) => chart.dimension && onSelectValue(chart.dimension, value)}
        />
      )}
    </section>
  );
};

export const SavedDashboardPanel = ({
  workbook,
  layout,
  change,
  selectedId,
  onChartSaved,
  mode = 'charts',
}: {
  workbook: Workbook;
  layout: Workbook;
  change: (update: (current: Workbook) => Workbook) => void;
  selectedId: number | null;
  onChartSaved: (sheetId: string, chartId: number) => void;
  mode?: 'controls' | 'charts';
}) => {
  const t = useTranslations('kpis');
  const m = useTranslations('chartManagement');
  const local = useTranslations('localWorkbook');
  const client = useQueryClient();
  const [selectedSheetId, setSelectedSheetId] = useState('');
  const [draggedChartId, setDraggedChartId] = useState<number | null>(null);
  const [sharedSelection, setSharedSelection] = useState<{ column: string; value: string } | null>(
    null,
  );
  const dashboardId = selectedId;
  const dashboard = useQuery({
    queryKey: ['kpi-dashboard', dashboardId],
    queryFn: ({ signal }) => getKpiDashboard(dashboardId ?? 0, signal),
    enabled: dashboardId !== null,
  });
  const eligibleSheets = workbook.sheets.filter(
    (sheet) =>
      sheet.table &&
      (sheet.dimension || sheet.measure) &&
      (sheet.aggregation === 'count' || sheet.measure) &&
      parseChartInfo(sheet.infoJson),
  );
  const saveSheet = useMutation({
    mutationFn: async () => {
      const sheet = eligibleSheets.find((item) => item.id === selectedSheetId);
      if (!sheet || dashboardId === null) throw new Error(m('chooseChart'));
      if (sheet.savedChartId) {
        await attachKpiChart(dashboardId, sheet.savedChartId);
        return;
      }
      const chartType: KpiChartType =
        sheet.chart === 'line' || sheet.chart === 'area'
          ? 'line'
          : sheet.chart === 'pie'
            ? 'pie'
            : sheet.chart === 'table'
              ? 'table'
              : 'bar';
      const created = await createKpiChart({
        title: (sheet.widgetTitle || sheet.name).trim(),
        table_name: sheet.table,
        dimension: sheet.dimension,
        ...(sheet.dimension ? { dimension_granularity: sheet.dimensionGranularity } : {}),
        ...(sheet.measure ? { measure: sheet.measure } : {}),
        aggregation: sheet.aggregation,
        filters: sheet.filters,
        limit: 100,
        info: {
          ...parseChartInfo(sheet.infoJson),
          chart_type: chartType,
          x_label: sheet.xAxisTitle,
          y_label: sheet.yAxisTitle,
        },
      });
      onChartSaved(sheet.id, created.id);
      await attachKpiChart(dashboardId, created.id);
    },
    onSuccess: () => {
      setSelectedSheetId('');
      void client.invalidateQueries({ queryKey: ['kpi-charts'] });
      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
      void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
    },
  });
  if (mode === 'charts' && !dashboard.data?.charts.length) return null;
  return (
    <section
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
              {mode === 'controls' && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={m('localChart')}
                      value={selectedSheetId}
                      onChange={(event) => setSelectedSheetId(event.target.value)}
                    >
                      <option value="">{m('chooseLocalChart')}</option>
                      {eligibleSheets.map((sheet) => (
                        <option key={sheet.id} value={sheet.id}>
                          {sheet.widgetTitle || sheet.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      disabled={!selectedSheetId || saveSheet.isPending}
                      onClick={() => saveSheet.mutate()}
                    >
                      {m('saveLocalChart')}
                    </Button>
                  </div>
                  {saveSheet.isError && <p role="alert">{saveSheet.error.message}</p>}
                  <DashboardChartManager
                    dashboardId={dashboardId}
                    charts={dashboard.data.charts}
                    onChanged={() => {
                      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
                      void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
                      void client.invalidateQueries({ queryKey: ['kpi-chart'] });
                    }}
                  />
                </>
              )}
              {mode === 'charts' && (
                <div className="nb-workbook-saved-chart-grid">
                  {sharedSelection && (
                    <div className="nb-workbook-chart-selection">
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
                        sharedSelection={sharedSelection}
                        onSelectValue={(column, value) => setSharedSelection({ column, value })}
                        refreshSeconds={layout.refreshSeconds}
                        size={
                          layout.dashboardCards[`server-${chart.id}`] ?? { width: 2, height: 1 }
                        }
                        onDragStart={() => setDraggedChartId(chart.id)}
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
    </section>
  );
};
