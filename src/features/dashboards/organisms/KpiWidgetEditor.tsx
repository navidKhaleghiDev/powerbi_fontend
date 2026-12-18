import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { toDashboardWidget } from '@/features/dashboards/lib/server-sheets';
import { WidgetEditorActions } from '@/features/dashboards/molecules/WidgetEditorActions';
import {
  createKpiSheetWidget,
  detachKpiChart,
  getKpiAvailableTables,
} from '@/features/kpis/api/kpi-api';
import {
  DEFAULT_KPI_ROW_LIMIT,
  isValidChart,
  newChart,
  toKpiQuery,
  toKpiChart,
  type ChartDraft,
} from '@/features/kpis/lib/chart-draft';
import { KpiChartEditor } from '@/features/kpis/organisms/KpiChartEditor';
import { createId } from '@/shared/lib/create-id';
import { Button } from '@/shared/ui/atoms/button/button';

import type { DashboardWidget } from '@/features/dashboards/lib/dashboard';

interface KpiWidgetEditorProps {
  widget: DashboardWidget;
  sheetId: number;
  onApply: (widget: DashboardWidget) => void;
  onCancel: () => void;
}

export function KpiWidgetEditor({ widget, sheetId, onApply, onCancel }: KpiWidgetEditorProps) {
  const t = useTranslations('kpis');
  const a = useTranslations('analytics');

  const [chart, setChart] = useState<ChartDraft>(() => ({
    ...newChart(),
    ...widget.kpiQuery,
    limit: DEFAULT_KPI_ROW_LIMIT,
    title: widget.title,
    description: '',
    chart_type:
      widget.visual === 'card'
        ? 'number'
        : ['bar', 'line', 'pie', 'table'].includes(widget.visual)
          ? (widget.visual as ChartDraft['chart_type'])
          : 'bar',
    filters: (widget.kpiQuery?.filters ?? []).map((filter) => ({
      ...filter,
      id: createId(),
      value: Array.isArray(filter.value) ? filter.value.join(',') : String(filter.value ?? ''),
    })),
  }));

  const tables = useQuery({
    queryKey: ['kpi-tables'],
    queryFn: ({ signal }) => getKpiAvailableTables(signal),
    retry: false,
  });

  const create = useMutation({
    mutationFn: async () => {
      const created = await createKpiSheetWidget(sheetId, {
        ...toKpiQuery(chart),
        title: chart.title.trim(),
        description: chart.description.trim(),
        info: toKpiChart(chart, 0).info,
      });

      if (widget.savedWidgetId) {
        await detachKpiChart(sheetId, widget.savedWidgetId);
      }

      return created;
    },
    retry: false,
    onSuccess: (created) => onApply(toDashboardWidget(created)),
  });

  return (
    <form
      className="analytics-form flex flex-col gap-4.5 [.bi-widget-modal_&]:h-auto [.bi-widget-modal_&]:min-h-0 [.bi-widget-modal_&]:flex-1 [.bi-widget-modal_&]:gap-0 [body.workspace-canvas_&]:border-(--night-border) [body.workspace-canvas_&]:bg-(--night-raised) [body.workspace-canvas_&]:text-[color:var(--night-text)] [body.workspace-canvas_.bi-widget-modal_&]:bg-transparent"
      onSubmit={(event) => {
        event.preventDefault();

        if (!tables.isSuccess || !tables.data.length || !isValidChart(chart)) {
          return;
        }

        if (!create.isPending) {
          create.mutate();
        }
      }}
    >
      <fieldset
        disabled={create.isPending}
        className="flex min-h-0 flex-1 [scroll-padding-block:24px] [scrollbar-gutter:stable] flex-col gap-4 overflow-y-auto overscroll-contain p-[clamp(16px,3vw,32px)]"
      >
        {tables.isPending ? (
          <p role="status">{t('loadingTables')}</p>
        ) : tables.isError ? (
          <div role="alert">
            <p>{tables.error.message}</p>

            <Button type="button" onClick={() => void tables.refetch()}>
              {a('retry')}
            </Button>
          </div>
        ) : !tables.data.length ? (
          <p role="status">{t('noTables')}</p>
        ) : (
          <KpiChartEditor embedded chart={chart} tables={tables.data} onChange={setChart} />
        )}
      </fieldset>

      {create.isError && <p role="alert">{create.error.message}</p>}

      <WidgetEditorActions
        onCancel={onCancel}
        pending={create.isPending}
        disabled={
          create.isPending || !tables.isSuccess || !tables.data.length || !isValidChart(chart)
        }
      />
    </form>
  );
}
