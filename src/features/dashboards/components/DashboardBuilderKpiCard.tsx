import { useTranslations } from 'use-intl';

import { DashboardIndicatorCard } from '@/features/kpis/components/DashboardIndicatorCard';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

import { useDashboardBuilderItems } from '../lib/use-dashboard-builder-items';

import type { IndicatorDetailResponse } from '@/features/kpis/api/indicator-api';

interface PropsType {
  id: number;
  detail?: IndicatorDetailResponse;
  error?: Error | null;
}

export function DashboardBuilderKpiCard({ id, detail, error }: PropsType) {
  const t = useTranslations('dashboardBuilder');
  const { removeItem } = useDashboardBuilderItems();
  if (detail)
    return <DashboardIndicatorCard detail={detail} onRemove={() => removeItem('indicator', id)} />;
  return (
    <div className="h-full rounded-md border border-border-subtle bg-surface-default p-3">
      {error ? (
        <div role="alert">
          <p>{t('indicatorLoadError')}</p>
          <Button type="button" variant="outline" onClick={() => removeItem('indicator', id)}>
            {t('removeItem')}
          </Button>
        </div>
      ) : (
        <div className="[&>div]:grid-cols-1">
          <LoadingSkeleton isPending count={1} />
        </div>
      )}
    </div>
  );
}
