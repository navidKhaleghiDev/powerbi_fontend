import { useQuery } from '@tanstack/react-query';
import { Filter, Settings2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { getFilterValues } from '@/features/charts/api/filter-values';
import { useGetSheetColumns } from '@/features/charts/api/sheet-columns';
import { getColumnDisplayName } from '@/features/charts/lib/column-display-name';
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
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const filterEditorClassName = `grid min-w-0 gap-4.5 [&_p]:m-0 [&_p]:text-xs [&_p]:text-(--nb-muted) [&_input]:w-full [&_input]:min-w-0`;
const filterNameClassName = `truncate rounded-lg border border-[#e3eaf5] bg-[#f3f6fb] px-3.5 py-3 text-[0.8rem] font-semibold text-[#34445d]`;
const filterValuesClassName = `grid gap-2.5 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-4`;
const filterValuesHeadingClassName = `flex items-center justify-between gap-3 text-xs text-[#52627a]`;
const filterSelectedClassName = `flex flex-wrap gap-1.5 [&>button]:inline-flex [&>button]:items-center [&>button]:gap-1.5 [&>button]:rounded-full [&>button]:border [&>button]:border-[#bfd0f2] [&>button]:bg-[#eaf1ff] [&>button]:px-2.5 [&>button]:py-1 [&>button]:text-xs [&>button]:text-[#2647b1]`;
const filterValuesListClassName = `grid max-h-55 gap-1 overflow-y-auto [&>button]:w-full [&>button]:rounded-md [&>button]:border [&>button]:border-transparent [&>button]:bg-white [&>button]:px-2.5 [&>button]:py-2 [&>button]:text-start [&>button]:text-[#25334b] [&>button]:[overflow-wrap:anywhere] [&>button:hover]:border-[#9db6ed] [&>button:hover]:bg-[#eaf1ff] [&>button:hover]:text-[#2647b1] [&>button[aria-pressed=true]]:border-[#9db6ed] [&>button[aria-pressed=true]]:bg-[#eaf1ff] [&>button[aria-pressed=true]]:text-[#2647b1] [&>button:focus-visible]:outline-2 [&>button:focus-visible]:outline-offset-[-2px] [&>button:focus-visible]:outline-[#2647b1]`;
const filterActionsClassName = `flex flex-wrap justify-end gap-2 border-t border-[#e5e7eb] pt-3`;
const filterCancelClassName = `min-h-10 px-4.5 py-0 border! border-[#e2b9bd]! bg-white! text-[#b42332]!`;
const filterApplyClassName = `min-h-10 px-4.5 py-0 border! border-[#2647b1]! bg-[#2647b1]! text-white! disabled:opacity-50`;
const filterShelfClassName = `relative m-0 grid min-h-0 min-w-0 max-h-[min(38rem,calc(100dvh-13rem))] gap-[0.4rem] overflow-auto overscroll-contain [scrollbar-width:thin] rounded-[0.3rem] border border-(--nb-border) bg-[#f6f8fb] p-[0.4rem] data-drag-over:border-(--nb-accent) data-drag-over:bg-[#eaf1ff] [.nb-workbook-sheet_&]:[grid-area:filters] [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:min-h-9 [.nb-workbook-sheet_&]:max-h-none [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:self-start [.nb-workbook-sheet_&]:gap-[0.35rem] [.nb-workbook-sheet_&]:overflow-visible [.nb-workbook-sheet_&]:rounded-lg [.nb-workbook-sheet_&]:border-[#d5e0ef] [.nb-workbook-sheet_&]:bg-white [.nb-workbook-sheet_&]:px-3 [.nb-workbook-sheet_&]:py-1.25 [.nb-workbook-sheet_&]:data-drag-over:border-(--nb-accent) [.nb-workbook-sheet_&]:data-drag-over:bg-[#e9efff]`;
const axisLabelClassName = `inline-flex flex-[0_0_5.75rem] items-center self-stretch gap-[0.35rem] border-e border-(--nb-border) px-[0.45rem] text-[0.8rem] text-(--nb-muted)`;
const filterHintClassName = `m-0 text-xs text-(--nb-muted) [.nb-workbook-sheet_&]:sr-only`;
const filterPillClassName = `inline-flex w-fit min-w-0 max-w-full items-center justify-self-start gap-[0.15rem] overflow-hidden rounded-2xl bg-[#dbe9f5] ps-1 pe-[0.2rem] text-[#244a65] [.nb-workbook-sheet_&]:rounded-[10px] [&_bdi]:block [&_bdi]:min-w-0 [&_bdi]:truncate [&_.app-icon-tooltip]:flex-none [&_button]:min-h-[1.4rem] [&_button]:rounded-full [&_button]:p-[0.1rem] [&>button:first-child]:flex-[0_1_auto] [&>button:first-child]:w-auto [&>button:first-child]:min-w-[min(7rem,45vw)] [&>button:first-child]:max-w-full [&>button:first-child]:justify-start [&>button:first-child]:overflow-hidden [&>button:first-child]:px-1 [&>button:hover]:bg-[#254a651a] [&>button:hover]:text-inherit`;
const filterDialogClassName = `[body.workspace-canvas_&]:w-[min(36rem,calc(100vw-32px))] [body.workspace-canvas_&]:max-h-[min(90dvh,52rem)] [body.workspace-canvas_&]:p-6 [body.workspace-canvas_&]:bg-white [body.workspace-canvas_&]:text-[#172033]`;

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
  displayName?: string;
  table: string;
  type: string;
  filter?: WorkbookFilter;
  onApply: (filter: WorkbookFilter) => void;
  onCancel: () => void;
}

function FilterEditor({
  column,
  displayName,
  table,
  type,
  filter,
  onApply,
  onCancel,
}: FilterEditorProps) {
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
      className={filterEditorClassName}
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
      <bdi className={filterNameClassName} title={column}>
        {displayName || column}
      </bdi>
      <label className="grid gap-1.5 text-[13px] font-semibold text-[#374151]">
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
        <section className={filterValuesClassName} aria-label={t('filterValue')}>
          <div className={filterValuesHeadingClassName}>
            <strong>{t('filterValue')}</strong>
          </div>
          <SearchInput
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
            <div className={filterSelectedClassName}>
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
                className={filterValuesListClassName}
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
      <div className={filterActionsClassName}>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className={filterCancelClassName}
        >
          {t('filterCancel')}
        </Button>
        <Button
          type="submit"
          disabled={needsValue && !selected.length}
          className={filterApplyClassName}
        >
          {t('filterApply')}
        </Button>
      </div>
    </form>
  );
}

interface WorkbookFilterShelfProps {
  table: string;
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
  table,
  filters,
  editor,
  onPick,
  onApply,
  onCancel,
  onRemove,
  onConfigure,
}: WorkbookFilterShelfProps) {
  const t = useTranslations('localWorkbook');
  const { data: columns } = useGetSheetColumns(table);
  const [dragOver, setDragOver] = useState(false);
  const drop = receiveDrag(fieldType, (value) => {
    const field = parseCatalogField(value);
    if (field) onPick(field);
  });

  return (
    <div
      role="group"
      aria-label={t('filtersShelf')}
      className={filterShelfClassName}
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
      <span className={axisLabelClassName}>
        <Filter size={14} aria-hidden />
        {t('filtersShelf')}
      </span>
      {!filters.length && !editor && (
        <p className={filterHintClassName}>
          {t('filterDropHint')}
          <span className="sr-only"> {t('filterKeyboardHint')}</span>
        </p>
      )}
      {editor && !editor.error && !editor.condition && (
        <Button
          type="button"
          size="auto"
          variant="ghost"
          className={filterPillClassName}
          title={getColumnDisplayName(editor.field.column, columns)}
          onClick={onCancel}
        >
          <bdi>{getColumnDisplayName(editor.field.column, columns)}</bdi>
          <X aria-hidden />
        </Button>
      )}
      {filters.length > 1 && <p className={filterHintClassName}>{t('filterMatchAll')}</p>}
      {filters.map((filter) => {
        const columnLabel = getColumnDisplayName(filter.column, columns);
        const displayValue = (value: WorkbookFilterScalar) =>
          typeof value === 'boolean' ? t(value ? 'filterTrue' : 'filterFalse') : value;
        const value = Array.isArray(filter.value)
          ? filter.value.map(displayValue).join(', ')
          : filter.value === undefined
            ? undefined
            : displayValue(filter.value);
        const condition = [columnLabel, t(`filterOperations.${filter.operator}`), value]
          .filter((part) => part !== undefined)
          .join(' ');
        return (
          <span className={filterPillClassName} key={JSON.stringify(filter)}>
            <Button
              type="button"
              size="auto"
              variant="ghost"
              title={condition}
              aria-label={t('filterEdit', { condition })}
              onClick={() => onConfigure(filter)}
            >
              <bdi>{columnLabel}</bdi>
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
            <IconTooltip label={t('removeNamed', { name: columnLabel })}>
              <Button type="button" size="icon-xs" variant="ghost" onClick={() => onRemove(filter)}>
                <X aria-hidden />
              </Button>
            </IconTooltip>
          </span>
        );
      })}
      {editor && (
        <Dialog open onClose={onCancel} className={filterDialogClassName}>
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
              displayName={getColumnDisplayName(editor.field.column, columns)}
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
