import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  getKpiChartFilterValues,
  type KpiChart,
  type KpiChartFilter,
  type KpiChartFilterSelection,
} from '@/features/kpis/api/kpi-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import { ChartFilterDatePicker } from '../molecules/ChartFilterDatePicker';

interface FilterProps {
  chartId: number;
  filter: KpiChartFilter;
  selection?: KpiChartFilterSelection;
  onChange: (selection: KpiChartFilterSelection | null) => void;
}

function DateFilter({ filter, selection, onChange }: FilterProps) {
  const t = useTranslations('chartManagement');
  const selectedFrom = selection && 'from_date' in selection ? selection.from_date : '';
  const selectedTo = selection && 'to_date' in selection ? selection.to_date : '';
  const [draft, setDraft] = useState({ from: '', to: '', base: '' });
  const selectionKey = `${selectedFrom}|${selectedTo}`;
  const from = draft.base === selectionKey ? draft.from : selectedFrom;
  const to = draft.base === selectionKey ? draft.to : selectedTo;
  const update = (start: string, end: string) =>
    onChange(
      start && end && start <= end
        ? { filter_id: filter.id, from_date: start, to_date: end }
        : null,
    );
  return (
    <div className="grid grid-cols-2 gap-1">
      <ChartFilterDatePicker
        label={`${filter.title} ${t('fromDate')}`}
        placeholder={t('fromDate')}
        max={to || undefined}
        value={from}
        onChange={(value) => {
          setDraft({ from: value, to, base: selectionKey });
          update(value, to);
        }}
      />
      <ChartFilterDatePicker
        label={`${filter.title} ${t('toDate')}`}
        placeholder={t('toDate')}
        value={to}
        min={from || undefined}
        onChange={(value) => {
          setDraft({ from, to: value, base: selectionKey });
          update(from, value);
        }}
      />
    </div>
  );
}

function ValueFilter({ chartId, filter, selection, onChange }: FilterProps) {
  const t = useTranslations('chartManagement');
  const [offset, setOffset] = useState(0);
  const values = useQuery({
    queryKey: ['kpi-chart-filter-values', chartId, filter.id, offset],
    queryFn: ({ signal }) => getKpiChartFilterValues(chartId, filter.id, offset, signal),
  });
  const chosen = selection && 'value' in selection ? selection.value[0] : undefined;
  const selectedValue =
    chosen === null ? '__null__' : chosen === undefined ? '' : `${typeof chosen}:${chosen}`;
  const getKey = (value: string | number | boolean | null) =>
    value === null ? '__null__' : `${typeof value}:${value}`;
  const item = (key: string) => values.data?.results.find((value) => getKey(value) === key);
  return (
    <div className="grid gap-2">
      {values.isPending && <p role="status">{t('loading')}</p>}
      {values.isError && <p role="alert">{values.error.message}</p>}
      <SelectField
        className="h-8 text-xs"
        aria-label={filter.title}
        value={selectedValue}
        onValueChange={(key) => {
          const value = item(key);
          onChange(value === undefined ? null : { filter_id: filter.id, value: [value] });
        }}
        disabled={values.isPending || !values.data?.results.length}
      >
        <SelectOption value="">{t('chooseFilterValue')}</SelectOption>
        {values.data?.results.map((value) => {
          const key = getKey(value);
          return (
            <SelectOption key={key} value={key}>
              {value === null ? t('emptyValue') : String(value)}
            </SelectOption>
          );
        })}
      </SelectField>
      {values.data && values.data.count > 100 && (
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!offset}
            onClick={() => setOffset(Math.max(0, offset - 100))}
          >
            {t('previous')}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!values.data.next}
            onClick={() => setOffset(offset + 100)}
          >
            {t('next')}
          </Button>
        </div>
      )}
    </div>
  );
}

function BooleanFilter(props: FilterProps) {
  return <ValueFilter {...props} />;
}
function TextFilter(props: FilterProps) {
  return <ValueFilter {...props} />;
}
function NumberFilter(props: FilterProps) {
  return <ValueFilter {...props} />;
}

function FilterControl(props: FilterProps) {
  const t = useTranslations('chartManagement');
  const { filter, selection, onChange } = props;
  const Component = {
    date: DateFilter,
    text: TextFilter,
    number: NumberFilter,
    boolean: BooleanFilter,
  }[filter.filter_type];
  return (
    <div className="nb-chart-filter-control">
      <Component
        key={
          selection && 'from_date' in selection
            ? `${selection.from_date}|${selection.to_date}`
            : filter.id
        }
        {...props}
      />
      {selection && (
        <Button
          className="nb-chart-filter-clear"
          type="button"
          variant="outline"
          aria-label={`${t('clear')}: ${filter.title}`}
          onClick={() => onChange(null)}
        >
          {t('clear')}
        </Button>
      )}
    </div>
  );
}

interface ChartFilterControlsProps {
  chartId: number;
  filters: KpiChartFilter[];
  selections: KpiChartFilterSelection[];
  onChange: (selections: KpiChartFilterSelection[]) => void;
}

export function ChartFilterControls({
  chartId,
  filters,
  selections,
  onChange,
}: ChartFilterControlsProps) {
  return filters.length ? (
    <div className="grid gap-2">
      {filters.map((filter) => (
        <FilterControl
          key={filter.id}
          chartId={chartId}
          filter={filter}
          selection={selections.find((item) => item.filter_id === filter.id)}
          onChange={(selection) =>
            onChange([
              ...selections.filter((item) => item.filter_id !== filter.id),
              ...(selection ? [selection] : []),
            ])
          }
        />
      ))}
    </div>
  ) : null;
}

export function DashboardFilterControls({
  charts,
  selections,
  onChange,
}: {
  charts: KpiChart[];
  selections: KpiChartFilterSelection[];
  onChange: (selections: KpiChartFilterSelection[]) => void;
}) {
  const filters = new Map<number, { chartId: number; filter: KpiChartFilter }>();
  for (const chart of charts) {
    for (const filter of chart.chart_filters ?? []) {
      if (!filters.has(filter.id)) filters.set(filter.id, { chartId: chart.id, filter });
    }
  }

  if (!filters.size) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from(filters.values(), ({ chartId, filter }) => (
        <div key={filter.id} className="grid content-start gap-1">
          <span className="text-xs font-medium">{filter.title}</span>
          <FilterControl
            chartId={chartId}
            filter={filter}
            selection={selections.find((item) => item.filter_id === filter.id)}
            onChange={(selection) =>
              onChange([
                ...selections.filter((item) => item.filter_id !== filter.id),
                ...(selection ? [selection] : []),
              ])
            }
          />
        </div>
      ))}
    </div>
  );
}
