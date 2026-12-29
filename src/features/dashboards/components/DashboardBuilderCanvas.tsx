import { Funnel } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

import { DashboardBuilderDrawer, type DashboardBuilderDrawerState } from './DashboardBuilderDrawer';
import { KpisCanvas } from './KpisCanvas';
import { SheetsCanvas } from './SheetsCanvas';

import type { useGetBuilderCharts } from '../api/dashboard-builder-api';
import type { DashboardBuilderValues } from '../lib/dashboard-builder-form';

interface PropsType {
  charts: ReturnType<typeof useGetBuilderCharts>;
  isEditing: boolean;
  disabled: boolean;
  onOpenLibrary: (tab: 'sheets' | 'indicators') => void;
}

export function DashboardBuilderCanvas({ charts, isEditing, disabled, onOpenLibrary }: PropsType) {
  const [drawer, setDrawer] = useState<DashboardBuilderDrawerState | null>(null);
  const {
    register,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<DashboardBuilderValues>();
  const selectedIds = useWatch({ control, name: 'selectedIds' });
  const filters = useWatch({ control, name: 'filterSelections' });
  const t = useTranslations('dashboardBuilder');
  const drawerCharts = useMemo(
    () => charts.flatMap((query) => (query.data ? [query.data.chart] : [])),
    [charts],
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-col [@media(max-width:720px)]:row-start-1">
      <section className="flex min-h-0 flex-1 flex-col gap-4 rounded border border-border-subtle bg-surface-default p-5 [@media(max-width:520px)]:p-3">
        <div className="flex items-end gap-4 max-sm:flex-col max-sm:items-stretch">
          <div className="grid w-full max-w-91.5 min-w-0 flex-1 gap-1 text-sm text-text-secondary">
            <label htmlFor="dashboard-builder-title">{t('name')}</label>
            <Input
              id="dashboard-builder-title"
              className="h-10 rounded-lg border-border-default! bg-surface-default! text-text-primary! scheme-light"
              {...register('title')}
              maxLength={100}
              readOnly={isEditing}
              error={
                errors.title
                  ? t(errors.title.message === 'titleTooLong' ? 'titleTooLong' : 'titleRequired')
                  : undefined
              }
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="ms-auto"
            disabled={selectedIds.length === 0}
            onClick={() => setDrawer({ view: 'filters', widgetId: selectedIds[0] ?? null })}
          >
            <Funnel size={16} aria-hidden />
            {t('filters')}
          </Button>
        </div>
        {drawerCharts.some((chart) => (chart.chart_filters ?? []).length > 0) && (
          <section
            aria-label={t('filters')}
            className="grid max-h-48 shrink-0 gap-2 overflow-auto rounded-md border border-border-subtle bg-surface-subtle p-3"
          >
            <h2 className="m-0 text-sm font-medium">{t('filters')}</h2>
            <DashboardFilterControls
              charts={drawerCharts}
              selections={filters}
              onChange={(next) => setValue('filterSelections', next, { shouldDirty: true })}
            />
          </section>
        )}
        <section
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto rounded border border-border-subtle bg-surface-muted p-4 [@media(max-width:720px)]:min-h-120"
          aria-label={t('canvas')}
        >
          <KpisCanvas disabled={disabled} onAdd={() => onOpenLibrary('indicators')} />
          <SheetsCanvas
            charts={charts}
            disabled={disabled}
            onAdd={() => onOpenLibrary('sheets')}
            onFilter={(id) => setDrawer({ view: 'filters', widgetId: id, filterScope: 'chart' })}
          />
        </section>
      </section>
      {drawer && (
        <DashboardBuilderDrawer
          title={getValues('title')}
          initialState={drawer}
          selectedIds={selectedIds}
          drawerCharts={drawerCharts}
          filterSelections={filters}
          widgetEdits={getValues('widgetEdits')}
          onApply={(nextFilters, edits) => {
            setValue('filterSelections', nextFilters, { shouldDirty: true });
            setValue('widgetEdits', edits, { shouldDirty: true });
            setDrawer(null);
          }}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
