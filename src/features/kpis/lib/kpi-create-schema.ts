import { z } from 'zod';

import type { KpiCreateDraft } from './kpi-create-types';

interface ValidationMessages {
  name: string;
  source: string;
  measure: string;
  filters: string;
  target: string;
  period: string;
}

const FILTER_OPERATORS = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'not_in',
  'like',
  'is_null',
  'is_not_null',
] as const;

export function createKpiDraftSchema(messages: ValidationMessages) {
  return z
    .object({
      name: z.string(),
      description: z.string(),
      sourceType: z.enum(['mart', 'semantic']),
      sourceId: z.string(),
      tableName: z.string(),
      dimension: z.string(),
      measure: z.string(),
      measureMode: z.enum(['standard', 'custom']),
      customMeasureId: z.string(),
      customMeasureTitle: z.string(),
      aggregation: z.enum(['sum', 'avg', 'min', 'max', 'count', 'uniqExact']),
      measureOperator: z.enum(['', '+', '-', '*', '/']),
      otherField: z.string(),
      filters: z.array(
        z.object({
          id: z.string(),
          column: z.string(),
          operator: z.enum(FILTER_OPERATORS),
          value: z.string(),
        }),
      ),
      targetId: z.string(),
      granularity: z.enum(['day', 'week', 'month', 'quarter', 'year']),
      period: z.string(),
      comparison: z.string(),
      targetValue: z.string(),
      filterTypes: z.record(z.string(), z.string()),
    })
    .superRefine((draft, context) => {
      function addIssue(path: (string | number)[], message: string) {
        context.addIssue({ code: 'custom', path, message });
      }

      if (!draft.name.trim() || draft.name.trim().length > 100) {
        addIssue(['name'], messages.name);
      }
      if (
        draft.sourceType === 'semantic'
          ? !Number.isInteger(Number(draft.sourceId)) || Number(draft.sourceId) <= 0
          : !draft.tableName.trim()
      ) {
        addIssue([draft.sourceType === 'semantic' ? 'sourceId' : 'tableName'], messages.source);
      }
      if (draft.measureMode === 'custom') {
        if (
          !Number.isInteger(Number(draft.customMeasureId)) ||
          Number(draft.customMeasureId) <= 0
        ) {
          addIssue(['customMeasureId'], messages.measure);
        }
      } else if (!draft.measure.trim()) addIssue(['measure'], messages.measure);
      if (
        draft.measureMode === 'standard' &&
        draft.aggregation === 'sum' &&
        draft.measureOperator &&
        !draft.otherField.trim()
      ) {
        addIssue(['otherField'], messages.measure);
      }
      if (!draft.dimension.trim()) addIssue(['dimension'], messages.source);
      if (!draft.period.trim() || (draft.comparison && draft.comparison === draft.period)) {
        addIssue(['period'], messages.period);
      }
      const target = Number(draft.targetValue);
      if (
        !draft.targetValue.trim() ||
        !Number.isInteger(target) ||
        target < -2147483648 ||
        target > 2147483647
      ) {
        addIssue(['targetValue'], messages.target);
      }
      draft.filters.forEach((filter, index) => {
        if (!filter.column.trim()) {
          addIssue(['filters', index, 'column'], messages.filters);
          return;
        }
        if (filter.operator === 'is_null' || filter.operator === 'is_not_null') return;
        const values =
          filter.operator === 'in' || filter.operator === 'not_in'
            ? filter.value.split(',').map((value) => value.trim())
            : [filter.value.trim()];
        const type = draft.filterTypes[filter.column] ?? '';
        if (
          values.some(
            (value) =>
              value === '' ||
              (/bool/i.test(type) && !/^(true|false)$/i.test(value)) ||
              (/(?:int|float|decimal)/i.test(type) && !Number.isFinite(Number(value))),
          )
        ) {
          addIssue(['filters', index, 'value'], messages.filters);
        }
      });
    }) satisfies z.ZodType<KpiCreateDraft>;
}
