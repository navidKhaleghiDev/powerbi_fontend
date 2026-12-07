import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Columns3, Rows3, X } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { workbookAggregations, type AxisShelf } from '@/features/dashboards/lib/local-workbook';
import {
  fieldType,
  parseCatalogField,
  type CatalogField,
} from '@/features/dashboards/lib/workbook-drag';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { Button } from '@/shared/ui/atoms/button/button';

import type { KpiAggregation } from '@/features/kpis/api/kpi-api';

export const WorkbookAxisShelf = ({
  shelf,
  value,
  kind,
  aggregation,
  onAssign,
  onAggregationChange,
  onClear,
  onSwap,
}: {
  shelf: AxisShelf;
  value: string;
  kind: 'dimension' | 'measure';
  aggregation: KpiAggregation;
  onAssign: (field: CatalogField, shelf: AxisShelf) => void;
  onAggregationChange: (aggregation: KpiAggregation) => void;
  onClear: () => void;
  onSwap: () => void;
}) => {
  const t = useTranslations('localWorkbook');
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  const [active, setActive] = useState(false);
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
          <IconTooltip label={t('removeNamed', { name: value })}>
            <Button type="button" variant="ghost" size="icon-xs" onClick={onClear}>
              <X aria-hidden />
            </Button>
          </IconTooltip>
        </span>
      )}
    </div>
  );
};
