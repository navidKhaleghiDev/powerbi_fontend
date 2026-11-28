import { Settings2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  isDateColumn,
  isNumericColumn,
  workbookFilterListLimit,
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
import { Textarea } from '@/shared/ui/atoms/textarea/textarea';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const filterEditorOperators = {
  ordered: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in', 'is_null', 'is_not_null'],
  text: ['eq', 'ne', 'like', 'in', 'not_in', 'is_null', 'is_not_null'],
  boolean: ['eq', 'ne', 'in', 'not_in', 'is_null', 'is_not_null'],
} satisfies Record<string, WorkbookFilter['operator'][]>;

const FilterEditor = ({
  column,
  type,
  filter,
  onApply,
  onApplyRange,
}: {
  column: string;
  type: string;
  filter?: WorkbookFilter;
  onApply: (filter: WorkbookFilter) => void;
  onApplyRange: (filters: WorkbookFilter[]) => void;
}) => {
  const t = useTranslations('localWorkbook');
  const [operator, setOperator] = useState(filter?.operator ?? 'eq');
  const [value, setValue] = useState(
    filter?.value === undefined || Array.isArray(filter.value) ? '' : String(filter.value),
  );
  const [list, setList] = useState(Array.isArray(filter?.value) ? filter.value.join('\n') : '');
  const numeric = isNumericColumn(type);
  const date = isDateColumn(type);
  const dateRange = date && operator === 'in';
  const baseType = type.trim().replace(/^(?:(?:Nullable|LowCardinality)\s*\(\s*)+/i, '');
  const dateTime = /^DateTime/i.test(baseType);
  const boolean = /^Bool(?:ean)?\b/i.test(baseType);
  const operators: WorkbookFilter['operator'][] =
    numeric || date
      ? filterEditorOperators.ordered
      : boolean
        ? filterEditorOperators.boolean
        : filterEditorOperators.text;
  const needsValue = operator !== 'is_null' && operator !== 'is_not_null';
  const isList = operator === 'in' || operator === 'not_in';
  const inputValue = dateTime ? value.replace(' ', 'T') : value;
  const listValues = isList
    ? list
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
  const values = isList ? listValues : [value];
  const validValues = values.every((item) => {
    if (boolean) return /^(true|false)$/i.test(item);
    if (numeric) return item.trim() !== '' && Number.isFinite(Number(item));
    if (date) {
      return dateTime
        ? /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(item)
        : /^\d{4}-\d{2}-\d{2}$/.test(item);
    }
    return operator !== 'like' || item !== '';
  });
  const invalidList =
    isList &&
    listValues.length > 0 &&
    (listValues.length > workbookFilterListLimit || !validValues);
  const canApply = dateRange
    ? /^\d{4}-\d{2}-\d{2}$/.test(value) && /^\d{4}-\d{2}-\d{2}$/.test(list) && value <= list
    : !needsValue || (values.length > 0 && validValues && !invalidList);
  const toScalar = (item: string): WorkbookFilterScalar => {
    if (numeric) return Number(item);
    if (boolean) return item.toLowerCase() === 'true';
    return dateTime ? item.replace('T', ' ') : item;
  };

  return (
    <form
      className="nb-workbook-filter-editor"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canApply) return;
        const condition: WorkbookFilter = { column, operator };
        if (dateRange) {
          onApplyRange([
            { column, operator: 'gte', value },
            { column, operator: dateTime ? 'lt' : 'lte', value: list },
          ]);
          return;
        } else if (needsValue)
          condition.value = isList ? listValues.map(toScalar) : toScalar(value);
        onApply(condition);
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
            if (next) setOperator(next);
          }}
        >
          {operators.map((item) => (
            <SelectOption key={item} value={item}>
              {t(`filterOperations.${item}`)}
            </SelectOption>
          ))}
        </SelectField>
      </label>
      {dateRange && (
        <label>
          {t('filterDateRange')}
          <div className="nb-workbook-date-range-fields">
            <Input
              type="date"
              aria-label={t('filterStartDate')}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
            <Input
              type="date"
              aria-label={t('filterEndDate')}
              value={list}
              onChange={(event) => setList(event.target.value)}
            />
          </div>
        </label>
      )}
      {isList && !dateRange && (
        <label>
          {t('filterValues')}
          <Textarea
            value={list}
            rows={3}
            aria-invalid={invalidList || undefined}
            onChange={(event) => setList(event.target.value)}
            required
          />
          <small>{t('filterListHint', { limit: workbookFilterListLimit })}</small>
          {date && <small>{t(dateTime ? 'filterDateTimeHint' : 'filterDateHint')}</small>}
          {boolean && <small>{t('filterBooleanListHint')}</small>}
          {invalidList && <small role="status">{t('filterListInvalid')}</small>}
        </label>
      )}
      {needsValue && !isList && !dateRange && (
        <label>
          {t('filterValue')}
          {boolean ? (
            <SelectField aria-label={t('filterValue')} value={value} onValueChange={setValue}>
              <SelectOption value="">{t('filterChooseValue')}</SelectOption>
              <SelectOption value="true">{t('filterTrue')}</SelectOption>
              <SelectOption value="false">{t('filterFalse')}</SelectOption>
            </SelectField>
          ) : (
            <Input
              type={numeric ? 'number' : dateTime ? 'datetime-local' : date ? 'date' : 'text'}
              step={numeric || dateTime ? 'any' : undefined}
              value={inputValue}
              onChange={(event) => setValue(event.target.value)}
              required={numeric || date || operator === 'like'}
            />
          )}
          {operator === 'like' && <small>{t('filterPatternHint')}</small>}
        </label>
      )}
      <div className="nb-workbook-filter-actions">
        <Button type="submit" size="xs" disabled={!canApply}>
          {t('filterApply')}
        </Button>
      </div>
    </form>
  );
};

export const WorkbookFilterShelf = ({
  filters,
  editor,
  onPick,
  onApply,
  onApplyRange,
  onCancel,
  onRemove,
  onConfigure,
}: {
  filters: WorkbookFilter[];
  editor?: { field: CatalogField; type: string; condition?: WorkbookFilter; error?: string };
  onPick: (field: CatalogField) => void;
  onApply: (filter: WorkbookFilter) => void;
  onApplyRange: (filters: WorkbookFilter[]) => void;
  onCancel: () => void;
  onRemove: (condition: WorkbookFilter) => void;
  onConfigure: (condition: WorkbookFilter) => void;
}) => {
  const t = useTranslations('localWorkbook');
  const [dragOver, setDragOver] = useState(false);
  const drop = receiveDrag(fieldType, (value) => {
    const field = parseCatalogField(value);
    if (field) onPick(field);
  });

  return (
    <fieldset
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
      <legend>{t('filtersShelf')}</legend>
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
            <DialogTitle>{t('filterEdit', { condition: editor.field.column })}</DialogTitle>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={onCancel}
              aria-label={t('close')}
            >
              <X aria-hidden />
            </Button>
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
              type={editor.type}
              filter={editor.condition}
              onApply={onApply}
              onApplyRange={onApplyRange}
            />
          )}
        </Dialog>
      )}
    </fieldset>
  );
};
