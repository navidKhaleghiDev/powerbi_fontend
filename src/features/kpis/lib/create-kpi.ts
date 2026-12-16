import { useMutation } from '@tanstack/react-query';

import { API_CREATE_KPI } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import type { CreateKpiRequest, CreateKpiResponse } from './types';

export function usePostCreateKpi() {
  return useMutation({
    mutationFn: (payload: CreateKpiRequest) =>
      http.post<CreateKpiResponse>(API_CREATE_KPI, payload),
  });
}
