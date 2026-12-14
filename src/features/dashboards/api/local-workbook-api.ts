import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isSheetReadyToSave } from '@/features/charts/lib/chart-design';
import { toKpiChartCreate, toKpiChartUpdate } from '@/features/charts/lib/chart-mapping';
import {
  createSemanticChart,
  getSemanticModelTables,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  createKpiChart,
  deleteKpiChart,
  getKpiChart,
  listKpiDashboards,
  updateKpiChart,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_SHEETS,
  KEY_SEMANTIC_MODEL_TABLES,
} from '@/features/kpis/api/query-keys';

import type { Sheet } from '@/features/dashboards/lib/local-workbook';

export function useGetWorkbookDashboards() {
  return useQuery({
    queryKey: KEY_KPI_DASHBOARDS,
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
}

export function useGetWorkbookSemanticTables(id: number | null, enabled: boolean) {
  return useQuery({
    queryKey: [...KEY_SEMANTIC_MODEL_TABLES, id],
    queryFn: ({ signal }) => getSemanticModelTables(id ?? 0, signal),
    enabled: enabled && id !== null,
    retry: false,
  });
}

export function savedWorkbookChartQuery(id: number) {
  return {
    queryKey: [...KEY_KPI_CHART, id] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) => getKpiChart(id, signal),
    staleTime: 0,
  };
}

interface SaveWorkbookChartInput {
  sheet: Sheet;
  dimensionType?: string;
  dimensionTypes?: Record<string, string | undefined>;
  incompleteMessage: string;
}

export function useSaveWorkbookChart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sheet,
      dimensionType,
      dimensionTypes,
      incompleteMessage,
    }: SaveWorkbookChartInput) => {
      if (!isSheetReadyToSave(sheet)) throw new Error(incompleteMessage);
      if (sheet.savedChartId)
        return updateKpiChart(
          sheet.savedChartId,
          toKpiChartUpdate(sheet, dimensionType, dimensionTypes),
        );
      const chart = toKpiChartCreate(sheet, dimensionType, dimensionTypes);
      const semanticId = /^semantic:(\d+)$/.exec(sheet.table)?.[1];
      return semanticId ? createSemanticChart(Number(semanticId), chart) : createKpiChart(chart);
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_CHARTS });
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_SHEETS });
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_DASHBOARDS });
      void queryClient.invalidateQueries({ queryKey: [...KEY_KPI_CHART, created.id] });
    },
  });
}

interface DeleteWorkbookChartInput {
  sheetId: string;
  chartId: number;
}

export function useDeleteWorkbookChart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ chartId }: DeleteWorkbookChartInput) => deleteKpiChart(chartId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_CHARTS });
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_SHEETS });
      void queryClient.invalidateQueries({ queryKey: KEY_KPI_DASHBOARDS });
    },
  });
}
