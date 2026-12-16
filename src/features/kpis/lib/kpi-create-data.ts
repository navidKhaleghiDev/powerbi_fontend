import type { KpiCreateDraft } from './kpi-create-types';
import type { KpiFilterOperator } from '@/features/kpis/api/kpi-api';

export type KpiSourceType = 'mart' | 'semantic';

export interface KpiMockColumn {
  name: string;
  label: string;
  type: string;
}

export interface KpiMockTable {
  name: string;
  label: string;
  columns: KpiMockColumn[];
}

export interface KpiMockSource {
  id: string;
  name: string;
  description: string;
  type: KpiSourceType;
  tables: KpiMockTable[];
}

export interface KpiMockTarget {
  id: string;
  label: string;
  description: string;
}

export const KPI_MOCK_SOURCES: KpiMockSource[] = [
  {
    id: 'sales_mart',
    name: 'Sales mart',
    description: 'Consolidated sales facts for reporting.',
    type: 'mart',
    tables: [
      {
        name: 'sales.orders',
        label: 'Sales / Orders',
        columns: [
          { name: 'order_date', label: 'Order date', type: 'DateTime' },
          { name: 'region', label: 'Region', type: 'String' },
          { name: 'category', label: 'Category', type: 'String' },
          { name: 'product', label: 'Product', type: 'String' },
          { name: 'amount', label: 'Amount', type: 'Decimal(18,2)' },
          { name: 'quantity', label: 'Quantity', type: 'Int64' },
        ],
      },
      {
        name: 'sales.customers',
        label: 'Sales / Customers',
        columns: [
          { name: 'customer_id', label: 'Customer ID', type: 'Int64' },
          { name: 'region', label: 'Region', type: 'String' },
          { name: 'segment', label: 'Segment', type: 'String' },
        ],
      },
    ],
  },
  {
    id: 'hr_mart',
    name: 'HR mart',
    description: 'Employee and department facts.',
    type: 'mart',
    tables: [
      {
        name: 'hr.employees',
        label: 'HR / Employees',
        columns: [
          { name: 'employee_id', label: 'Employee ID', type: 'Int64' },
          { name: 'department', label: 'Department', type: 'String' },
          { name: 'job_title', label: 'Job title', type: 'String' },
          { name: 'salary', label: 'Salary', type: 'Decimal(18,2)' },
          { name: 'hire_date', label: 'Hire date', type: 'Date' },
        ],
      },
    ],
  },
  {
    id: 'sales_semantics',
    name: 'Sales semantics',
    description: 'Semantic model for sales reporting.',
    type: 'semantic',
    tables: [
      {
        name: 'Orders',
        label: 'Orders',
        columns: [
          { name: 'order_id', label: 'Order ID', type: 'Int64' },
          { name: 'order_date', label: 'Order date', type: 'DateTime' },
          { name: 'region', label: 'Region', type: 'String' },
          { name: 'category', label: 'Category', type: 'String' },
          { name: 'amount', label: 'Amount', type: 'Decimal(18,2)' },
        ],
      },
      {
        name: 'Customers',
        label: 'Customers',
        columns: [
          { name: 'customer_id', label: 'Customer ID', type: 'Int64' },
          { name: 'customer_name', label: 'Customer name', type: 'String' },
          { name: 'region', label: 'Region', type: 'String' },
        ],
      },
    ],
  },
  {
    id: 'finance_semantics',
    name: 'Finance semantics',
    description: 'Semantic model for finance reporting.',
    type: 'semantic',
    tables: [
      {
        name: 'Invoices',
        label: 'Invoices',
        columns: [
          { name: 'invoice_id', label: 'Invoice ID', type: 'Int64' },
          { name: 'invoice_date', label: 'Invoice date', type: 'Date' },
          { name: 'customer', label: 'Customer', type: 'String' },
          { name: 'status', label: 'Status', type: 'String' },
          { name: 'total', label: 'Total', type: 'Decimal(18,2)' },
        ],
      },
    ],
  },
];

export const KPI_MOCK_TARGETS: KpiMockTarget[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Add the indicator to an existing dashboard.',
  },
  {
    id: 'sheet',
    label: 'Sheet',
    description: 'Add the indicator to a worksheet.',
  },
  {
    id: 'kpi_page',
    label: 'KPI page',
    description: 'Show the indicator on the KPI page.',
  },
];

export const kpiAggregations = ['sum', 'avg', 'min', 'max', 'count', 'uniqExact'] as const;
export const kpiFilterOperators = [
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
] as const satisfies readonly KpiFilterOperator[];

export const isNumericColumnType = (type: string): boolean =>
  /^(?:U?Int\d+|Float\d+|Decimal(?:\d+)?\()/i.test(type.trim());

export const kpiSourcesForType = (type: KpiSourceType): KpiMockSource[] =>
  KPI_MOCK_SOURCES.filter((source) => source.type === type);

export const kpiSourceById = (id: string): KpiMockSource | undefined =>
  KPI_MOCK_SOURCES.find((source) => source.id === id);

export const kpiTableForSource = (
  source: KpiMockSource | null | undefined,
  tableName: string,
): KpiMockTable | undefined => source?.tables.find((table) => table.name === tableName);

export const kpiColumnsForTable = (table: KpiMockTable | undefined): KpiMockColumn[] =>
  table?.columns ?? [];

export const kpiDefaultDimension = (table: KpiMockTable | undefined): string =>
  kpiColumnsForTable(table).find((column) => !isNumericColumnType(column.type))?.name ?? '';

export const kpiDefaultMeasure = (table: KpiMockTable | undefined): string =>
  kpiColumnsForTable(table).find((column) => isNumericColumnType(column.type))?.name ?? '';

export const kpiFilterNeedsValue = (operator: KpiFilterOperator): boolean =>
  operator !== 'is_null' && operator !== 'is_not_null';

export const kpiFilterPlaceholder = (operator: KpiFilterOperator): string =>
  operator === 'in' || operator === 'not_in' ? 'Comma-separated values' : 'Enter a value';

export const kpiSourcePatch = (type: KpiSourceType, sourceId: string): Partial<KpiCreateDraft> => {
  const source = kpiSourceById(sourceId) ?? kpiSourcesForType(type)[0] ?? KPI_MOCK_SOURCES[0];
  const table = source?.tables[0];
  return {
    sourceType: type,
    sourceId: source?.id ?? '',
    tableName: table?.name ?? '',
    dimension: kpiDefaultDimension(table),
    measure: kpiDefaultMeasure(table),
    filters: [],
  };
};

export const kpiTablePatch = (
  source: KpiMockSource | null | undefined,
  tableName: string,
): Partial<KpiCreateDraft> => {
  const table = kpiTableForSource(source, tableName);
  return {
    tableName,
    dimension: kpiDefaultDimension(table),
    measure: kpiDefaultMeasure(table),
    filters: [],
  };
};
