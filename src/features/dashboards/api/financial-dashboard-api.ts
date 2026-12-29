import { useMutation, useQueries, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { invalidateQueries } from '@/app/query-client';
import {
  attachKpiChart,
  createKpiChartFilter,
  createKpiDashboard,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_DASHBOARD,
  KEY_KPI_SHEETS,
  KEY_SEMANTIC_MODEL_TABLES,
} from '@/features/kpis/api/query-keys';

import { KEY_DASHBOARDS } from './dashboard-api';
import {
  createSemanticChart,
  getSemanticModelTables,
  querySemanticModel,
} from './saved-semantic-models';

import type { FinancialDraft } from '../lib/financial-form';

export const KEY_FINANCIAL_PREVIEW = ['financial-dashboard-preview'] as const;

export function useGetFinancialColumns(sourceId: string) {
  const id = Number(sourceId);
  return useQuery({
    queryKey: [...KEY_SEMANTIC_MODEL_TABLES, id],
    queryFn: ({ signal }) => getSemanticModelTables(id, signal),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
}

export function useGetFinancialPreview(draft: FinancialDraft) {
  return useQueries({
    queries: draft.widgets.map(({ chart }) => ({
      queryKey: [...KEY_FINANCIAL_PREVIEW, draft.sourceId, chart],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        querySemanticModel(draft.sourceId, chart, signal),
      staleTime: 60_000,
      retry: false,
      meta: { errorPresentation: 'inline' },
    })),
  });
}

export interface FinancialSaveCheckpoint {
  fingerprint: string;
  dashboardId?: number;
  charts: Record<string, number>;
  attached: Set<string>;
  filters: Set<string>;
}

export function financialSaveCheckpoint(): FinancialSaveCheckpoint {
  return { fingerprint: '', charts: {}, attached: new Set(), filters: new Set() };
}

interface FinancialSaveServices {
  createDashboard: typeof createKpiDashboard;
  createChart: typeof createSemanticChart;
  attachChart: typeof attachKpiChart;
  createFilter: typeof createKpiChartFilter;
}

const financialSaveServices: FinancialSaveServices = {
  createDashboard: createKpiDashboard,
  createChart: createSemanticChart,
  attachChart: attachKpiChart,
  createFilter: createKpiChartFilter,
};

// Reuse confirmed resources on retry. Do not retry POSTs automatically: an unacknowledged
// network response still requires backend idempotency support to resolve safely.
export async function saveFinancialDashboard(
  draft: FinancialDraft,
  checkpoint: FinancialSaveCheckpoint,
  onProgress: (dashboardId: number, attached: number) => void,
  services: FinancialSaveServices = financialSaveServices,
) {
  const session = checkpoint;
  if (!draft.widgets.length) throw new Error('No financial widgets selected');
  const fingerprint = JSON.stringify(draft);
  if (session.fingerprint && session.fingerprint !== fingerprint)
    throw new Error('Financial configuration changed during creation');
  session.fingerprint = fingerprint;
  session.dashboardId ??= (
    await services.createDashboard({ title: draft.title, description: draft.description })
  ).id;
  const dashboardId = session.dashboardId;
  onProgress(dashboardId, session.attached.size);
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const widget of draft.widgets) {
    const number = widget.chart.info?.chart_type === 'number';
    const w = number ? 1 : 2;
    const h = number ? 3 : 6;
    if (x + w > 4) {
      x = 0;
      y += rowHeight;
      rowHeight = 0;
    }
    const position = { x, y, w, h };
    x += w;
    rowHeight = Math.max(rowHeight, h);
    if (session.attached.has(widget.id)) continue;
    session.charts[widget.id] ??= (await services.createChart(draft.sourceId, widget.chart)).id;
    await services.attachChart(dashboardId, session.charts[widget.id], position);
    session.attached.add(widget.id);
    onProgress(dashboardId, session.attached.size);
  }
  const chartIds = draft.widgets.map(({ id }) => session.charts[id]);
  for (const filter of draft.filters) {
    if (session.filters.has(filter.column)) continue;
    await services.createFilter({ charts: chartIds, ...filter });
    session.filters.add(filter.column);
  }
  return dashboardId;
}

export function usePostFinancialDashboard() {
  const checkpoint = useRef(financialSaveCheckpoint());
  const [progress, setProgress] = useState<{ dashboardId: number; attached: number } | null>(null);
  const mutation = useMutation({
    mutationFn: (draft: FinancialDraft) =>
      saveFinancialDashboard(draft, checkpoint.current, (dashboardId, attached) =>
        setProgress({ dashboardId, attached }),
      ),
    retry: false,
    onSettled: () => {
      // Partial saves also change the normal dashboard and chart catalogs.
      void invalidateQueries(KEY_DASHBOARDS);
      void invalidateQueries(KEY_KPI_DASHBOARDS);
      void invalidateQueries(KEY_KPI_CHARTS);
      void invalidateQueries(KEY_KPI_SHEETS);
      if (checkpoint.current.dashboardId)
        void invalidateQueries([...KEY_KPI_DASHBOARD, checkpoint.current.dashboardId]);
    },
  });
  return { mutation, progress };
}
