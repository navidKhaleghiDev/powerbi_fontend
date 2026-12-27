import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'use-intl';

import { KEY_INDICATORS } from '@/features/kpis/api/indicator-api';
import { KEY_KPI_CHART, KEY_KPI_DASHBOARD } from '@/features/kpis/api/query-keys';
import { toast } from '@/shared/lib/toast';

import { dashboardCsv } from './dashboard-export';

import type { getKpiChart, KpiDashboard } from '@/features/kpis/api/kpi-api';
import type { IndicatorDetailResponse } from '@/features/kpis/api/types';

export function useDashboardExport() {
  const client = useQueryClient();
  const t = useTranslations('localWorkbook');

  return (dashboardId: number) => {
    const dashboard = client.getQueryData<KpiDashboard>([...KEY_KPI_DASHBOARD, dashboardId]);
    const indicatorKey = [...KEY_INDICATORS, 'dashboard', dashboardId];
    const indicators = client.getQueryData<IndicatorDetailResponse[]>(indicatorKey);
    const charts = (dashboard?.charts ?? []).map(
      ({ id }) =>
        client
          .getQueriesData<Awaited<ReturnType<typeof getKpiChart>>>({
            queryKey: [...KEY_KPI_CHART, id],
            type: 'active',
            predicate: (query) => query.state.status === 'success',
          })
          .find(([, data]) => data)?.[1],
    );
    if (
      !dashboard ||
      !indicators ||
      client.getQueryState(indicatorKey)?.status !== 'success' ||
      client.isFetching({ queryKey: [...KEY_KPI_DASHBOARD, dashboardId] }) ||
      client.isFetching({ queryKey: indicatorKey }) ||
      dashboard.charts.some(({ id }) =>
        client.isFetching({ queryKey: [...KEY_KPI_CHART, id], type: 'active' }),
      ) ||
      charts.some((data) => !data?.query.success) ||
      indicators.some(({ query }) => !query.success)
    ) {
      toast.error(t('previewExportUnavailable'));
      return;
    }
    const sections = [
      ...charts.flatMap((data) => (data ? [{ title: data.chart.title, query: data.query }] : [])),
      ...indicators.map(({ indicator, query }) => ({ title: indicator.title, query })),
    ];
    if (!sections.some(({ query }) => query.y.length)) {
      toast.error(t('previewExportEmpty'));
      return;
    }
    const csv = dashboardCsv(sections, [
      t('previewExportSection'),
      t('previewExportCategory'),
      t('previewExportValue'),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `dashboard-${dashboardId}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}
