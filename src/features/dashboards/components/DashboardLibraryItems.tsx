import { useMemo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { searchLocalItems } from '@/shared/lib/local-search';
import { Button } from '@/shared/ui/atoms/button/button';

import { DashboardLibraryItem } from './DashboardLibraryItem';
import { useDashboardBuilderItems } from '../lib/use-dashboard-builder-items';

import type { BuilderItemType, DashboardBuilderValues } from '../lib/dashboard-builder-form';

interface PropsType {
  type: BuilderItemType;
  search: string;
  items: { id: number; title: string; description?: string | null }[];
  pending: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function DashboardLibraryItems({ type, search, items, pending, error, onRetry }: PropsType) {
  const [checked, setChecked] = useState<number[]>([]);
  const { control } = useFormContext<DashboardBuilderValues>();
  const ids = useWatch({
    control,
    name: type === 'chart' ? 'selectedIds' : 'selectedIndicatorIds',
  });
  const t = useTranslations('dashboardBuilder');
  const { addItems } = useDashboardBuilderItems();
  const matches = useMemo(
    () => searchLocalItems(items, search, (item) => item.title),
    [items, search],
  );
  const selected = new Set(ids);
  const availableChecked = checked.filter(
    (id) => !selected.has(id) && items.some((item) => item.id === id),
  );

  if (pending)
    return (
      <div className="[&>div]:grid-cols-1">
        <LoadingSkeleton isPending count={3} />
      </div>
    );
  if (error)
    return (
      <div role="alert" className="text-sm text-text-danger">
        <p>{type === 'indicator' ? t('indicatorLoadError') : error.message}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          {t('retry')}
        </Button>
      </div>
    );

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        disabled={availableChecked.length === 0}
        onClick={() => {
          addItems(type, availableChecked);
          setChecked([]);
        }}
      >
        {t('addSelected', { count: availableChecked.length })}
      </Button>
      {matches.length === 0 && (
        <p className="text-sm text-text-tertiary">
          {search.trim()
            ? t('noSearchResults')
            : t(type === 'chart' ? 'emptyLibrary' : 'emptyIndicators')}
        </p>
      )}
      <ul className="m-0 grid list-none content-start gap-2 p-0">
        {matches.map((item) => (
          <DashboardLibraryItem
            key={item.id}
            type={type}
            {...item}
            description={item.description ?? null}
            added={selected.has(item.id)}
            checked={availableChecked.includes(item.id)}
            onCheck={(value) =>
              setChecked((current) =>
                value
                  ? [...new Set([...current, item.id])]
                  : current.filter((id) => id !== item.id),
              )
            }
            onAdd={() => {
              addItems(type, [item.id]);
              setChecked((current) => current.filter((id) => id !== item.id));
            }}
          />
        ))}
      </ul>
    </div>
  );
}
