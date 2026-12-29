import { useSearch } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { useGetDashboardIndicators } from '@/features/kpis/api/indicator-api';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

import { useGetBuilderDashboard } from '../api/dashboard-builder-api';
import { DashboardBuilder } from '../components/DashboardBuilder';
import { emptyBuilderValues, restoreIndicatorLayout } from '../lib/dashboard-builder-form';
import { restoreBuilderDashboardLayout } from '../lib/dashboard-layout';
import { readWorkbook } from '../lib/workbook-storage';

export function DashboardBuilderPage() {
  const { dashboardId } = useSearch({ from: '/$locale/reports/dashboard/new' });
  const t = useTranslations('dashboardBuilder');
  const dashboard = useGetBuilderDashboard(dashboardId);
  const indicators = useGetDashboardIndicators(dashboardId);
  if (dashboardId === undefined)
    return <DashboardBuilder key="new" initialValues={emptyBuilderValues()} />;
  if ((!dashboard.data && dashboard.isError) || (!indicators.data && indicators.isError)) {
    return (
      <div role="alert" className="p-6">
        <p>{dashboard.error?.message ?? t('indicatorLoadError')}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void dashboard.refetch();
            void indicators.refetch();
          }}
        >
          {t('retry')}
        </Button>
      </div>
    );
  }
  if (!dashboard.data || !indicators.data)
    return (
      <div className="p-6">
        <LoadingSkeleton isPending count={3} />
      </div>
    );
  const draft = readWorkbook()?.dashboardDrafts[String(dashboardId)];
  const indicatorIds = indicators.data.map(({ indicator }) => indicator.id);
  const initialValues = {
    ...emptyBuilderValues(),
    title: dashboard.data.title,
    selectedIds: dashboard.data.charts.map(({ id }) => id),
    selectedIndicatorIds: indicatorIds,
    gridLayout: restoreBuilderDashboardLayout(
      dashboard.data.layout ?? draft?.builderLayouts?.sheets,
      dashboard.data.charts,
      draft?.dashboardCards ?? {},
    ),
    indicatorLayout: restoreIndicatorLayout(
      indicatorIds,
      dashboard.data.indicators ?? [],
      draft?.builderLayouts?.kpis,
      draft?.dashboardCards ?? {},
    ),
  };
  return (
    <DashboardBuilder key={dashboardId} dashboardId={dashboardId} initialValues={initialValues} />
  );
}
