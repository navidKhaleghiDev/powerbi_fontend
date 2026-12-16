import type { CreateKpiFormValues, CreateKpiRequest } from './types';

export function mapCreateKpiRequest(values: CreateKpiFormValues): CreateKpiRequest {
  const { information, calculation, target } = values;

  return {
    semantic_model: calculation.semanticModel,
    measure: calculation.measure,
    other_field: calculation.otherField,
    operator: calculation.operator,
    aggregation: calculation.aggregation,
    granularity: target.granularity,
    dimensions: target.dimensions,
    filters: calculation.filters,
    title: information.name,
    target_value: target.targetValue,
  };
}
