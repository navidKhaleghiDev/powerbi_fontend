import { z } from 'zod';

import { isDateColumn, isNumericColumn } from './local-workbook';

import type { FinancialDashboardTemplate } from './financial-templates';
import type { KpiChartCreate, KpiTable } from '@/features/kpis/api/kpi-api';

export const financialAggregations = ['sum', 'avg', 'min', 'max', 'count', 'uniqExact'] as const;
export const financialDisplays = ['number', 'bar', 'line', 'table'] as const;
export const financialGranularities = ['exact', 'day', 'week', 'month', 'quarter', 'year'] as const;

const financialWidgetSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean(),
  measure: z.string(),
  aggregation: z.enum(['', ...financialAggregations]),
  type: z.enum(financialDisplays),
  dimension: z.string(),
  series: z.string(),
  granularity: z.enum(financialGranularities),
});

const financialFormSchema = z.object({
  title: z.string().trim().min(1, 'title').max(100, 'title'),
  sourceId: z
    .string()
    .regex(/^[1-9]\d*$/, 'required')
    .refine((value) => Number.isSafeInteger(Number(value)), 'required'),
  dateColumn: z.string(),
  organizationColumn: z.string(),
  widgets: z.array(financialWidgetSchema).min(1, 'widgets'),
});

export type FinancialFormValues = z.infer<typeof financialFormSchema>;
export type FinancialColumn = KpiTable['columns'][number];

export interface FinancialDraft {
  sourceId: number;
  title: string;
  description: string;
  widgets: { id: string; chart: KpiChartCreate }[];
  filters: { title: string; column: string }[];
}

export function createFinancialFormSchema(
  template: FinancialDashboardTemplate,
  columns: FinancialColumn[],
) {
  const fields = new Map(columns.map((column) => [column.name, column]));
  return financialFormSchema.superRefine((values, context) => {
    function issue(path: (string | number)[], message: string) {
      context.addIssue({ code: 'custom', path, message });
    }
    if (!values.widgets.some((widget) => widget.enabled)) issue(['widgets', 'root'], 'widgets');
    if (
      values.widgets.length !== template.widgets.length ||
      values.widgets.some((widget, index) => widget.id !== template.widgets[index]?.id)
    ) {
      issue(['widgets', 'root'], 'mapping');
    }
    if (values.dateColumn && !isDateColumn(fields.get(values.dateColumn)?.type ?? ''))
      issue(['dateColumn'], 'date');
    if (values.organizationColumn && !fields.has(values.organizationColumn))
      issue(['organizationColumn'], 'field');
    values.widgets.forEach((widget, index) => {
      if (!widget.enabled) return;
      const path = ['widgets', index];
      const measure = fields.get(widget.measure);
      if (!measure) issue([...path, 'measure'], 'field');
      if (!widget.aggregation) issue([...path, 'aggregation'], 'aggregation');
      if (
        measure &&
        widget.aggregation &&
        !['count', 'uniqExact'].includes(widget.aggregation) &&
        !isNumericColumn(measure.type.trim())
      )
        issue([...path, 'measure'], 'numeric');
      if (widget.type !== 'number') {
        if (!widget.dimension) issue([...path, 'dimension'], 'dimension');
        else if (!fields.has(widget.dimension)) issue([...path, 'dimension'], 'field');
        if (widget.series && !fields.has(widget.series)) issue([...path, 'series'], 'field');
        if (widget.series && widget.series === widget.dimension)
          issue([...path, 'series'], 'duplicate');
      }
    });
  });
}

export function financialFormDefaults(
  template: FinancialDashboardTemplate,
  title: string,
): FinancialFormValues {
  return {
    title,
    sourceId: '',
    dateColumn: '',
    organizationColumn: '',
    widgets: template.widgets.map((widget) => ({
      id: widget.id,
      enabled: true,
      measure: '',
      aggregation: '',
      type: widget.type === 'pie' ? 'bar' : widget.type,
      dimension: '',
      series: '',
      granularity: 'month',
    })),
  };
}

export function buildFinancialDraft(
  values: FinancialFormValues,
  template: FinancialDashboardTemplate,
  columns: FinancialColumn[],
  labels: {
    description: string;
    widget: (id: string) => string;
    dateFilter: string;
    organizationFilter: string;
  },
): FinancialDraft {
  // Validate again at the request boundary so stale source fields cannot enter a saved chart.
  const parsed = createFinancialFormSchema(template, columns).parse(values);
  const fields = new Map(columns.map((column) => [column.name, column]));
  return {
    sourceId: Number(parsed.sourceId),
    title: parsed.title,
    description: labels.description,
    widgets: parsed.widgets
      .filter((widget) => widget.enabled)
      .map((widget) => {
        const aggregation = financialAggregations.find((value) => value === widget.aggregation);
        if (!aggregation) throw new Error('aggregation');
        const dimensions =
          widget.type === 'number'
            ? []
            : [
                {
                  column: widget.dimension,
                  granularity: isDateColumn(fields.get(widget.dimension)?.type ?? '')
                    ? widget.granularity
                    : ('exact' as const),
                },
                ...(widget.series
                  ? [{ column: widget.series, granularity: 'exact' as const }]
                  : []),
              ];
        return {
          id: widget.id,
          chart: {
            title: labels.widget(widget.id),
            description: '',
            table_name: `semantic:${parsed.sourceId}`,
            measure: widget.measure,
            aggregation,
            dimensions,
            limit: 100,
            filters: [],
            info: {
              chart_type: widget.type,
              editor_chart_type: widget.type === 'number' ? 'text' : widget.type,
              financial_template: template.id,
              financial_widget: widget.id,
              financial_requirement: template.widgets.find((item) => item.id === widget.id)
                ?.requirement,
              axis_shelves: {
                columns: dimensions.map(({ column }) => column),
                rows: [widget.measure],
              },
            },
          },
        };
      }),
    filters: [
      ...(parsed.dateColumn ? [{ title: labels.dateFilter, column: parsed.dateColumn }] : []),
      ...(parsed.organizationColumn && parsed.organizationColumn !== parsed.dateColumn
        ? [{ title: labels.organizationFilter, column: parsed.organizationColumn }]
        : []),
    ],
  };
}
