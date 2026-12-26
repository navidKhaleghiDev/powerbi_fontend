import type { KpiCreateDraft } from './kpi-create-types';
import type { IndicatorQuery } from '../api/indicator-api';

export function mapIndicatorQuery(draft: KpiCreateDraft): IndicatorQuery {
  return {
    ...(draft.sourceType === 'semantic'
      ? { semantic_model: Number(draft.sourceId) }
      : { table_name: draft.tableName }),
    ...(draft.measureMode === 'custom'
      ? { custom_measure: Number(draft.customMeasureId) }
      : { measure: draft.measure }),
    aggregation: draft.aggregation,
    ...(draft.measureMode === 'standard' &&
    draft.aggregation === 'sum' &&
    draft.measureOperator &&
    draft.otherField
      ? { operator: draft.measureOperator, other_field: draft.otherField }
      : {}),
    granularity: draft.granularity,
    dimensions: [draft.period, ...(draft.comparison ? [draft.comparison] : [])].map((value) => ({
      column: draft.dimension,
      value,
    })),
    filters: draft.filters.map((filter) => {
      if (filter.operator === 'is_null' || filter.operator === 'is_not_null')
        return { column: filter.column, operator: filter.operator };
      const convert = (raw: string): string | number | boolean => {
        const value = raw.trim();
        const type = draft.filterTypes[filter.column] ?? '';
        if (/bool/i.test(type)) return value.toLowerCase() === 'true';
        if (/(?:int|float|decimal)/i.test(type)) return Number(value);
        return value;
      };
      return {
        column: filter.column,
        operator: filter.operator,
        value:
          filter.operator === 'in' || filter.operator === 'not_in'
            ? filter.value.split(',').map(convert)
            : convert(filter.value),
      };
    }),
  };
}
