import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GripVertical, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  detachKpiChart,
  getKpiChart,
  getKpiDashboard,
  attachKpiChart,
  type KpiChart,
  type KpiChartFilterSelection,
} from '@/features/kpis/api/kpi-api';
import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import {
  dashboardChartDragType,
  DashboardChartManager,
} from '@/features/kpis/organisms/DashboardChartManager';
import { DashboardChartPreview } from '@/features/kpis/organisms/KpiResultView';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

const SavedChartCard = ({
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
}: {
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
}) => {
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
    queryKey: ['kpi-chart', chart.id, selections],
    queryFn: ({ signal }) => getKpiChart(chart.id, signal, selections),
    refetchInterval: refreshSeconds > 0 ? refreshSeconds * 1000 : false,
  });
  const isSummary =
    result.data?.query.x.length === 1 && String(result.data.query.x[0]).toLowerCase() === 'total';
  return (
    <section
      id={`dashboard-chart-${chart.id}`}
      className="nb-workbook-saved-chart"
      style={{
        gridColumn: `span ${size.width}`,
        minHeight: `${isSummary && !editing ? 9 : size.height * 15}rem`,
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
        onDragStart={(event) => {
          if (!editing) return;
          event.dataTransfer.setData('text/plain', String(chart.id));
          onDragStart();
        }}
      >
        {editing && <GripVertical size={16} aria-hidden />}
        <h3>{chart.title}</h3>
        {editing && (
          <div className="nb-saved-chart-actions">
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
      {result.isError && <p role="alert">{result.error.message}</p>}
      {result.data && (
        <DashboardChartPreview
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
  layout,
  change,
  selectedId,
  mode = 'charts',
  onCreateSheet,
  editing = false,
}: {
  layout: Workbook;
  change: (update: (current: Workbook) => Workbook) => void;
  selectedId: number | null;
  mode?: 'controls' | 'charts';
  onCreateSheet?: () => void;
  editing?: boolean;
}) => {
  const t = useTranslations('kpis');
  const local = useTranslations('localWorkbook');
  const client = useQueryClient();
  const [draggedChartId, setDraggedChartId] = useState<number | null>(null);
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [sharedSelection, setSharedSelection] = useState<{ column: string; value: string } | null>(
    null,
  );
  const dashboardId = selectedId;
  const [actionError, setActionError] = useState('');
  const attach = useMutation({
    mutationFn: (chartId: number) => attachKpiChart(dashboardId ?? 0, chartId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
      void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
    },
  });
  const detach = useMutation({
    mutationFn: (chartId: number) => detachKpiChart(dashboardId ?? 0, chartId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboard', dashboardId] });
      void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
    },
  });
  const dashboard = useQuery({
    queryKey: ['kpi-dashboard', dashboardId],
    queryFn: ({ signal }) => getKpiDashboard(dashboardId ?? 0, signal),
    enabled: dashboardId !== null,
  });
  return (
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
                      void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
                      void client.invalidateQueries({ queryKey: ['kpi-chart'] });
                    }}
                  />
                </>
              )}
              {mode === 'charts' && (
                <>
                  <DashboardFilterControls
                    charts={dashboard.data.charts}
                    selections={filterSelections}
                    onChange={setFilterSelections}
                  />
                  <div className="nb-workbook-saved-chart-grid">
                    {!dashboard.data.charts.length && (
                      <p className="nb-dashboard-drop-hint">{t('dropChartHere')}</p>
                    )}
                    {(actionError || attach.isError || detach.isError) && (
                      <p role="alert">
                        {actionError || attach.error?.message || detach.error?.message}
                      </p>
                    )}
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
                          filterSelections={filterSelections}
                          sharedSelection={sharedSelection}
                          onSelectValue={(column, value) => setSharedSelection({ column, value })}
                          editing={editing}
                          refreshSeconds={layout.refreshSeconds}
                          size={
                            layout.dashboardCards[`server-${chart.id}`] ?? { width: 2, height: 1 }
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
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
};
