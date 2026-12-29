import type { KpiChartType } from '@/features/kpis/api/kpi-api';

export type FinancialRequirement =
  'measure' | 'balance' | 'ratio' | 'budget' | 'forecast' | 'aging' | 'control' | 'records';

export interface FinancialWidgetTemplate {
  id: string;
  type: KpiChartType;
  requirement: FinancialRequirement;
}

export interface FinancialDashboardTemplate {
  id: string;
  widgets: FinancialWidgetTemplate[];
}

export const financialTemplates: FinancialDashboardTemplate[] = [
  {
    id: 'executive',
    widgets: [
      {
        id: 'w01',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'ratio',
      },
      {
        id: 'w07',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w08',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w10',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w11',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w12',
        type: 'line',
        requirement: 'forecast',
      },
      {
        id: 'w13',
        type: 'number',
        requirement: 'measure',
      },
    ],
  },
  {
    id: 'revenue',
    widgets: [
      {
        id: 'w01',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'ratio',
      },
      {
        id: 'w07',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w08',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'measure',
      },
    ],
  },
  {
    id: 'expenses',
    widgets: [
      {
        id: 'w01',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'budget',
      },
      {
        id: 'w08',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w09',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w10',
        type: 'bar',
        requirement: 'measure',
      },
    ],
  },
  {
    id: 'cashflow',
    widgets: [
      {
        id: 'w01',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w02',
        type: 'number',
        requirement: 'balance',
      },
      {
        id: 'w03',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'line',
        requirement: 'forecast',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w08',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w09',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w10',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w11',
        type: 'line',
        requirement: 'measure',
      },
    ],
  },
  {
    id: 'receivables',
    widgets: [
      {
        id: 'w01',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w03',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w04',
        type: 'table',
        requirement: 'balance',
      },
      {
        id: 'w05',
        type: 'table',
        requirement: 'aging',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'aging',
      },
      {
        id: 'w07',
        type: 'number',
        requirement: 'ratio',
      },
      {
        id: 'w08',
        type: 'number',
        requirement: 'ratio',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w10',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w11',
        type: 'line',
        requirement: 'forecast',
      },
    ],
  },
  {
    id: 'payables',
    widgets: [
      {
        id: 'w01',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w03',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w04',
        type: 'table',
        requirement: 'balance',
      },
      {
        id: 'w05',
        type: 'table',
        requirement: 'balance',
      },
      {
        id: 'w06',
        type: 'table',
        requirement: 'aging',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w08',
        type: 'number',
        requirement: 'ratio',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w10',
        type: 'line',
        requirement: 'forecast',
      },
      {
        id: 'w11',
        type: 'bar',
        requirement: 'measure',
      },
    ],
  },
  {
    id: 'budget',
    widgets: [
      {
        id: 'w01',
        type: 'number',
        requirement: 'budget',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w03',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w04',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w07',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w08',
        type: 'line',
        requirement: 'forecast',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w10',
        type: 'table',
        requirement: 'budget',
      },
    ],
  },
  {
    id: 'profitloss',
    widgets: [
      {
        id: 'w01',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w02',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w05',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w07',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w08',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w09',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w10',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w11',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w12',
        type: 'bar',
        requirement: 'ratio',
      },
    ],
  },
  {
    id: 'balance',
    widgets: [
      {
        id: 'w01',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w03',
        type: 'number',
        requirement: 'balance',
      },
      {
        id: 'w04',
        type: 'number',
        requirement: 'balance',
      },
      {
        id: 'w05',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'number',
        requirement: 'balance',
      },
      {
        id: 'w07',
        type: 'number',
        requirement: 'balance',
      },
      {
        id: 'w08',
        type: 'bar',
        requirement: 'balance',
      },
      {
        id: 'w09',
        type: 'number',
        requirement: 'ratio',
      },
      {
        id: 'w10',
        type: 'number',
        requirement: 'ratio',
      },
      {
        id: 'w11',
        type: 'number',
        requirement: 'ratio',
      },
      {
        id: 'w12',
        type: 'line',
        requirement: 'measure',
      },
    ],
  },
  {
    id: 'documents',
    widgets: [
      {
        id: 'w01',
        type: 'number',
        requirement: 'control',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'control',
      },
      {
        id: 'w03',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w04',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w05',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'control',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w08',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w09',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w10',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w11',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w12',
        type: 'table',
        requirement: 'control',
      },
    ],
  },
  {
    id: 'costcenters',
    widgets: [
      {
        id: 'w01',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w07',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w08',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'ratio',
      },
    ],
  },
  {
    id: 'projects',
    widgets: [
      {
        id: 'w01',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w04',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w08',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w09',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w10',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w11',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w12',
        type: 'line',
        requirement: 'forecast',
      },
    ],
  },
  {
    id: 'tax',
    widgets: [
      {
        id: 'w01',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'number',
        requirement: 'balance',
      },
      {
        id: 'w05',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'records',
      },
      {
        id: 'w08',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w09',
        type: 'table',
        requirement: 'records',
      },
    ],
  },
  {
    id: 'payroll',
    widgets: [
      {
        id: 'w01',
        type: 'number',
        requirement: 'measure',
      },
      {
        id: 'w02',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w03',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w04',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w05',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w06',
        type: 'bar',
        requirement: 'measure',
      },
      {
        id: 'w07',
        type: 'bar',
        requirement: 'budget',
      },
      {
        id: 'w08',
        type: 'line',
        requirement: 'measure',
      },
      {
        id: 'w09',
        type: 'number',
        requirement: 'ratio',
      },
    ],
  },
  {
    id: 'risk',
    widgets: [
      {
        id: 'w01',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w02',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w03',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w04',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w05',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w06',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w07',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w08',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w09',
        type: 'table',
        requirement: 'control',
      },
      {
        id: 'w10',
        type: 'table',
        requirement: 'control',
      },
    ],
  },
];

export function findFinancialTemplate(id: string) {
  return financialTemplates.find((template) => template.id === id);
}
