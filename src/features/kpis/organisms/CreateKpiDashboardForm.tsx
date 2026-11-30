import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import {
  attachKpiChart,
  createKpiChart,
  createKpiDashboard,
  getKpiAvailableTables,
} from '@/features/kpis/api/kpi-api';
import {
  isValidChart,
  newChart,
  toKpiChart,
  type ChartDraft,
} from '@/features/kpis/lib/chart-draft';
import {
  createDashboardFormSchema,
  type DashboardFormValues,
} from '@/features/kpis/lib/dashboard-form-schema';
import { KpiChartEditor } from '@/features/kpis/organisms/KpiChartEditor';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

export const CreateKpiDashboardForm = ({ onCreated }: { onCreated: (id: number) => void }) => {
  const t = useTranslations('kpis');
  const client = useQueryClient();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<DashboardFormValues>({
    resolver: zodResolver(createDashboardFormSchema(t('required'), t('invalid'))),
    defaultValues: { title: '', description: '' },
  });
  const title = useWatch({ control, name: 'title' });
  const [charts, setCharts] = useState<ChartDraft[]>([]);
  const tables = useQuery({
    queryKey: ['kpi-tables'],
    queryFn: ({ signal }) => getKpiAvailableTables(signal),
  });
  const create = useMutation({
    mutationFn: async (values: DashboardFormValues) => {
      const dashboard = await createKpiDashboard({
        title: values.title,
        description: values.description,
      });
      for (const [position, draft] of charts.entries()) {
        const chart = await createKpiChart(toKpiChart(draft, position));
        await attachKpiChart(dashboard.id, chart.id);
      }
      return dashboard;
    },
    onSuccess: (dashboard) => {
      void client.invalidateQueries({ queryKey: ['kpi-dashboards'] });
      void client.invalidateQueries({ queryKey: ['kpi-charts'] });
      void client.invalidateQueries({ queryKey: ['kpi-sheets'] });
      onCreated(dashboard.id);
    },
  });
  return (
    <form
      className="kpi-management-panel space-y-4"
      noValidate
      onSubmit={handleSubmit((values) => {
        if (charts.every(isValidChart)) create.mutate(values);
      })}
    >
      <h3 className="text-xl font-semibold">{t('createDashboard')}</h3>
      <label className="grid gap-1 text-sm">
        {t('dashboardTitle')}
        <Input maxLength={100} aria-invalid={!!errors.title} {...register('title')} />
        {errors.title && <span role="alert">{errors.title.message}</span>}
      </label>
      <label className="grid gap-1 text-sm">
        {t('dashboardDescription')}
        <Input {...register('description')} />
      </label>
      {tables.isPending && <p role="status">{t('loadingTables')}</p>}
      {tables.isError && <p role="alert">{tables.error.message}</p>}
      {tables.data?.length === 0 && <p>{t('noTables')}</p>}
      {charts.map((chart) => (
        <KpiChartEditor
          key={chart.id}
          chart={chart}
          tables={tables.data ?? []}
          onChange={(updated) =>
            setCharts((items) => items.map((item) => (item.id === updated.id ? updated : item)))
          }
          onRemove={() => setCharts((items) => items.filter((item) => item.id !== chart.id))}
        />
      ))}
      <div className="nb-dashboard-create-actions flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={!tables.data?.length}
          onClick={() => setCharts((items) => [...items, newChart()])}
        >
          {t('addChart')}
        </Button>
        <Button disabled={create.isPending || !title.trim() || !charts.every(isValidChart)}>
          {t('saveDashboard')}
        </Button>
      </div>
      {create.isError && <p role="alert">{create.error.message}</p>}
    </form>
  );
};
