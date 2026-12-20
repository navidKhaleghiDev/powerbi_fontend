import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import { useGetMartColumns, useGetMarts, usePostKpiChartFilter } from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_DASHBOARD,
  KEY_KPI_DASHBOARDS,
} from '@/features/kpis/api/query-keys';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

interface Props {
  chartIds: number[];
  onComplete: () => void;
}

export function DashboardFilterForm({ chartIds, onComplete }: Props) {
  const [title, setTitle] = useState('');
  const [mart, setMart] = useState('');
  const [column, setColumn] = useState('');
  const t = useTranslations('chartManagement');
  const marts = useGetMarts();
  const columns = useGetMartColumns(mart, true);
  const create = usePostKpiChartFilter();

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!chartIds.length || !title.trim() || !column) return;
        create.mutate(
          { charts: chartIds, title: title.trim(), column },
          {
            onSuccess: () => {
              void invalidateQueries(KEY_KPI_CHART);
              void invalidateQueries(KEY_KPI_DASHBOARD);
              void invalidateQueries(KEY_KPI_DASHBOARDS);
              onComplete();
            },
          },
        );
      }}
    >
      <p className="m-0 text-xs text-text-tertiary">{t('filterSharedNotice')}</p>
      <Input
        aria-label={t('filterTitle')}
        placeholder={t('filterTitle')}
        value={title}
        maxLength={100}
        onChange={(event) => setTitle(event.target.value)}
      />
      <label className="grid gap-1 text-sm">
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
      <label className="grid gap-1 text-sm">
        {t('filterColumn')}
        <SelectField
          aria-label={t('filterColumn')}
          value={column}
          disabled={!mart || columns.isPending}
          onValueChange={setColumn}
        >
          <SelectOption value="">{t('filterColumn')}</SelectOption>
          {columns.data?.columns.map(({ name }) => (
            <SelectOption key={name} value={name}>
              {name}
            </SelectOption>
          ))}
        </SelectField>
      </label>
      {(marts.isPending || (mart && columns.isPending)) && <p role="status">{t('loading')}</p>}
      {marts.isError && <p role="alert">{marts.error.message}</p>}
      {columns.isError && <p role="alert">{columns.error.message}</p>}
      {create.isError && <p role="alert">{create.error.message}</p>}
      <Button
        type="submit"
        disabled={!chartIds.length || !title.trim() || !column || create.isPending}
      >
        {t('saveFilter')}
      </Button>
      <Button type="button" variant="outline" disabled={create.isPending} onClick={onComplete}>
        {t('cancel')}
      </Button>
    </form>
  );
}
