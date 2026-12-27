import { useMutation, useQuery } from '@tanstack/react-query';

import { invalidateQueries } from '@/app/query-client';
import { listKpiDashboards, normalizeKpiDashboardCatalog } from '@/features/kpis/api/kpi-api';
import { API_KPIS_ID_DELETE_DASHBOARD } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export const KEY_DASHBOARDS = ['dashboards'] as const;

export function useGetDashboards() {
  return useQuery({
    queryKey: KEY_DASHBOARDS,
    queryFn: ({ signal }) => listKpiDashboards(signal),
    select: normalizeKpiDashboardCatalog,
  });
}

export function useDeleteDashboard() {
  return useMutation({
    mutationFn: (id: number) => http.delete<void>(API_KPIS_ID_DELETE_DASHBOARD(id)),
    onSuccess: () => void invalidateQueries(KEY_DASHBOARDS),
  });
}
