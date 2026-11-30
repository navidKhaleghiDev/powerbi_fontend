import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, notFound, useNavigate, useParams } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  deleteKpiChart,
  deleteKpiDashboard,
  detachKpiChart,
  getKpiChart,
  getKpiDashboard,
  type KpiChart,
  type KpiChartFilterSelection,
} from '@/features/kpis/api/kpi-api';
import { ChartFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { DashboardChartManager } from '@/features/kpis/organisms/DashboardChartManager';
import { KpiResultView } from '@/features/kpis/organisms/KpiResultView';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';
import { Typography } from '@/shared/ui/atoms/typography/typography';

const SavedChart = ({
  chart,
  dashboardId,
  onChanged,
  selections,
  onSelectionsChange,
}: {
  chart: KpiChart;
  dashboardId: number;
  onChanged: () => void;
  selections: KpiChartFilterSelection[];
  onSelectionsChange: (selections: KpiChartFilterSelection[]) => void;
}) => {
  const t = useTranslations('kpis');
  const m = useTranslations('chartManagement');
  const filterIds = new Set((chart.chart_filters ?? []).map((filter) => filter.id));
  const chartSelections = selections.filter((item) => filterIds.has(item.filter_id));
  const result = useQuery({
    queryKey: ['kpi-chart', chart.id, chartSelections],
    queryFn: ({ signal }) => getKpiChart(chart.id, signal, chartSelections),
    placeholderData: (previous) => previous,
  });
  const detach = useMutation({
    mutationFn: () => detachKpiChart(dashboardId, chart.id),
    onSuccess: onChanged,
  });
  const remove = useMutation({ mutationFn: () => deleteKpiChart(chart.id), onSuccess: onChanged });
  return (
    <section className="min-h-64 rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Typography as="h2" variant={null} className="font-semibold">
          {chart.title}
        </Typography>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={detach.isPending}
            onClick={() => {
              if (confirmDestructiveAction(m('confirmRemove'))) detach.mutate();
            }}
          >
            {m('detach')}
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-label={m('deleteChart')}
            disabled={remove.isPending}
            onClick={() => {
              if (confirmDestructiveAction(m('confirmDeleteChart'))) remove.mutate();
            }}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
      {result.isPending && <p role="status">{t('loading')}</p>}
      {result.isError && <p role="alert">{result.error.message}</p>}
      {detach.isError && <p role="alert">{detach.error.message}</p>}
      {remove.isError && <p role="alert">{remove.error.message}</p>}
      {result.data && (
        <>
          <ChartFilterControls
            chartId={chart.id}
            filters={result.data.chart.chart_filters ?? []}
            selections={chartSelections}
            onChange={(next) =>
              onSelectionsChange([
                ...selections.filter((item) => !filterIds.has(item.filter_id)),
                ...next,
              ])
            }
          />
          <KpiResultView
            result={result.data.query}
            title={chart.title}
            kind={chart.info?.chart_type ?? chart.info?.type ?? 'bar'}
          />
        </>
      )}
    </section>
  );
};

export const KpiDashboardPage = () => {
  const { dashboardId } = useParams({ from: '/$locale/kpis/$dashboardId' });
  const id = Number(dashboardId);
  if (!Number.isSafeInteger(id) || id < 1) {
    // TanStack Router uses this thrown value to render the route's 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw notFound();
  }
  const t = useTranslations('kpis');
  const m = useTranslations('chartManagement');
  const locale = useLocale();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [selections, setSelections] = useState<KpiChartFilterSelection[]>([]);
  const dashboard = useQuery({
    queryKey: ['kpi-dashboard', id],
    queryFn: ({ signal }) => getKpiDashboard(id, signal),
  });
  const removeDashboard = useMutation({
    mutationFn: () => deleteKpiDashboard(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboards'] });
      void navigate({ to: '/$locale/kpis', params: { locale }, replace: true });
    },
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['kpi-dashboard', id] });
    void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
    void client.invalidateQueries({ queryKey: ['kpi-charts'] });
    void client.invalidateQueries({ queryKey: ['kpi-chart'] });
  };
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <Link to="/$locale/kpis" params={{ locale }} className="text-sm underline">
        {t('backToDashboards')}
      </Link>
      {dashboard.isPending && <p role="status">{t('loading')}</p>}
      {dashboard.isError && <p role="alert">{dashboard.error.message}</p>}
      {dashboard.data && (
        <>
          <header className="flex items-start justify-between gap-2">
            <div>
              <Typography as="h1" variant={null} className="text-2xl font-semibold">
                {dashboard.data.title}
              </Typography>
              <p>{dashboard.data.description}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              aria-label={m('deleteDashboard')}
              disabled={removeDashboard.isPending}
              onClick={() => {
                if (confirmDestructiveAction(m('confirmDeleteDashboard'))) removeDashboard.mutate();
              }}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </header>
          {removeDashboard.isError && <p role="alert">{removeDashboard.error.message}</p>}
          <DashboardChartManager
            dashboardId={id}
            charts={dashboard.data.charts}
            onChanged={refresh}
          />
          <div className="grid gap-4 md:grid-cols-2">
            {dashboard.data.charts.map((chart) => (
              <SavedChart
                key={chart.id}
                chart={chart}
                dashboardId={id}
                onChanged={refresh}
                selections={selections}
                onSelectionsChange={setSelections}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
};
