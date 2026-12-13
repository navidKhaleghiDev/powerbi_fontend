import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Columns3, Rows3, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  getSemanticModelTables,
  semanticCatalogTable,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  isDateColumn,
  isNumericColumn,
  workbookAggregations,
  type AxisShelf,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import {
  fieldType,
  parseCatalogField,
  type CatalogField,
} from '@/features/dashboards/lib/workbook-drag';
import { getMartColumns, type KpiAggregation } from '@/features/kpis/api/kpi-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

interface WorkbookAxisShelfProps {
  shelf: AxisShelf;
  value: string;
  kind: 'dimension' | 'measure';
  aggregation: KpiAggregation;
  sheet: Sheet;
  onEdit: (patch: Partial<Sheet>) => void;
  onAssign: (field: CatalogField, shelf: AxisShelf) => void;
  onAggregationChange: (aggregation: KpiAggregation) => void;
  onClear: () => void;
  onSwap: () => void;
}

export function WorkbookAxisShelf({
  shelf,
  value,
  kind,
  aggregation,
  sheet,
  onEdit,
  onAssign,
  onAggregationChange,
  onClear,
  onSwap,
}: WorkbookAxisShelfProps) {
  const t = useTranslations('localWorkbook');
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  const [active, setActive] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');
  const semanticId = /^semantic:(\d+)$/.exec(sheet.table)?.[1];
  const fields = useQuery({
    queryKey: ['arithmetic-fields', sheet.table],
    queryFn: async ({ signal }) =>
      semanticId
        ? semanticCatalogTable(
            Number(semanticId),
            await getSemanticModelTables(Number(semanticId), signal),
          ).columns
        : (await getMartColumns(sheet.table, signal)).columns,
    enabled: Boolean(sheet.table) && (kind === 'dimension' || aggregation === 'sum'),
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const Icon = shelf === 'columns' ? Columns3 : Rows3;

  return (
    <div
      className="nb-workbook-axis-shelf"
      data-shelf={shelf}
      data-drag-over={active || undefined}
      role="group"
      aria-label={t(shelf)}
      onDragOver={(event) => {
        const transfer = event.dataTransfer;
        if (
          !transfer.types.includes(fieldType) &&
          !transfer.types.includes('application/x-workbook-axis')
        )
          return;
        event.preventDefault();
        transfer.dropEffect = transfer.types.includes('application/x-workbook-axis')
          ? 'move'
          : 'copy';
        setActive(true);
      }}
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setActive(false);
      }}
      onDrop={(event) => {
        setActive(false);
        if (event.dataTransfer.types.includes('application/x-workbook-axis')) {
          event.preventDefault();
          if (event.dataTransfer.getData('application/x-workbook-axis') !== shelf) onSwap();
          return;
        }
        if (!event.dataTransfer.types.includes(fieldType)) return;
        event.preventDefault();
        const field = parseCatalogField(event.dataTransfer.getData(fieldType));
        if (field) onAssign(field, shelf);
      }}
    >
      <span className="nb-workbook-axis-label">
        <Icon size={14} aria-hidden />
        {t(shelf)}
      </span>
      {value && (
        <span
          className="nb-workbook-axis-pill"
          data-kind={kind}
          draggable
          onDragStart={(event) => {
            const transfer = event.dataTransfer;
            transfer.setData('application/x-workbook-axis', shelf);
            transfer.effectAllowed = 'move';
          }}
        >
          <DropdownMenu.Root modal={false} dir={dir}>
            <DropdownMenu.Trigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="auto"
                className="nb-workbook-axis-field-trigger"
                aria-label={t('fieldAggregation', { field: value })}
              >
                <bdi title={value}>{value}</bdi>
                <ChevronDown size={12} aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                data-slot="dropdown-menu-content"
                className="nb-workbook-aggregation-menu"
                align="start"
                sideOffset={4}
                collisionPadding={8}
              >
                <DropdownMenu.Label className="nb-workbook-aggregation-heading">
                  {t('aggregate')}
                </DropdownMenu.Label>
                {workbookAggregations
                  .filter((option) => kind === 'measure' || option === 'count')
                  .map((option) => (
                    <DropdownMenu.Item
                      key={option}
                      className="nb-workbook-aggregation-option"
                      onSelect={() => onAggregationChange(option)}
                    >
                      {option === aggregation ? <Check size={14} aria-hidden /> : <span />}
                      <span>{t(`aggregations.${option}`)}</span>
                      {kind === 'dimension' && option === 'count' && (
                        <small>{t('countRowsByDimension')}</small>
                      )}
                    </DropdownMenu.Item>
                  ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          {kind === 'measure' && aggregation === 'sum' && (
            <span className="nb-workbook-measure-formula" aria-label={t('measureCalculation')}>
              <DropdownMenu.Root modal={false} dir={dir}>
                <DropdownMenu.Trigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="nb-workbook-formula-trigger"
                    aria-label={t('measureCalculation')}
                  >
                    <span>Σ</span>
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className="nb-workbook-aggregation-menu"
                    align="start"
                    sideOffset={4}
                  >
                    <DropdownMenu.Label className="nb-workbook-aggregation-heading">
                      {t('measureCalculation')}
                    </DropdownMenu.Label>
                    {(['none', '+', '*'] as const).map((operator) => (
                      <DropdownMenu.Item
                        key={operator}
                        className="nb-workbook-aggregation-option"
                        onSelect={() =>
                          onEdit({
                            measureOperator: operator === '+' || operator === '*' ? operator : '',
                            ...(operator === 'none' ? { otherField: '' } : {}),
                          })
                        }
                      >
                        {sheet.measureOperator === operator ? (
                          <Check size={14} aria-hidden />
                        ) : (
                          <span />
                        )}
                        <span>
                          {operator === 'none'
                            ? t('measureOnly')
                            : operator === '+'
                              ? t('measureAdd')
                              : t('measureMultiply')}
                        </span>
                      </DropdownMenu.Item>
                    ))}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
              {sheet.measureOperator && (
                <DropdownMenu.Root
                  modal={false}
                  dir={dir}
                  onOpenChange={(open) => !open && setFieldSearch('')}
                >
                  <DropdownMenu.Trigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="auto"
                      className="nb-workbook-other-field-trigger"
                      aria-label={t('measureOtherField')}
                    >
                      <bdi>{sheet.otherField || t('measureChooseField')}</bdi>
                      <ChevronDown size={12} aria-hidden />
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      className="nb-workbook-aggregation-menu nb-workbook-field-menu"
                      align="start"
                      sideOffset={4}
                      collisionPadding={8}
                    >
                      <DropdownMenu.Label className="nb-workbook-aggregation-heading">
                        {t('measureOtherField')}
                      </DropdownMenu.Label>
                      <label className="nb-workbook-field-search">
                        <Search size={14} aria-hidden />
                        <Input
                          value={fieldSearch}
                          onChange={(event) => setFieldSearch(event.currentTarget.value)}
                          onKeyDown={(event) => event.stopPropagation()}
                          placeholder={t('measureSearchField')}
                          aria-label={t('measureSearchField')}
                        />
                      </label>
                      <DropdownMenu.Item
                        className="nb-workbook-aggregation-option"
                        onSelect={() => onEdit({ otherField: '' })}
                      >
                        {sheet.otherField ? <span /> : <Check size={14} aria-hidden />}
                        <span>{t('measureChooseField')}</span>
                      </DropdownMenu.Item>
                      {(fields.data ?? [])
                        .filter(
                          (column) =>
                            isNumericColumn(column.type) &&
                            column.name
                              .toLocaleLowerCase()
                              .includes(fieldSearch.trim().toLocaleLowerCase()),
                        )
                        .map((column) => (
                          <DropdownMenu.Item
                            key={column.name}
                            className="nb-workbook-aggregation-option"
                            onSelect={() => onEdit({ otherField: column.name })}
                          >
                            {sheet.otherField === column.name ? (
                              <Check size={14} aria-hidden />
                            ) : (
                              <span />
                            )}
                            <bdi>{column.name}</bdi>
                          </DropdownMenu.Item>
                        ))}
                      {fields.isError && <small role="alert">{t('catalogUnavailable')}</small>}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              )}
              {fields.isError && <small role="alert">{t('catalogUnavailable')}</small>}
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="nb-workbook-axis-remove"
            title={t('removeNamed', { name: value })}
            aria-label={t('removeNamed', { name: value })}
            onClick={() => {
              if (kind === 'dimension' && sheet.additionalDimensions.length) {
                const [next, ...rest] = sheet.additionalDimensions;
                onEdit({
                  dimension: next.column,
                  dimensionGranularity: next.granularity,
                  additionalDimensions: rest,
                });
              } else onClear();
            }}
          >
            <X aria-hidden />
          </Button>
        </span>
      )}
      {kind === 'dimension' &&
        sheet.chart !== 'text' &&
        sheet.additionalDimensions.map((item) => (
          <span className="nb-workbook-axis-pill" data-kind="dimension" key={item.column}>
            <bdi title={item.column}>{item.column}</bdi>
            {fields.data?.some(
              (field) => field.name === item.column && isDateColumn(field.type),
            ) && (
              <DropdownMenu.Root modal={false} dir={dir}>
                <DropdownMenu.Trigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="auto"
                    className="nb-workbook-axis-field-trigger"
                    aria-label={`${item.column}: ${t(item.granularity === 'day' ? 'groupByDay' : 'groupByExactTime')}`}
                  >
                    {t(item.granularity === 'day' ? 'groupByDay' : 'groupByExactTime')}
                    <ChevronDown size={12} aria-hidden />
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className="nb-workbook-aggregation-menu"
                    align="start"
                    sideOffset={4}
                  >
                    {(['exact', 'day'] as const).map((granularity) => (
                      <DropdownMenu.Item
                        key={granularity}
                        className="nb-workbook-aggregation-option"
                        onSelect={() =>
                          onEdit({
                            additionalDimensions: sheet.additionalDimensions.map((dimension) =>
                              dimension.column === item.column
                                ? { ...dimension, granularity }
                                : dimension,
                            ),
                          })
                        }
                      >
                        {item.granularity === granularity ? (
                          <Check size={14} aria-hidden />
                        ) : (
                          <span />
                        )}
                        {t(granularity === 'day' ? 'groupByDay' : 'groupByExactTime')}
                      </DropdownMenu.Item>
                    ))}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="nb-workbook-axis-remove"
              title={t('removeNamed', { name: item.column })}
              aria-label={t('removeNamed', { name: item.column })}
              onClick={() =>
                onEdit({
                  additionalDimensions: sheet.additionalDimensions.filter(
                    (dimension) => dimension.column !== item.column,
                  ),
                })
              }
            >
              <X aria-hidden />
            </Button>
          </span>
        ))}
    </div>
  );
}
