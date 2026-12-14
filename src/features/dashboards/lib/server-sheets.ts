import type { DashboardWidget } from './dashboard';
import type { KpiDimension, KpiSheetWidget } from '@/features/kpis/api/kpi-api';

export const toDashboardWidget = (widget: KpiSheetWidget): DashboardWidget => {
  const type = widget.info?.chart_type ?? widget.info?.type ?? 'bar';
  return {
    id: `server-widget-${widget.id}`,
    savedWidgetId: widget.id,
    title: widget.title,
    description: widget.description ?? '',
    visual: type === 'number' ? 'card' : type,
    size: type === 'number' ? 'small' : 'wide',
    query: null,
    kpiQuery: {
      table_name: widget.table_name,
      dimensions:
        (widget.dimensions?.length ? widget.dimensions : undefined) ??
        (widget.dimension
          ? ([
              {
                column: widget.dimension,
                granularity: widget.dimension_granularity ?? 'exact',
              },
            ] satisfies KpiDimension[])
          : []),
      measure: widget.measure ?? undefined,
      aggregation: widget.aggregation,
      join_table_name: undefined,
      join_type: undefined,
      join_left_column: undefined,
      join_right_column: undefined,
      limit: widget.limit,
      filters: widget.filters,
    },
  };
};
