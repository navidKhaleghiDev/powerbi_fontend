import { useQuery } from '@tanstack/react-query';
import { Filter, Settings2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { getFilterValues } from '@/features/charts/api/filter-values';
import {
  isDateColumn,
  isNumericColumn,
  workbookFilterOperators,
  type WorkbookFilterScalar,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import {
  fieldType,
  parseCatalogField,
  receiveDrag,
  type CatalogField,
} from '@/features/dashboards/lib/workbook-drag';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const operatorSymbols: Record<WorkbookFilter['operator'], string> = {
  eq: '=',
  ne: '≠',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
  like: '∼',
  in: '∈',
  not_in: '∉',
  is_null: '∅',
  is_not_null: '≠∅',
};

interface FilterEditorProps {
  column: string;
  table: string;
  type: string;
  filter?: WorkbookFilter;
  onApply: (filter: WorkbookFilter) => void;
  onCancel: () => void;
}

function FilterEditor({ column, table, type, filter, onApply, onCancel }: FilterEditorProps) {
  const t = useTranslations('localWorkbook');
  const [operator, setOperator] = useState<WorkbookFilter['operator']>(filter?.operator ?? 'eq');
  const [selected, setSelected] = useState<string[]>(
    filter?.value === undefined
      ? []
      : (Array.isArray(filter.value) ? filter.value : [filter.value]).map(String),
  );
  const [search, setSearch] = useState('');
  const availableValues = useQuery({
    queryKey: ['filter-values-all', table, column],
    queryFn: async ({ signal }) => {
      const results: (string | number | boolean | null)[] = [];
      let count: number;
      do {
        const page = await getFilterValues(table, column, results.length, signal);
        count = page.count;
        results.push(...page.results);
        if (!page.next || !page.results.length) break;
      } while (results.length < 1000);
      return { results, count };
    },
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const numeric = isNumericColumn(type);
  const date = isDateColumn(type);
  const boolean = /^Bool(?:ean)?\b/i.test(
    type.trim().replace(/^(?:(?:Nullable|LowCardinality)\s*\(\s*)+/i, ''),
  );
  const operators: WorkbookFilter['operator'][] =
    numeric || date
      ? ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in', 'is_null', 'is_not_null']
      : boolean
        ? ['eq', 'ne', 'in', 'not_in', 'is_null', 'is_not_null']
        : ['eq', 'ne', 'in', 'not_in', 'is_null', 'is_not_null'];
  const needsValue = operator !== 'is_null' && operator !== 'is_not_null';
  const multiple = operator === 'in' || operator === 'not_in';
  const options = (availableValues.data?.results ?? []).filter(
    (item): item is string | number | boolean => item !== null,
  );
  const matches = options.filter((item) =>
    String(item).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const toScalar = (item: string): WorkbookFilterScalar =>
    numeric ? Number(item) : boolean ? item.toLowerCase() === 'true' : item;
  const customValue = search.trim();
  const customAlreadyAvailable = options.some((item) => String(item) === customValue);

  return (
    <form
      className="nb-workbook-filter-editor"
      onSubmit={(event) => {
        event.preventDefault();
        if (needsValue && !selected.length) return;
        onApply({
          column,
          operator,
          ...(needsValue
            ? { value: multiple ? selected.map(toScalar) : toScalar(selected[0]) }
            : {}),
        });
      }}
    >
      <bdi className="nb-workbook-filter-name" title={column}>
        {column}
      </bdi>
      <label>
        {t('filterOperator')}
        <SelectField
          aria-label={t('filterOperator')}
          value={operator}
          onValueChange={(choice) => {
            const next = workbookFilterOperators.find((item) => item === choice);
            if (next) {
              setOperator(next);
              if (next !== 'in' && next !== 'not_in') setSelected((items) => items.slice(0, 1));
            }
          }}
        >
          {operators.map((item) => (
            <SelectOption key={item} value={item}>
              <span dir="ltr">{operatorSymbols[item]}</span> {t(`filterOperations.${item}`)}
            </SelectOption>
          ))}
        </SelectField>
      </label>
      {needsValue && (
        <section className="nb-filter-values" aria-label={t('filterValue')}>
          <div className="nb-filter-values-heading">
            <strong>{t('filterValue')}</strong>
          </div>
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('filterSearchValues')}
            aria-label={t('filterSearchValues')}
          />
          {customValue && !customAlreadyAvailable && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                setSelected((items) =>
                  multiple
                    ? items.includes(customValue)
                      ? items
                      : [...items, customValue]
                    : [customValue],
                )
              }
            >
              {t('filterUseCustomValue', { value: customValue })}
            </Button>
          )}
          {selected.length > 0 && (
            <div className="nb-filter-selected">
              {selected.map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setSelected((items) => items.filter((entry) => entry !== item))}
                  aria-label={`${t('removeNamed', { name: item })}`}
                >
                  {item} <X size={12} aria-hidden />
                </button>
              ))}
            </div>
          )}
          {availableValues.isPending && <p role="status">{t('filterValuesLoading')}</p>}
          {availableValues.isError && (
            <p role="alert">
              {t('filterValuesError')}{' '}
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => void availableValues.refetch()}
              >
                {t('catalogRetry')}
              </Button>
            </p>
          )}
          {availableValues.data && (
            <>
              <div
                className="nb-filter-values-list"
                role="group"
                aria-label={t('filterAvailableValues')}
              >
                {matches.map((item) => {
                  const text = String(item);
                  return (
                    <button
                      type="button"
                      key={text}
                      aria-pressed={selected.includes(text)}
                      onClick={() =>
                        setSelected((items) =>
                          multiple
                            ? items.includes(text)
                              ? items.filter((entry) => entry !== text)
                              : [...items, text]
                            : [text],
                        )
                      }
                    >
                      {text}
                    </button>
                  );
                })}
                {!matches.length && <p>{t('filterNoMatchingValues')}</p>}
              </div>
              {availableValues.data.count > availableValues.data.results.length && (
                <p>{t('filterValuesLimited', { count: availableValues.data.results.length })}</p>
              )}
            </>
          )}
        </section>
      )}
      <div className="nb-workbook-filter-actions">
        <Button type="button" variant="outline" onClick={onCancel} className="nb-filter-cancel">
          {t('filterCancel')}
        </Button>
        <Button type="submit" disabled={needsValue && !selected.length} className="nb-filter-apply">
          {t('filterApply')}
        </Button>
      </div>
    </form>
  );
}

interface WorkbookFilterShelfProps {
  filters: WorkbookFilter[];
  editor?: { field: CatalogField; type: string; condition?: WorkbookFilter; error?: string };
  onPick: (field: CatalogField) => void;
  onApply: (filter: WorkbookFilter) => void;
  onApplyRange: (filters: WorkbookFilter[]) => void;
  onCancel: () => void;
  onRemove: (condition: WorkbookFilter) => void;
  onConfigure: (condition: WorkbookFilter) => void;
}

export function WorkbookFilterShelf({
  filters,
  editor,
  onPick,
  onApply,
  onCancel,
  onRemove,
  onConfigure,
}: WorkbookFilterShelfProps) {
  const t = useTranslations('localWorkbook');
  const [dragOver, setDragOver] = useState(false);
  const drop = receiveDrag(fieldType, (value) => {
    const field = parseCatalogField(value);
    if (field) onPick(field);
  });

  return (
    <div
      role="group"
      aria-label={t('filtersShelf')}
      className="nb-workbook-appearance nb-workbook-filters"
      data-drag-over={dragOver || undefined}
      onDragOver={(event) => {
        const transfer = event.dataTransfer;
        if (!transfer.types.includes(fieldType)) return;
        event.preventDefault();
        transfer.dropEffect = 'copy';
        setDragOver(true);
      }}
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setDragOver(false);
      }}
      onDrop={(event) => {
        setDragOver(false);
        drop.onDrop(event);
      }}
    >
      <span className="nb-workbook-axis-label">
        <Filter size={14} aria-hidden />
        {t('filtersShelf')}
      </span>
      {!filters.length && !editor && (
        <p className="nb-workbook-filter-hint">
          {t('filterDropHint')}
          <span className="sr-only"> {t('filterKeyboardHint')}</span>
        </p>
      )}
      {editor && !editor.error && !editor.condition && (
        <Button
          type="button"
          size="auto"
          variant="ghost"
          className="nb-workbook-axis-pill nb-workbook-filter-pill"
          title={editor.field.column}
          onClick={onCancel}
        >
          <bdi>{editor.field.column}</bdi>
          <X aria-hidden />
        </Button>
      )}
      {filters.length > 1 && <p className="nb-workbook-filter-hint">{t('filterMatchAll')}</p>}
      {filters.map((filter) => {
        const displayValue = (value: WorkbookFilterScalar) =>
          typeof value === 'boolean' ? t(value ? 'filterTrue' : 'filterFalse') : value;
        const value = Array.isArray(filter.value)
          ? filter.value.map(displayValue).join(', ')
          : filter.value === undefined
            ? undefined
            : displayValue(filter.value);
        const condition = [filter.column, t(`filterOperations.${filter.operator}`), value]
          .filter((part) => part !== undefined)
          .join(' ');
        return (
          <span
            className="nb-workbook-axis-pill nb-workbook-filter-pill"
            key={JSON.stringify(filter)}
          >
            <Button
              type="button"
              size="auto"
              variant="ghost"
              title={condition}
              aria-label={t('filterEdit', { condition })}
              onClick={() => onConfigure(filter)}
            >
              <bdi>{filter.column}</bdi>
            </Button>
            <IconTooltip label={t('filterEdit', { condition })}>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                onClick={() => onConfigure(filter)}
              >
                <Settings2 aria-hidden />
              </Button>
            </IconTooltip>
            <IconTooltip label={t('removeNamed', { name: filter.column })}>
              <Button type="button" size="icon-xs" variant="ghost" onClick={() => onRemove(filter)}>
                <X aria-hidden />
              </Button>
            </IconTooltip>
          </span>
        );
      })}
      {editor && (
        <Dialog open onClose={onCancel} className="nb-workbook-filter-dialog">
          <header>
            <DialogTitle>{t('filterDialogTitle')}</DialogTitle>
          </header>
          {editor.error ? (
            <>
              <p role="status">{editor.error}</p>
            </>
          ) : (
            <FilterEditor
              key={JSON.stringify([
                editor.field,
                editor.condition ? filters.indexOf(editor.condition) : -1,
              ])}
              column={editor.field.column}
              table={editor.field.table}
              type={editor.type}
              filter={editor.condition}
              onApply={onApply}
              onCancel={onCancel}
            />
          )}
        </Dialog>
      )}
    </div>
  );
}
