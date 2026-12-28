import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  useGetMartColumns,
  useGetMarts,
  usePostKpiChartFilter,
  type KpiChart,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_DASHBOARD,
  KEY_KPI_DASHBOARDS,
} from '@/features/kpis/api/query-keys';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import { useGetWorkbookSemanticTables } from '../api/local-workbook-api';
import { semanticCatalogTable, useGetSemanticModels } from '../api/saved-semantic-models';
import { dashboardFilterSchema, type DashboardFilterValues } from '../lib/dashboard-filter-schema';

interface Props {
  chartIds: number[];
  chartScoped?: boolean;
  chart?: KpiChart;
  onComplete: () => void;
}

export function DashboardFilterForm({ chartIds, chartScoped = false, chart, onComplete }: Props) {
  const t = useTranslations('chartManagement');
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<DashboardFilterValues>({
    resolver: zodResolver(dashboardFilterSchema),
    defaultValues: { title: '', mart: '', column: '' },
  });
  const [title, selectedMart, column] = useWatch({ control, name: ['title', 'mart', 'column'] });
  const semanticId = chartScoped ? (chart?.semantic_model ?? null) : null;
  const mart = chartScoped ? (semanticId === null ? (chart?.table_name ?? '') : '') : selectedMart;
  const marts = useGetMarts(!chartScoped);
  const columns = useGetMartColumns(mart, Boolean(mart));
  const semanticModels = useGetSemanticModels(semanticId !== null);
  const semanticTables = useGetWorkbookSemanticTables(semanticId, semanticId !== null);
  const semanticModel = semanticModels.data?.find((model) => model.id === semanticId);
  const availableColumns =
    semanticId !== null
      ? semanticCatalogTable(semanticId, semanticTables.data ?? []).columns
      : (columns.data?.columns ?? []);
  const sourcePending =
    semanticId !== null
      ? semanticModels.isPending || semanticTables.isPending
      : Boolean(mart) && columns.isPending;
  const sourceError =
    semanticId !== null ? (semanticModels.error ?? semanticTables.error) : columns.error;
  const sourceUnavailable =
    chartScoped &&
    !sourcePending &&
    !sourceError &&
    (!chart || (semanticId !== null ? !semanticModel : !mart));
  const sourceReady =
    !sourcePending &&
    !sourceError &&
    !sourceUnavailable &&
    Boolean(semanticId !== null ? semanticModel : mart);
  const create = usePostKpiChartFilter();

  return (
    <form
      className="grid gap-3"
      onSubmit={handleSubmit(({ title, column }) => {
        if (!chartIds.length || !sourceReady) return;
        create.mutate(
          { charts: chartIds, title, column },
          {
            onSuccess: () => {
              void invalidateQueries(KEY_KPI_CHART);
              void invalidateQueries(KEY_KPI_DASHBOARD);
              void invalidateQueries(KEY_KPI_DASHBOARDS);
              onComplete();
            },
          },
        );
      })}
    >
      <p className="m-0 text-xs text-text-tertiary">
        {t(chartScoped ? 'filterChartNotice' : 'filterSharedNotice')}
      </p>
      <Input
        className="h-10! border-border-default! bg-surface-default! text-text-primary! scheme-light placeholder:text-text-tertiary"
        aria-label={t('filterTitle')}
        placeholder={t('filterTitle')}
        {...register('title')}
        aria-invalid={Boolean(errors.title)}
        maxLength={100}
      />
      {errors.title?.message && <p role="alert">{t(errors.title.message)}</p>}
      {chartScoped ? (
        <div className="grid gap-1 text-sm">
          <span>{t(semanticId !== null ? 'semanticLayer' : 'mart')}</span>
          {sourcePending ? (
            <div className="[&>div]:grid-cols-1">
              <LoadingSkeleton isPending count={1} />
            </div>
          ) : (
            <p className="m-0 rounded border border-border-default bg-surface-muted p-3 break-words">
              {semanticId !== null ? semanticModel?.title : mart}
            </p>
          )}
        </div>
      ) : (
        <label className="grid gap-1 text-sm">
          {t('mart')}
          <Controller
            name="mart"
            control={control}
            render={({ field }) => (
              <SelectField
                aria-label={t('mart')}
                value={field.value}
                onBlur={field.onBlur}
                onValueChange={(value) => {
                  field.onChange(value);
                  setValue('column', '');
                }}
              >
                <SelectOption value="">{t('chooseMart')}</SelectOption>
                {marts.data?.marts.map((name) => (
                  <SelectOption key={name} value={name}>
                    {name}
                  </SelectOption>
                ))}
              </SelectField>
            )}
          />
        </label>
      )}
      <label className="grid gap-1 text-sm">
        {t(chartScoped ? 'chartFilterColumn' : 'filterColumn')}
        <Controller
          name="column"
          control={control}
          render={({ field }) => (
            <SelectField
              aria-label={t(chartScoped ? 'chartFilterColumn' : 'filterColumn')}
              value={field.value}
              onBlur={field.onBlur}
              disabled={!sourceReady}
              onValueChange={field.onChange}
            >
              <SelectOption value="">
                {t(chartScoped ? 'chartFilterColumn' : 'filterColumn')}
              </SelectOption>
              {availableColumns.map(({ name, display_name }) => (
                <SelectOption key={name} value={name}>
                  {display_name && semanticId !== null
                    ? `${display_name} (${name})`
                    : display_name || name}
                </SelectOption>
              ))}
            </SelectField>
          )}
        />
      </label>
      {errors.column?.message && <p role="alert">{t(errors.column.message)}</p>}
      {((!chartScoped && marts.isPending) || (!chartScoped && sourcePending)) && (
        <div className="[&>div]:grid-cols-1">
          <LoadingSkeleton isPending count={1} />
        </div>
      )}
      {!chartScoped && marts.isError && <p role="alert">{marts.error.message}</p>}
      {sourceError && <p role="alert">{sourceError.message}</p>}
      {sourceUnavailable && <p role="alert">{t('filterSourceUnavailable')}</p>}
      {create.isError && <p role="alert">{create.error.message}</p>}
      <Button
        type="submit"
        disabled={!chartIds.length || !sourceReady || !title.trim() || !column || create.isPending}
      >
        {t('saveFilter')}
      </Button>
      <Button type="button" variant="outline" disabled={create.isPending} onClick={onComplete}>
        {t('cancel')}
      </Button>
    </form>
  );
}
