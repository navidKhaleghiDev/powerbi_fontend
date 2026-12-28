import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, GripVertical, Plus, Search } from 'lucide-react';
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
import { KEY_KPI_CHART, KEY_KPI_CHARTS } from '@/features/kpis/api/query-keys';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const dashboardChartDragType = 'netbi/dashboard-chart';

interface DashboardChartManagerProps {
  dashboardId: number;
  charts: KpiChart[];
  onChanged: (action: 'attach' | 'filter') => void;
  onCreateSheet?: () => void;
}

export function DashboardChartManager({
  dashboardId,
  charts,
  onChanged,
  onCreateSheet,
}: DashboardChartManagerProps) {
  const t = useTranslations('chartManagement');
  const overview = useTranslations('overviewHome');
  const local = useTranslations('localWorkbook');
  const client = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [title, setTitle] = useState('');
  const [mart, setMart] = useState('');
  const [column, setColumn] = useState('');
  const [search, setSearch] = useState('');
  const catalog = useQuery({
    queryKey: [...KEY_KPI_CHARTS],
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
      void client.invalidateQueries({ queryKey: [...KEY_KPI_CHARTS] });
    },
  });
  const createFilter = useMutation({
    mutationFn: () => createKpiChartFilter({ charts: selected, title: title.trim(), column }),
    onSuccess: () => {
      onChanged('filter');
      void client.invalidateQueries({ queryKey: [...KEY_KPI_CHART] });
      setDialogOpen(false);
      setSelected([]);
      setTitle('');
      setMart('');
      setColumn('');
    },
  });
  const availableColumns = columns.data?.columns.map(({ name }) => name) ?? [];
  const matchingCharts = catalog.data?.filter((chart) =>
    chart.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  return (
    <section className="nb-dashboard-chart-manager space-y-4 rounded-xl border p-4">
      <div className="nb-dashboard-manager-section">
        <div className="nb-dashboard-library-heading">
          <h2 className="font-semibold">{overview('sheets')}</h2>
          <span>{matchingCharts?.length ?? 0}</span>
        </div>
        <label className="nb-dashboard-library-search h-10! max-h-10! min-h-10! shrink-0">
          <Search size={16} aria-hidden />
          <SearchInput
            className="h-full! max-h-full! min-h-0!"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={local('searchCharts')}
            aria-label={local('searchCharts')}
          />
        </label>
        {onCreateSheet && (
          <Button
            className="nb-dashboard-create-sheet"
            type="button"
            variant="outline"
            onClick={onCreateSheet}
          >
            <Plus size={16} aria-hidden />
            {overview('createSheet')}
          </Button>
        )}
        {catalog.isPending && <p role="status">{t('loading')}</p>}
        {catalog.isError && <p role="alert">{catalog.error.message}</p>}
        {catalog.data?.length === 0 && <p>{t('noChartsAvailable')}</p>}
        <ul className="nb-dashboard-chart-list" aria-label={t('availableCharts')}>
          {matchingCharts?.map((chart) => (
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
      </div>
      <div className="nb-dashboard-manager-section nb-dashboard-manager-filters">
        <h2 className="font-semibold">{t('createFilter')}</h2>
        <Button
          className="nb-dashboard-filter-create"
          type="button"
          variant="outline"
          onClick={() => setDialogOpen(true)}
        >
          {t('createFilter')}
        </Button>
      </div>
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
            <SelectField
              aria-label={t('mart')}
              value={mart}
              onValueChange={(value) => {
                setMart(value);
                setColumn('');
              }}
            >
              <SelectOption value="">{t('chooseMart')}</SelectOption>
              {marts.data?.marts.map((name) => (
                <SelectOption key={name} value={name}>
                  {name}
                </SelectOption>
              ))}
            </SelectField>
          </label>
          <label>
            {t('filterColumn')}
            <SelectField
              aria-label={t('filterColumn')}
              value={column}
              disabled={!mart || columns.isPending}
              onValueChange={setColumn}
            >
              <SelectOption value="">{t('filterColumn')}</SelectOption>
              {availableColumns.map((name) => (
                <SelectOption key={name} value={name}>
                  {name}
                </SelectOption>
              ))}
            </SelectField>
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
}
