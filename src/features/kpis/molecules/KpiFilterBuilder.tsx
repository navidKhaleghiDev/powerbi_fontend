import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import {
  kpiFilterNeedsValue,
  kpiFilterOperators,
  type KpiMockColumn,
} from '@/features/kpis/lib/kpi-create-data';
import { createEmptyFilter, type KpiFilterDraft } from '@/features/kpis/lib/kpi-create-types';
import { KPI_LIGHT_FIELD_CLASS } from '@/features/kpis/lib/kpi-field-style';
import { Button } from '@/shared/ui/atoms/button/button';
import { IconButton } from '@/shared/ui/atoms/button/icon-button';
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
    <section className="grid gap-2" aria-labelledby="kpi-fixed-filters-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h3 id="kpi-fixed-filters-title" className="text-xs font-semibold text-text-primary">
            {t('fixedFilters')}
          </h3>
          <p className="text-xs text-text-tertiary">{t('fixedFilterHint')}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-text-link hover:bg-surface-info-subtle hover:text-text-link"
          onClick={addFilter}
        >
          <Plus size={16} aria-hidden="true" />
          {t('addFilter')}
        </Button>
      </div>

      {filters.length === 0 && (
        <p className="rounded-md border border-border-subtle bg-surface-muted px-4 py-5 text-center text-xs text-text-tertiary">
          {t('noFilters')}
        </p>
      )}

      {filters.map((filter) => (
        <div
          key={filter.id}
          className="grid items-end gap-2 rounded-md border border-border-subtle bg-surface-muted p-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
        >
          <div className="grid gap-1">
            <label
              htmlFor={`filter-column-${filter.id}`}
              className="text-xs font-medium text-text-secondary"
            >
              {t('filterField')}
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
              className="text-xs font-medium text-text-secondary"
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
              className="text-xs font-medium text-text-secondary"
            >
              {t('value')}
            </label>
            {kpiFilterNeedsValue(filter.operator) ? (
              <Input
                id={`filter-value-${filter.id}`}
                className={`h-9 rounded-md ${KPI_LIGHT_FIELD_CLASS}`}
                value={filter.value}
                placeholder={t(
                  filter.operator === 'in' || filter.operator === 'not_in'
                    ? 'filterValuesPlaceholder'
                    : 'filterValuePlaceholder',
                )}
                onChange={(event) => updateFilter(filter.id, { value: event.target.value })}
              />
            ) : (
              <div className="flex h-9 items-center rounded-md border border-[var(--border-subtle)] px-3 text-sm text-[var(--text-tertiary)]">
                {t('noValueNeeded')}
              </div>
            )}
          </div>

          <div className="flex items-end">
            <IconButton
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-text-secondary hover:text-text-danger"
              aria-label={`${t('removeFilter')}: ${filter.column || t('filterColumn')}`}
              onClick={() => removeFilter(filter.id)}
            >
              <Trash2 size={16} aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      ))}
    </section>
  );
}
