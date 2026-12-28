import { useMutation, useQuery } from '@tanstack/react-query';

import { invalidateQueries } from '@/app/query-client';

import {
  attachIndicator,
  detachIndicator,
  getIndicator,
  KEY_INDICATOR,
  KEY_INDICATORS,
  updateIndicator,
} from './indicator-api';
import { listKpiDashboards } from './kpi-api';

const KEY_INDICATOR_DASHBOARDS = ['indicator-dashboards'] as const;

function invalidateIndicatorDetails() {
  void invalidateQueries(KEY_INDICATOR);
  void invalidateQueries(KEY_INDICATORS);
}

export function useGetIndicatorDetails(id: number) {
  return useQuery({
    queryKey: [...KEY_INDICATOR, String(id)],
    queryFn: ({ signal }) => getIndicator(id, signal),
    enabled: Number.isInteger(id) && id > 0,
    meta: { errorPresentation: 'inline' },
  });
}

export function useGetIndicatorDashboards() {
  return useQuery({
    queryKey: KEY_INDICATOR_DASHBOARDS,
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
}

export function usePutIndicatorDetails(id: number) {
  return useMutation({
    mutationFn: updateIndicator.bind(null, id),
    onSuccess: invalidateIndicatorDetails,
  });
}

export function usePostIndicatorDashboard(indicatorId: number) {
  return useMutation({
    mutationFn: (dashboardId: number) => attachIndicator(dashboardId, indicatorId),
    onSuccess: invalidateIndicatorDetails,
  });
}

export function useDeleteIndicatorDashboard(indicatorId: number) {
  return useMutation({
    mutationFn: (dashboardId: number) => detachIndicator(dashboardId, indicatorId),
    onSuccess: invalidateIndicatorDetails,
  });
}
