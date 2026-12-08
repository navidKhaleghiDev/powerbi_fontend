import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import { Calculator, Check, ChevronDown, Columns3, Rows3, X } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  getSemanticModelTables,
  semanticCatalogTable,
} from '@/features/dashboards/api/saved-semantic-models';
import {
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
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { Button } from '@/shared/ui/atoms/button/button';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export const WorkbookAxisShelf = ({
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
}: {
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
}) => {
  const t = useTranslations('localWorkbook');
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  const [active, setActive] = useState(false);
  const [calculationOpen, setCalculationOpen] = useState(false);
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
    enabled: calculationOpen && Boolean(sheet.table),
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
            <IconTooltip label={t('measureCalculation')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t('measureCalculation')}
                onClick={() => setCalculationOpen(true)}
              >
                <Calculator aria-hidden />
              </Button>
            </IconTooltip>
          )}
          <IconTooltip label={t('removeNamed', { name: value })}>
            <Button type="button" variant="ghost" size="icon-xs" onClick={onClear}>
              <X aria-hidden />
            </Button>
          </IconTooltip>
        </span>
      )}
      <Dialog
        open={calculationOpen}
        onClose={() => setCalculationOpen(false)}
        className="w-[min(28rem,calc(100vw-32px))]"
      >
        <header>
          <DialogTitle>{t('measureCalculation')}</DialogTitle>
        </header>
        <div className="grid gap-4">
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700" dir="auto">
            {value}
          </p>
          <label className="grid gap-2 text-sm font-medium">
            {t('measureCalculation')}
            <SelectField
              value={sheet.measureOperator || 'none'}
              onValueChange={(choice) =>
                onEdit({
                  measureOperator: choice === '+' || choice === '*' ? choice : '',
                  ...(choice === 'none' ? { otherField: '' } : {}),
                })
              }
            >
              <SelectOption value="none">{t('measureOnly')}</SelectOption>
              <SelectOption value="*">{t('measureMultiply')}</SelectOption>
              <SelectOption value="+">{t('measureAdd')}</SelectOption>
            </SelectField>
          </label>
          {sheet.measureOperator && (
            <label className="grid gap-2 text-sm font-medium">
              {t('measureOtherField')}
              <SelectField
                value={sheet.otherField || 'none'}
                onValueChange={(choice) => onEdit({ otherField: choice === 'none' ? '' : choice })}
              >
                <SelectOption value="none">{t('measureChooseField')}</SelectOption>
                {fields.data
                  ?.filter((column) => isNumericColumn(column.type))
                  .map((column) => (
                    <SelectOption key={column.name} value={column.name}>
                      {column.name}
                    </SelectOption>
                  ))}
              </SelectField>
              {fields.isError && <small role="alert">{t('catalogUnavailable')}</small>}
            </label>
          )}
        </div>
      </Dialog>
    </div>
  );
};
