import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

import { DashboardBuilderKpiCard } from './DashboardBuilderKpiCard';
import { DashboardLayoutGrid } from './DashboardLayoutGrid';
import { useGetBuilderIndicators } from '../api/dashboard-builder-api';
import { useDashboardBuilderItems } from '../lib/use-dashboard-builder-items';

import type { DashboardBuilderValues } from '../lib/dashboard-builder-form';

interface PropsType {
  onAdd: () => void;
  disabled: boolean;
}

export function KpisCanvas({ onAdd, disabled }: PropsType) {
  const { control } = useFormContext<DashboardBuilderValues>();
  const ids = useWatch({ control, name: 'selectedIndicatorIds' });
  const layout = useWatch({ control, name: 'indicatorLayout' });
  const t = useTranslations('dashboardBuilder');
  const details = useGetBuilderIndicators(ids);
  const { changeLayout } = useDashboardBuilderItems();
  return (
    <section className="flex shrink-0 flex-col gap-2" aria-label={t('keyIndicators')}>
      <h2 className="m-0 text-base font-semibold">{t('keyIndicators')}</h2>
      <DashboardLayoutGrid
        type="indicator"
        layout={layout}
        onChange={disabled ? undefined : (next) => changeLayout('indicator', next)}
        emptyState={
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-dashed border-border-subtle bg-surface-default p-4">
            <p className="m-0 text-sm text-text-secondary">{t('emptyIndicatorSection')}</p>
            <Button type="button" variant="outline" onClick={onAdd}>
              {t('addIndicator')}
            </Button>
          </div>
        }
        titleFor={(id) => details[ids.indexOf(id)]?.data?.indicator.title ?? t('keyIndicators')}
      >
        {(item) => (
          <DashboardBuilderKpiCard
            id={item.id}
            detail={details[ids.indexOf(item.id)]?.data}
            error={details[ids.indexOf(item.id)]?.error}
          />
        )}
      </DashboardLayoutGrid>
    </section>
  );
}
