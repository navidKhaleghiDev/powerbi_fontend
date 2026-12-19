import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';
import { useTranslations } from 'use-intl';

import type { KpiOrderDirection } from '@/features/kpis/api/kpi-api';

interface Props {
  chartType: string;
  value: KpiOrderDirection;
  onChange: (value: KpiOrderDirection) => void;
}

export function ChartSortControl({ chartType, value, onChange }: Props) {
  const t = useTranslations('localWorkbook');
  if (!['bar', 'horizontalBar', 'line', 'spline', 'area'].includes(chartType)) return null;
  return (
    <button
      type="button"
      className="grid size-8 place-items-center rounded-md border border-(--border-default) bg-(--surface-default) text-(--text-secondary) hover:bg-(--surface-neutral-hover) focus-visible:outline-2 focus-visible:outline-offset-2"
      aria-label={`${t('sortByValue')}: ${t(value === 'asc' ? 'sortAscending' : 'sortDescending')}`}
      title={`${t('sortByValue')}: ${t(value === 'asc' ? 'sortAscending' : 'sortDescending')}`}
      onClick={() => onChange(value === 'asc' ? 'desc' : 'asc')}
    >
      {value === 'asc' ? (
        <ArrowUpNarrowWide size={16} aria-hidden />
      ) : (
        <ArrowDownWideNarrow size={16} aria-hidden />
      )}
    </button>
  );
}
