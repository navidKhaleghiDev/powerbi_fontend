import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  attachKpiChart,
  createKpiChartFilter,
  getKpiAvailableTables,
  listKpiCharts,
  type KpiChart,
} from '@/features/kpis/api/kpi-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

export const DashboardChartManager = ({
  dashboardId,
  charts,
  onChanged,
}: {
  dashboardId: number;
  charts: KpiChart[];
  onChanged: (action: 'attach' | 'filter') => void;
}) => {
  const t = useTranslations('chartManagement');
  const client = useQueryClient();
  const [selected, setSelected] = useState<number[]>([]);
  const [title, setTitle] = useState('');
  const [column, setColumn] = useState('');
  const catalog = useQuery({
    queryKey: ['kpi-charts'],
    queryFn: ({ signal }) => listKpiCharts(signal),
  });
  const tables = useQuery({
    queryKey: ['kpi-tables'],
    queryFn: ({ signal }) => getKpiAvailableTables(signal),
  });
  const attached = new Set(charts.map((chart) => chart.id));
  const selectedCharts = charts.filter((chart) => selected.includes(chart.id));
  const commonColumns = selectedCharts.length
    ? ((tables.data ?? [])
        .filter((table) => selectedCharts.some((chart) => chart.table_name === table.name))
        .reduce<string[] | null>((common, table) => {
          const names = table.columns.map((item) => item.name);
          return common === null ? names : common.filter((name) => names.includes(name));
        }, null) ?? [])
    : [];
  const attach = useMutation({
    mutationFn: (chartId: number) => attachKpiChart(dashboardId, chartId),
    onSuccess: () => {
      onChanged('attach');
      void client.invalidateQueries({ queryKey: ['kpi-charts'] });
    },
  });
  const createFilter = useMutation({
    mutationFn: () => createKpiChartFilter({ charts: selected, title: title.trim(), column }),
    onSuccess: () => {
      onChanged('filter');
      void client.invalidateQueries({ queryKey: ['kpi-chart'] });
      setSelected([]);
      setTitle('');
      setColumn('');
    },
  });
  return (
    <section className="nb-dashboard-chart-manager space-y-4 rounded-xl border p-4">
      <h2 className="font-semibold">{t('manageCharts')}</h2>
      {catalog.isPending && <p role="status">{t('loading')}</p>}
      {catalog.isError && <p role="alert">{catalog.error.message}</p>}
      {catalog.data?.length === 0 && <p>{t('noChartsAvailable')}</p>}
      <ul className="nb-dashboard-chart-list" aria-label={t('availableCharts')}>
        {catalog.data?.map((chart) => (
          <li key={chart.id}>
            <BarChart3 size={16} aria-hidden />
            <span title={chart.title}>{chart.title}</span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={`${t('attach')}: ${chart.title}`}
              disabled={attached.has(chart.id) || attach.isPending}
              onClick={() => attach.mutate(chart.id)}
            >
              <Plus size={14} aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      {attach.isError && <p role="alert">{attach.error.message}</p>}
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (selected.length && title.trim() && column) createFilter.mutate();
        }}
      >
        <h3 className="font-medium">{t('createFilter')}</h3>
        <div className="flex flex-wrap gap-3">
          {charts.map((chart) => (
            <label key={chart.id} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={selected.includes(chart.id)}
                onChange={(event) =>
                  setSelected((items) =>
                    event.target.checked
                      ? [...items, chart.id]
                      : items.filter((id) => id !== chart.id),
                  )
                }
              />
              {chart.title}
            </label>
          ))}
        </div>
        <Input
          aria-label={t('filterTitle')}
          placeholder={t('filterTitle')}
          value={title}
          maxLength={100}
          onChange={(event) => setTitle(event.target.value)}
        />
        <select
          aria-label={t('filterColumn')}
          value={column}
          onChange={(event) => setColumn(event.target.value)}
        >
          <option value="">{t('filterColumn')}</option>
          {commonColumns.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {tables.isError && <p role="alert">{tables.error.message}</p>}
        <Button
          type="submit"
          disabled={!selected.length || !title.trim() || !column || createFilter.isPending}
        >
          {t('saveFilter')}
        </Button>
        {createFilter.isError && <p role="alert">{createFilter.error.message}</p>}
      </form>
    </section>
  );
};
