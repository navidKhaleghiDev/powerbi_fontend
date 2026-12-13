import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import {
  deleteKpiChart,
  deleteKpiDashboard,
  listKpiCharts,
  listKpiDashboards,
} from '@/features/kpis/api/kpi-api';
import { KEY_KPI_CHART, KEY_KPI_CHARTS, KEY_KPI_DASHBOARDS } from '@/features/kpis/api/query-keys';

export function useGetKpiCharts(): UseQueryResult<
  Awaited<ReturnType<typeof listKpiCharts>>,
  Error
> {
  return useQuery({
    queryKey: KEY_KPI_CHARTS,
    queryFn: ({ signal }) => listKpiCharts(signal),
    meta: { errorPresentation: 'inline' },
  });
}

export function useGetKpiDashboards(): UseQueryResult<
  Awaited<ReturnType<typeof listKpiDashboards>>,
  Error
> {
  return useQuery({
    queryKey: KEY_KPI_DASHBOARDS,
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
}

export function useDeleteKpiChart(): UseMutationResult<void, Error, number, unknown> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteKpiChart,
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_CHARTS });
      void queryClient.invalidateQueries({ queryKey: [...KEY_KPI_CHART, id] });
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_DASHBOARDS });
    },
  });
}

export function useDeleteKpiDashboard(): UseMutationResult<void, Error, number, unknown> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY_KPI_DASHBOARDS }),
  });
}
