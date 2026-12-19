import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { createKpiDashboard } from '@/features/kpis/api/kpi-api';
import { KEY_KPI_CHARTS, KEY_KPI_DASHBOARDS, KEY_KPI_SHEETS } from '@/features/kpis/api/query-keys';
import {
  createDashboardFormSchema,
  type DashboardFormValues,
} from '@/features/kpis/lib/dashboard-form-schema';
import { Button } from '@/shared/ui/atoms/button/button';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';

export function CreateKpiDashboardForm({
  onCreated,
  onCancel,
}: {
  onCreated: (id: number) => void;
  onCancel: () => void;
}) {
  const t = useTranslations('kpis');
  const analytics = useTranslations('analytics');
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
  const create = useMutation({
    mutationFn: async (values: DashboardFormValues) => {
      const dashboard = await createKpiDashboard({
        title: values.title,
        description: values.description,
      });
      return dashboard;
    },
    onSuccess: (dashboard) => {
      void client.invalidateQueries({ queryKey: [...KEY_KPI_DASHBOARDS] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_CHARTS] });
      void client.invalidateQueries({ queryKey: [...KEY_KPI_SHEETS] });
      onCreated(dashboard.id);
    },
  });
  return (
    <form
      className="kpi-management-panel space-y-4"
      noValidate
      onSubmit={handleSubmit((values) => {
        create.mutate(values);
      })}
    >
      <h3 className="text-xl font-semibold">{t('createDashboard')}</h3>
      <label className="grid gap-1 text-sm">
        {t('dashboardTitle')}
        <Input
          maxLength={100}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? 'createkpidashboardform-title-error' : undefined}
          {...register('title')}
        />
        <FieldError id="createkpidashboardform-title-error">{errors.title?.message}</FieldError>
      </label>
      <label className="grid gap-1 text-sm">
        {t('dashboardDescription')}
        <Input {...register('description')} />
      </label>
      <div className="nb-dashboard-create-actions flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          className="nb-dashboard-create-cancel"
          onClick={onCancel}
          disabled={create.isPending}
        >
          {analytics('cancel')}
        </Button>
        <Button
          type="submit"
          className="nb-dashboard-create-submit"
          disabled={create.isPending || !title.trim()}
        >
          {t('saveDashboard')}
        </Button>
      </div>
      {create.isError && <p role="alert">{create.error.message}</p>}
    </form>
  );
}
