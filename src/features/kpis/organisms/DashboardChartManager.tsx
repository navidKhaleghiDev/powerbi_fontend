import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, GripVertical, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  attachKpiChart,
  createKpiChartFilter,
  getMartColumns,
  listKpiCharts,
  listMarts,
  type KpiChart,
} from '@/features/kpis/api/kpi-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const dashboardChartDragType = 'netbi/dashboard-chart';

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
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [title, setTitle] = useState('');
  const [mart, setMart] = useState('');
  const [column, setColumn] = useState('');
  const catalog = useQuery({
    queryKey: ['kpi-charts'],
    queryFn: ({ signal }) => listKpiCharts(signal),
  });
  const marts = useQuery({
    queryKey: ['kpi-marts'],
    queryFn: ({ signal }) => listMarts(signal),
    enabled: dialogOpen,
  });
  const columns = useQuery({
    queryKey: ['kpi-mart-columns', mart],
    queryFn: ({ signal }) => getMartColumns(mart, signal),
    enabled: dialogOpen && Boolean(mart),
  });
  const attached = new Set(charts.map((chart) => chart.id));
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
      setDialogOpen(false);
      setSelected([]);
      setTitle('');
      setMart('');
      setColumn('');
    },
  });
  const availableColumns = columns.data?.columns.map(({ name }) => name) ?? [];
  return (
    <section className="nb-dashboard-chart-manager space-y-4 rounded-xl border p-4">
      <h2 className="font-semibold">{t('manageCharts')}</h2>
      {catalog.isPending && <p role="status">{t('loading')}</p>}
      {catalog.isError && <p role="alert">{catalog.error.message}</p>}
      {catalog.data?.length === 0 && <p>{t('noChartsAvailable')}</p>}
      <ul className="nb-dashboard-chart-list" aria-label={t('availableCharts')}>
        {catalog.data?.map((chart) => (
          <li
            className="nb-dashboard-chart-item"
            key={chart.id}
            draggable={!attached.has(chart.id)}
            onDragStart={(event) => {
              event.dataTransfer.setData(dashboardChartDragType, String(chart.id));
            }}
          >
            <GripVertical size={14} aria-hidden />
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
      <Button
        className="nb-dashboard-filter-create"
        type="button"
        variant="outline"
        onClick={() => setDialogOpen(true)}
      >
        {t('createFilter')}
      </Button>
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle>{t('createFilter')}</DialogTitle>
        <form
          className="nb-chart-filter-dialog"
          onSubmit={(event) => {
            event.preventDefault();
            if (selected.length && title.trim() && column) createFilter.mutate();
          }}
        >
          <fieldset>
            <legend>{t('availableCharts')}</legend>
            {charts.map((chart) => (
              <label key={chart.id}>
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
          </fieldset>
          <Input
            aria-label={t('filterTitle')}
            placeholder={t('filterTitle')}
            value={title}
            maxLength={100}
            onChange={(event) => setTitle(event.target.value)}
          />
          <label>
            {t('mart')}
            <select
              value={mart}
              onChange={(event) => {
                setMart(event.target.value);
                setColumn('');
              }}
            >
              <option value="">{t('chooseMart')}</option>
              {marts.data?.marts.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('filterColumn')}
            <select
              value={column}
              disabled={!mart || columns.isPending}
              onChange={(event) => setColumn(event.target.value)}
            >
              <option value="">{t('filterColumn')}</option>
              {availableColumns.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {marts.isError && <p role="alert">{marts.error.message}</p>}
          {columns.isError && <p role="alert">{columns.error.message}</p>}
          {createFilter.isError && <p role="alert">{createFilter.error.message}</p>}
          <Button
            type="submit"
            disabled={!selected.length || !title.trim() || !column || createFilter.isPending}
          >
            {t('saveFilter')}
          </Button>
        </form>
      </Dialog>
    </section>
  );
};
