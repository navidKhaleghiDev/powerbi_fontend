import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  getKpiChartFilterValues,
  type KpiChartFilter,
  type KpiChartFilterSelection,
} from '@/features/kpis/api/kpi-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

const FilterControl = ({
  chartId,
  filter,
  selection,
  onChange,
}: {
  chartId: number;
  filter: KpiChartFilter;
  selection?: KpiChartFilterSelection;
  onChange: (selection: KpiChartFilterSelection | null) => void;
}) => {
  const t = useTranslations('chartManagement');
  const [offset, setOffset] = useState(0);
  const [draft, setDraft] = useState({ from: '', to: '', base: '' });
  const selectedFrom = selection && 'from_date' in selection ? selection.from_date : '';
  const selectedTo = selection && 'to_date' in selection ? selection.to_date : '';
  const selectionKey = `${selectedFrom}|${selectedTo}`;
  const fromDate = draft.base === selectionKey ? draft.from : selectedFrom;
  const toDate = draft.base === selectionKey ? draft.to : selectedTo;
  const values = useQuery({
    queryKey: ['kpi-chart-filter-values', chartId, filter.id, offset],
    queryFn: ({ signal }) => getKpiChartFilterValues(chartId, filter.id, offset, signal),
    enabled: filter.filter_type !== 'date',
  });
  const selected = selection && 'values' in selection ? selection.values : [];
  const updateDateRange = (from: string, to: string) => {
    if (from && to && from <= to) onChange({ filter_id: filter.id, from_date: from, to_date: to });
    else onChange(null);
  };
  return (
    <fieldset className="space-y-2 rounded-lg border p-3">
      <legend className="font-medium">{filter.title}</legend>
      {filter.filter_type === 'date' ? (
        <div className="flex flex-wrap gap-2">
          <Input
            type="date"
            aria-label={`${filter.title} ${t('fromDate')}`}
            value={fromDate}
            onChange={(event) => {
              setDraft({ from: event.target.value, to: toDate, base: selectionKey });
              updateDateRange(event.target.value, toDate);
            }}
          />
          <Input
            type="date"
            aria-label={`${filter.title} ${t('toDate')}`}
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => {
              setDraft({ from: fromDate, to: event.target.value, base: selectionKey });
              updateDateRange(fromDate, event.target.value);
            }}
          />
        </div>
      ) : (
        <>
          {values.isPending && <p role="status">{t('loading')}</p>}
          {values.isError && <p role="alert">{values.error.message}</p>}
          <div className="flex max-h-40 flex-wrap gap-3 overflow-auto">
            {values.data?.results.map((value) => {
              const key = JSON.stringify(value);
              const checked = selected.some((item) => JSON.stringify(item) === key);
              return (
                <label key={key} className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? selected.filter((item) => JSON.stringify(item) !== key)
                        : [...selected, value];
                      onChange(next.length ? { filter_id: filter.id, values: next } : null);
                    }}
                  />
                  {value === null ? t('emptyValue') : String(value)}
                </label>
              );
            })}
          </div>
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
        </>
      )}
      {(selection || fromDate || toDate) && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setDraft({ from: '', to: '', base: '' });
            onChange(null);
          }}
        >
          {t('clear')}
        </Button>
      )}
    </fieldset>
  );
};

export const ChartFilterControls = ({
  chartId,
  filters,
  selections,
  onChange,
}: {
  chartId: number;
  filters: KpiChartFilter[];
  selections: KpiChartFilterSelection[];
  onChange: (selections: KpiChartFilterSelection[]) => void;
}) => {
  if (!filters.length) return null;
  return (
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
  );
};
