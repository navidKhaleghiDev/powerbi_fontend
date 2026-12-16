export const KPI_CREATION_STEPS = ['information', 'calculation', 'target', 'preview'] as const;

export type KpiCreationStep = (typeof KPI_CREATION_STEPS)[number];

export type KpiDisplayUnit = 'currency' | 'number' | 'percentage';

export type KpiCurrency = 'IRR' | 'USD' | 'EUR';

export type KpiOperator = '+' | '-' | '*' | '/';

export type KpiAggregation = 'sum' | 'avg' | 'min' | 'max' | 'count';

export type KpiGranularity = 'day' | 'week' | 'month' | 'quarter' | 'year';

export type KpiFilterOperator = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte';

export interface KpiDimension {
  column: string;
  value: string;
}

export interface KpiFilter {
  column: string;
  operator: KpiFilterOperator;
  value: string;
}

export interface CreateKpiRequest {
  semantic_model: number;
  measure: string;
  other_field: string;
  operator: KpiOperator;
  aggregation: KpiAggregation;
  granularity: KpiGranularity;
  dimensions: KpiDimension[];
  filters: KpiFilter[];
  title: string;
  target_value: number;
}

export type CreateKpiResponse = unknown;

export interface CreateKpiFormValues {
  information: {
    name: string;
    displayUnit: KpiDisplayUnit;
    currency: KpiCurrency;
    description: string;
  };

  calculation: {
    semanticModel: number;
    measure: string;
    otherField: string;
    operator: KpiOperator;
    aggregation: KpiAggregation;
    filters: KpiFilter[];
  };

  target: {
    granularity: KpiGranularity;
    dimensions: KpiDimension[];
    targetValue: number;
  };
}

export const DEFAULT_KPI_FORM_VALUES: CreateKpiFormValues = {
  information: {
    name: '',
    displayUnit: 'currency',
    currency: 'IRR',
    description: '',
  },

  calculation: {
    semanticModel: 0,
    measure: '',
    otherField: '',
    operator: '*',
    aggregation: 'sum',
    filters: [],
  },

  target: {
    granularity: 'month',
    dimensions: [],
    targetValue: 0,
  },
};

export const KPI_GRANULARITIES = ['day', 'week', 'month', 'quarter', 'year'] as const;

export const KPI_TARGET_DIRECTIONS = ['higher', 'lower'] as const;

export const KPI_PERIOD_BASES = ['today', 'lastCompletePeriod', 'latestDataDate'] as const;

export const KPI_COMPARISON_PERIODS = ['previousPeriod', 'previousYear', 'none'] as const;

export type KpiTargetDirection = (typeof KPI_TARGET_DIRECTIONS)[number];

export type KpiPeriodBasis = (typeof KPI_PERIOD_BASES)[number];

export type KpiComparisonPeriod = (typeof KPI_COMPARISON_PERIODS)[number];

export interface KpiTargetFormValues {
  dateColumn: string;
  startDate: string;
  endDate: string;
  targetValue: number;
  granularity: KpiGranularity;
  direction: KpiTargetDirection;
  periodBasis: KpiPeriodBasis;
  comparisonPeriod: KpiComparisonPeriod;
}
