import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

import { DashboardBuilderChart } from './DashboardBuilderChart';
import { DashboardLayoutGrid } from './DashboardLayoutGrid';
import emptyChartIcon from '../assets/builder-empty-chart.svg';
import { useDashboardBuilderItems } from '../lib/use-dashboard-builder-items';

import type { useGetBuilderCharts } from '../api/dashboard-builder-api';
import type { DashboardBuilderValues } from '../lib/dashboard-builder-form';

interface PropsType {
  charts: ReturnType<typeof useGetBuilderCharts>;
  disabled: boolean;
  onAdd: () => void;
  onFilter: (id: number) => void;
}

export function SheetsCanvas({ charts, disabled, onAdd, onFilter }: PropsType) {
  const { control } = useFormContext<DashboardBuilderValues>();
  const ids = useWatch({ control, name: 'selectedIds' });
  const layout = useWatch({ control, name: 'gridLayout' });
  const edits = useWatch({ control, name: 'widgetEdits' });
  const filters = useWatch({ control, name: 'filterSelections' });
  const t = useTranslations('dashboardBuilder');
  const { changeLayout, removeItem } = useDashboardBuilderItems();
  return (
    <section className="flex flex-col gap-2" aria-label={t('dashboardSheets')}>
      <h2 className="m-0 text-base font-semibold">{t('dashboardSheets')}</h2>
      <DashboardLayoutGrid
        type="chart"
        layout={layout}
        onChange={disabled ? undefined : (next) => changeLayout('chart', next)}
        emptyState={
          <div className="flex min-h-56 flex-col items-center justify-center gap-2 rounded border border-dashed border-border-subtle bg-surface-default p-4 text-center">
            <img src={emptyChartIcon} alt="" aria-hidden width={36} height={36} />
            <h3 className="m-0 text-base font-semibold">{t('emptySheetsTitle')}</h3>
            <p className="m-0 text-sm text-text-secondary">{t('emptySheetsDescription')}</p>
            <Button type="button" variant="outline" onClick={onAdd}>
              {t('addSheet')}
            </Button>
          </div>
        }
        titleFor={(id) =>
          edits[id]?.title ?? charts[ids.indexOf(id)]?.data?.chart.title ?? t('dashboardSheets')
        }
      >
        {(item) => {
          const detail = charts[ids.indexOf(item.id)];
          return (
            <DashboardBuilderChart
              chartId={item.id}
              chart={detail?.data?.chart}
              result={detail?.data?.query}
              error={detail?.error ?? null}
              edit={edits[item.id]}
              filterSelections={filters}
              onFilter={onFilter}
              onRemove={(id) => removeItem('chart', id)}
            />
          );
        }}
      </DashboardLayoutGrid>
    </section>
  );
}
