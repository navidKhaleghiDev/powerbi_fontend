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
  dimensionGranularities,
  granularityLabels,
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
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';

import { getColumnDisplayName } from '../lib/column-display-name';

const axisShelfClassName =
  'flex min-w-0 min-h-8 flex-wrap items-center self-start gap-[0.35rem] rounded-[0.3rem] border border-(--nb-border) bg-[#f7f9fc] data-[shelf=columns]:[grid-area:columns] data-[shelf=rows]:[grid-area:rows] data-drag-over:border-(--nb-accent) data-drag-over:bg-[#e9efff] [.nb-workbook-sheet_&]:min-h-9 [.nb-workbook-sheet_&]:rounded-lg [.nb-workbook-sheet_&]:border-[#d5e0efd9] [.nb-workbook-sheet_&]:bg-white/88 [.nb-workbook-sheet_&]:px-3 [.nb-workbook-sheet_&]:py-1.25 [.nb-workbook-sheet_&]:backdrop-blur-[14px] [.nb-workbook-sheet_&]:shadow-[0_8px_28px_rgba(40,67,110,0.05)] [.nb-workbook-sheet_&]:data-drag-over:border-[#d5e0efd9] [.nb-workbook-sheet_&]:data-drag-over:bg-white/88';

const axisLabelClassName =
  'inline-flex flex-[0_0_5.75rem] items-center self-stretch gap-[0.35rem] border-e border-(--nb-border) px-[0.45rem] text-[0.8rem] text-(--nb-muted)';

const axisPillClassName =
  'inline-flex min-w-0 max-w-96 items-center gap-[0.15rem] me-[0.35rem] ps-[0.55rem] pe-[0.2rem] rounded-2xl bg-[#e5ecff] text-[#253e88] data-[kind=measure]:bg-[#d6efe7] data-[kind=measure]:text-[#145745] [.nb-workbook-sheet_&]:rounded-[10px] [&[draggable=true]]:cursor-grab [&_bdi]:truncate';

const axisFieldTriggerClassName =
  'inline-flex min-w-0 min-h-[1.55rem] cursor-pointer justify-start gap-[0.3rem] rounded-2xl px-[0.35rem] py-[0.1rem] text-[length:inherit] font-medium text-inherit bg-transparent! hover:bg-transparent! [&_bdi]:min-w-0 [&_bdi]:truncate hover:[&_bdi]:underline focus-visible:[&_bdi]:underline [&_bdi]:underline-offset-3';

const axisRemoveClassName =
  'min-h-[1.4rem] flex-none ms-[0.05rem] rounded-full p-[0.1rem] bg-[color-mix(in_srgb,currentColor_8%,transparent)] hover:bg-[color-mix(in_srgb,currentColor_16%,transparent)]';

const aggregationMenuClassName =
  'z-150 min-w-52 max-h-[min(22rem,calc(100dvh-1rem))] overflow-y-auto rounded-lg border border-[#d6deea] bg-white p-1 text-[#17243a] shadow-[0_8px_24px_rgb(15_23_42/16%)] [--aggregation-menu-highlight:#e9efff]';

const aggregationHeadingClassName = 'px-2 py-[0.35rem] text-[0.72rem] font-semibold text-[#64748b]';

const aggregationOptionClassName =
  'flex min-h-8 cursor-pointer items-center gap-[0.45rem] rounded-[0.35rem] px-2 py-[0.3rem] text-[0.8rem] outline-none data-highlighted:bg-(--aggregation-menu-highlight) data-highlighted:text-[#233e89] [&>:first-child]:grid [&>:first-child]:w-[0.9rem] [&>:first-child]:place-items-center [&>:first-child]:text-[color:var(--nb-accent,var(--chart-1))] aria-checked:[&>:first-child]:text-[#2647b1] [&_small]:ms-auto [&_small]:text-[0.67rem] [&_small]:text-[#64748b] [&_small]:opacity-[0.72]';

const measureFormulaClassName =
  'inline-flex items-center gap-[0.2rem] px-[0.2rem] border-s border-[color-mix(in_srgb,currentColor_20%,transparent)] [&>svg]:flex-none [&>svg]:opacity-[0.68]';

const formulaTriggerClassName =
  'inline-flex min-w-[1.8rem] min-h-[1.55rem] items-center justify-center gap-[0.1rem] rounded-full px-[0.2rem]! py-[0.1rem]! text-inherit!';

const otherFieldTriggerClassName =
  'inline-flex max-w-44 min-h-[1.55rem] items-center gap-[0.2rem] rounded-full px-[0.3rem] py-[0.1rem] text-[0.72rem] text-inherit [&_bdi]:truncate';

const fieldSearchClassName =
  'sticky -top-1 z-1 flex items-center gap-[0.4rem] border-b border-[#e2e8f0] bg-white p-[0.35rem]';

const fieldSearchInputClassName =
  'min-w-0 min-h-8 [body.workspace-canvas_&]:border-[#cbd5e1] [body.workspace-canvas_&]:bg-white! [body.workspace-canvas_&]:text-[#1e293b]! [body.workspace-canvas_&]:scheme-light [body.workspace-canvas_&]:placeholder:text-[#64748b] [body.workspace-canvas_&]:placeholder:opacity-100';

interface WorkbookAxisShelfProps {
  shelf: AxisShelf;
  value: string;
  kind: 'dimension' | 'measure';
  aggregation: KpiAggregation;
  dimensionType?: string;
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
  dimensionType,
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
    enabled: Boolean(sheet.table),
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const Icon = shelf === 'columns' ? Columns3 : Rows3;
  const primaryDate =
    kind === 'dimension' &&
    isDateColumn(dimensionType ?? fields.data?.find((field) => field.name === value)?.type ?? '');

  const columns = fields.data ?? [];

  const displayName = getColumnDisplayName(value, columns);

  const otherFieldDisplayName = getColumnDisplayName(sheet.otherField, columns);

  return (
    <div
      className={axisShelfClassName}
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
      <span className={axisLabelClassName}>
        <Icon size={14} aria-hidden />
        {t(shelf)}
      </span>
      {value && (
        <span
          className={axisPillClassName}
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
                className={axisFieldTriggerClassName}
                aria-label={
                  primaryDate
                    ? `${displayName}: ${t('dateGrouping')}`
                    : t('fieldAggregation', {
                        field: displayName,
                      })
                }
              >
                <bdi title={value}>{displayName}</bdi>
                <ChevronDown size={12} aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                data-slot="dropdown-menu-content"
                className={aggregationMenuClassName}
                align="start"
                sideOffset={4}
                collisionPadding={8}
              >
                <DropdownMenu.Label className={aggregationHeadingClassName}>
                  {t(primaryDate ? 'dateGrouping' : 'aggregate')}
                </DropdownMenu.Label>
                {primaryDate
                  ? dimensionGranularities.map((granularity) => (
                      <DropdownMenu.Item
                        key={granularity}
                        className={aggregationOptionClassName}
                        onSelect={() => onEdit({ dimensionGranularity: granularity })}
                      >
                        {sheet.dimensionGranularity === granularity ? (
                          <Check size={14} aria-hidden />
                        ) : (
                          <span />
                        )}
                        <span>{t(granularityLabels[granularity])}</span>
                      </DropdownMenu.Item>
                    ))
                  : workbookAggregations
                      .filter((option) => kind === 'measure' || option === 'count')
                      .map((option) => (
                        <DropdownMenu.Item
                          key={option}
                          className={aggregationOptionClassName}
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
            <span className={measureFormulaClassName} aria-label={t('measureCalculation')}>
              <DropdownMenu.Root modal={false} dir={dir}>
                <DropdownMenu.Trigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className={formulaTriggerClassName}
                    aria-label={t('measureCalculation')}
                  >
                    <span>{sheet.measureOperator || 'Σ'}</span>
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className={aggregationMenuClassName}
                    align="start"
                    sideOffset={4}
                  >
                    <DropdownMenu.Label className={aggregationHeadingClassName}>
                      {t('measureCalculation')}
                    </DropdownMenu.Label>
                    {(['none', '+', '-', '*', '/'] as const).map((operator) => (
                      <DropdownMenu.Item
                        key={operator}
                        className={aggregationOptionClassName}
                        onSelect={() =>
                          onEdit({
                            measureOperator: operator === 'none' ? '' : operator,
                            ...(operator === 'none' ? { otherField: '' } : {}),
                          })
                        }
                      >
                        <span aria-hidden>
                          {operator === 'none'
                            ? 'Σ'
                            : operator === '*'
                              ? '×'
                              : operator === '/'
                                ? '÷'
                                : operator}
                        </span>
                        <span>
                          {operator === 'none'
                            ? t('measureOnly')
                            : operator === '+'
                              ? t('measureAdd')
                              : operator === '-'
                                ? t('measureSubtract')
                                : operator === '*'
                                  ? t('measureMultiply')
                                  : t('measureDivide')}
                        </span>
                        {(sheet.measureOperator || 'none') === operator && (
                          <Check className="ms-auto" size={14} aria-hidden />
                        )}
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
                      className={otherFieldTriggerClassName}
                      aria-label={t('measureOtherField')}
                    >
                      <bdi>{otherFieldDisplayName || t('measureChooseField')}</bdi>
                      <ChevronDown size={12} aria-hidden />
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      className={`${aggregationMenuClassName} max-h-[min(20rem,calc(100dvh-1rem))]!`}
                      align="start"
                      sideOffset={4}
                      collisionPadding={8}
                    >
                      <DropdownMenu.Label className={aggregationHeadingClassName}>
                        {t('measureOtherField')}
                      </DropdownMenu.Label>
                      <label className={fieldSearchClassName}>
                        <Search size={14} aria-hidden />
                        <SearchInput
                          className={fieldSearchInputClassName}
                          value={fieldSearch}
                          onChange={(event) => setFieldSearch(event.currentTarget.value)}
                          onKeyDown={(event) => event.stopPropagation()}
                          placeholder={t('measureSearchField')}
                          aria-label={t('measureSearchField')}
                        />
                      </label>
                      <DropdownMenu.Item
                        className={aggregationOptionClassName}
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
                            className={aggregationOptionClassName}
                            onSelect={() => onEdit({ otherField: column.name })}
                          >
                            {sheet.otherField === column.name ? (
                              <Check size={14} aria-hidden />
                            ) : (
                              <span />
                            )}
                            <bdi>{column.display_name?.trim() || column.name}</bdi>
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
            className={axisRemoveClassName}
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
          <span className={axisPillClassName} data-kind="dimension" key={item.column}>
            <bdi title={getColumnDisplayName(item.column, columns)}>
              {getColumnDisplayName(item.column, columns)}
            </bdi>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className={axisRemoveClassName}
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
