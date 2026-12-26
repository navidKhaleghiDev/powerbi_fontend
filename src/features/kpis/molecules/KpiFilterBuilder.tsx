import { Plus, X } from 'lucide-react';
import { useTranslations } from 'use-intl';

import {
  kpiFilterNeedsValue,
  kpiFilterOperators,
  kpiFilterPlaceholder,
  type KpiMockColumn,
} from '@/features/kpis/lib/kpi-create-data';
import { createEmptyFilter, type KpiFilterDraft } from '@/features/kpis/lib/kpi-create-types';
import { KPI_LIGHT_FIELD_CLASS } from '@/features/kpis/lib/kpi-field-style';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectOption } from '@/shared/ui/atoms/select/select';

import { KpiCombobox } from './KpiCombobox';

interface KpiFilterBuilderProps {
  columns: KpiMockColumn[];
  filters: KpiFilterDraft[];
  onChange: (filters: KpiFilterDraft[]) => void;
}

export function KpiFilterBuilder({ columns, filters, onChange }: KpiFilterBuilderProps) {
  const t = useTranslations('kpis');
  const operators = useTranslations('localWorkbook');

  const updateFilter = (id: string, patch: Partial<KpiFilterDraft>): void => {
    onChange(filters.map((filter) => (filter.id === id ? { ...filter, ...patch } : filter)));
  };

  const removeFilter = (id: string): void => {
    onChange(filters.filter((filter) => filter.id !== id));
  };

  const addFilter = (): void => {
    onChange([...filters, createEmptyFilter()]);
  };

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="m-0 text-sm font-semibold text-[var(--text-primary)]">{t('filters')}</h3>
          <p className="m-1 text-xs text-[var(--text-tertiary)]">{t('filterHint')}</p>
        </div>
        <Button type="button" variant="outline" onClick={addFilter}>
          <Plus size={16} aria-hidden="true" />
          {t('addFilter')}
        </Button>
      </div>

      {filters.length === 0 && (
        <p className="rounded-lg border border-dashed border-[var(--border-default)] px-4 py-6 text-center text-sm text-[var(--text-tertiary)]">
          {t('noFilters')}
        </p>
      )}

      {filters.map((filter) => (
        <div
          key={filter.id}
          className="grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-default)] p-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto]"
        >
          <div className="grid gap-1">
            <label
              htmlFor={`filter-column-${filter.id}`}
              className="text-xs font-medium text-[var(--text-tertiary)]"
            >
              {t('filterColumn')}
            </label>
            <KpiCombobox
              id={`filter-column-${filter.id}`}
              value={filter.column}
              onValueChange={(column) => updateFilter(filter.id, { column })}
            >
              <SelectOption value="">{t('choose')}</SelectOption>
              {columns.map((column) => (
                <SelectOption key={column.name} value={column.name}>
                  {column.label}
                </SelectOption>
              ))}
            </KpiCombobox>
          </div>

          <div className="grid gap-1">
            <label
              htmlFor={`filter-operator-${filter.id}`}
              className="text-xs font-medium text-[var(--text-tertiary)]"
            >
              {t('operator')}
            </label>
            <KpiCombobox
              id={`filter-operator-${filter.id}`}
              value={filter.operator}
              onValueChange={(operator) => {
                const nextOperator = operator as KpiFilterDraft['operator'];
                updateFilter(filter.id, {
                  operator: nextOperator,
                  value: kpiFilterNeedsValue(nextOperator) ? filter.value : '',
                });
              }}
            >
              {kpiFilterOperators.map((operator) => (
                <SelectOption key={operator} value={operator}>
                  {operators(`filterOperations.${operator}`)}
                </SelectOption>
              ))}
            </KpiCombobox>
          </div>

          <div className="grid gap-1">
            <label
              htmlFor={`filter-value-${filter.id}`}
              className="text-xs font-medium text-[var(--text-tertiary)]"
            >
              {t('value')}
            </label>
            {kpiFilterNeedsValue(filter.operator) ? (
              <Input
                id={`filter-value-${filter.id}`}
                className={`h-9 rounded-md ${KPI_LIGHT_FIELD_CLASS}`}
                value={filter.value}
                placeholder={kpiFilterPlaceholder(filter.operator)}
                onChange={(event) => updateFilter(filter.id, { value: event.target.value })}
              />
            ) : (
              <div className="flex h-9 items-center rounded-md border border-[var(--border-subtle)] px-3 text-sm text-[var(--text-tertiary)]">
                {t('noValueNeeded')}
              </div>
            )}
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${t('removeFilter')}: ${filter.column || t('filterColumn')}`}
              onClick={() => removeFilter(filter.id)}
            >
              <X size={15} aria-hidden="true" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
