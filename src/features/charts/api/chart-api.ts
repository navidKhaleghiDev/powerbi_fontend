import { useMutation, useQuery } from '@tanstack/react-query';

import { invalidateQueries } from '@/app/query-client';
import { KEY_DASHBOARDS } from '@/features/dashboards/api/dashboard-api';
import { listKpiCharts, normalizeKpiChartCatalog } from '@/features/kpis/api/kpi-api';
import { API_KPIS_CHARTS_ID_DELETE } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export const KEY_DASHBOARD_CHARTS = ['dashboard-charts'] as const;
export const KEY_DASHBOARD_CHART = ['dashboard-chart'] as const;

export function useGetCharts() {
  return useQuery({
    queryKey: KEY_DASHBOARD_CHARTS,
    queryFn: ({ signal }) => listKpiCharts(signal),
    select: normalizeKpiChartCatalog,
  });
}

export function useDeleteDashboardChart() {
  return useMutation({
    mutationFn: (id: number) => http.delete<void>(API_KPIS_CHARTS_ID_DELETE(id)),
    onSuccess: (_, id) => {
      void invalidateQueries(KEY_DASHBOARD_CHARTS);
      void invalidateQueries([...KEY_DASHBOARD_CHART, id]);
      void invalidateQueries(KEY_DASHBOARDS);
    },
  });
}
