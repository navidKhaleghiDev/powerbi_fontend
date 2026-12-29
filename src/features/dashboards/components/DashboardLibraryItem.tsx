import { ChartNoAxesCombined, LineChart, Plus } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';

import { DashboardDraggable } from './DashboardDraggable';

import type { BuilderItemType } from '../lib/dashboard-builder-form';

interface PropsType {
  type: BuilderItemType;
  id: number;
  title: string;
  description: string | null;
  added: boolean;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  onAdd: () => void;
}

export function DashboardLibraryItem({
  type,
  id,
  title,
  description,
  added,
  checked,
  onCheck,
  onAdd,
}: PropsType) {
  const t = useTranslations('dashboardBuilder');
  const Icon = type === 'chart' ? LineChart : ChartNoAxesCombined;
  return (
    <li>
      <DashboardDraggable type={type} id={id} title={title} source="library" disabled={added}>
        <div
          className={`flex min-h-15 items-center gap-2 rounded-md border p-2.5 text-start ${added ? 'border-border-info bg-surface-info-subtle' : 'border-border-default bg-surface-default hover:bg-surface-neutral-hover'}`}
        >
          <Checkbox
            checked={checked}
            disabled={added}
            onCheckedChange={(value) => onCheck(value === true)}
            aria-label={t('selectItem', { name: title })}
          />
          <Icon size={17} className="shrink-0 text-icon-tertiary" aria-hidden />
          <span className="grid min-w-0 flex-1 gap-1">
            <strong className="truncate text-[13px] font-semibold" title={title}>
              {title}
            </strong>
            <small className="truncate text-[11px] text-text-tertiary">
              {description || t('chartDescription')}
            </small>
          </span>
          {added ? (
            <span className="sr-only">{t('widgetSelected', { name: title })}</span>
          ) : (
            <button
              type="button"
              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded text-text-link hover:bg-surface-info-subtle focus-visible:outline-2"
              aria-label={t('addWidget', { name: title })}
              onClick={onAdd}
            >
              <Plus size={18} aria-hidden />
            </button>
          )}
        </div>
      </DashboardDraggable>
    </li>
  );
}
