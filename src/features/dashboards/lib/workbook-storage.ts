import { z } from 'zod';

import { dashboardLayoutSchema } from './dashboard-layout';
import {
  blankSheet,
  barChartVariants,
  chartTypes,
  circularChartVariants,
  chartGridStyles,
  chartLineStyles,
  chartMarkerShapes,
  defaultChartColor,
  dimensionGranularities,
  workbookFilterLimit,
  workbookFilterListLimit,
  workbookFilterOperators,
  workbookAggregations,
  type Workbook,
} from './local-workbook';

const storageKey = 'netbi.local-workbook.v2';
const sheetIdentity = z.object({
  id: z
    .string()
    .min(1)
    .refine((id) => id !== 'source' && id !== 'dashboard'),
  name: z.string(),
  chart: z.enum(chartTypes),
});
const presetColors = { blue: defaultChartColor, teal: '#087e71', purple: '#9148b3' };
const chartColor = z.union([
  z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .transform((value) => value.toLowerCase()),
  z.enum(['blue', 'teal', 'purple']).transform((value) => presetColors[value]),
]);

const filterScalar = z.union([z.string(), z.number(), z.boolean()]);
const sheetSchema = sheetIdentity.extend({
  savedChartId: z.number().int().positive().optional(),
  widgetTitle: z.string().default(''),
  description: z.string().default(''),
  table: z.string(),
  semanticModelId: z.number().int().positive().optional(),
  dimension: z.string(),
  limit: z.number().int().min(1).max(1000).default(100),
  dimensionGranularity: z.enum(dimensionGranularities).default('exact'),
  additionalDimensions: z
    .array(z.object({ column: z.string().min(1), granularity: z.enum(dimensionGranularities) }))
    .default([]),
  measure: z.string(),
  otherField: z.string().default(''),
  measureOperator: z.enum(['', '+', '-', '*', '/']).default(''),
  aggregation: z.enum(workbookAggregations).default('sum'),
  filters: z
    .array(
      z.object({
        column: z.string().min(1),
        operator: z.enum(workbookFilterOperators),
        value: z
          .union([filterScalar, z.array(filterScalar).min(1).max(workbookFilterListLimit)])
          .optional(),
      }),
    )
    .max(workbookFilterLimit)
    .default([]),
  transposed: z.boolean().default(false),
  color: chartColor,
  pieSliceColors: z.record(z.string(), chartColor).default({}),
  selectedPieSlice: z.string().optional(),
  circularChartVariant: z.enum(circularChartVariants).default('standard'),
  infoJson: z.string().default('{}'),
  xAxisTitle: z.string().default(''),
  yAxisTitle: z.string().default(''),
  showGrid: z.boolean().default(true),
  showLegend: z.boolean().default(true),
  showValues: z.boolean().default(false),
  showMaxIndicator: z.boolean().default(true),
  showMinIndicator: z.boolean().default(true),
  showTooltip: z.boolean().default(true),
  showXAxis: z.boolean().default(true),
  showYAxis: z.boolean().default(true),
  lineTension: z.number().min(0).max(0.5).default(0),
  pointRadius: z.number().int().min(0).max(12).default(3),
  lineWidth: z.number().min(1).max(5).default(2),
  lineStyle: z.enum(chartLineStyles).default('Solid'),
  markerShape: z.enum(chartMarkerShapes).default('circle'),
  gridStyle: z.enum(chartGridStyles).default('ShortDash'),
  barChartVariant: z.enum(barChartVariants).default('standard'),
  barRadius: z.number().int().min(0).max(24).default(14),
  barMinLine: z.string().default(''),
  barMaxLine: z.string().default(''),
});
const layoutSchema = z.object({
  dashboard: z.array(z.string()),
  dashboardCards: z
    .record(
      z.string(),
      z.object({
        width: z.number().int().min(1).max(4),
        height: z.number().int().min(1).max(4),
        order: z.number().int().min(0).optional(),
      }),
    )
    .default({}),
  dashboardNotes: z
    .array(z.object({ id: z.string(), title: z.string(), text: z.string() }))
    .default([]),
  refreshSeconds: z.number().int().min(0).max(3600).default(0),
  dashboardDrafts: z
    .record(
      z.string(),
      z.object({
        dashboard: z.array(z.string()),
        builderLayouts: z
          .object({ sheets: dashboardLayoutSchema, kpis: dashboardLayoutSchema })
          .optional(),
        dashboardCards: z.record(
          z.string(),
          z.object({
            width: z.number().int().min(1).max(4),
            height: z.number().int().min(1).max(4),
            order: z.number().int().min(0).optional(),
          }),
        ),
        dashboardNotes: z.array(z.object({ id: z.string(), title: z.string(), text: z.string() })),
        refreshSeconds: z.number().int().min(0).max(3600),
      }),
    )
    .default({}),
});
const workbookSchema = layoutSchema.extend({
  sheets: z.array(sheetSchema),
  tables: z.array(z.string().min(1)),
});
const legacySchema = layoutSchema.extend({ sheets: z.array(sheetIdentity) });

export const parseWorkbook = (stored: string, legacy = false): Workbook | null => {
  try {
    const data: unknown = JSON.parse(stored);
    const current = workbookSchema.safeParse(data);
    const old = !current.success && legacy ? legacySchema.safeParse(data) : null;
    const workbook = current.success
      ? current.data
      : old?.success
        ? {
            dashboard: old.data.dashboard,
            dashboardCards: old.data.dashboardCards,
            dashboardNotes: old.data.dashboardNotes,
            refreshSeconds: old.data.refreshSeconds,
            dashboardDrafts: old.data.dashboardDrafts,
            sheets: old.data.sheets
              .filter(({ id }) => id !== 'monthly' && id !== 'products')
              .map(({ id, name, chart }) => ({ ...blankSheet(id, name), chart })),
            tables: [],
          }
        : null;
    if (!workbook) return null;
    const ids = new Set(workbook.sheets.map(({ id }) => id));
    if (ids.size !== workbook.sheets.length) return null;
    return {
      ...workbook,
      dashboard: [...new Set(workbook.dashboard)].filter((id) => ids.has(id)),
      dashboardDrafts: Object.fromEntries(
        Object.entries(workbook.dashboardDrafts).map(([key, draft]) => [
          key,
          { ...draft, dashboard: [...new Set(draft.dashboard)].filter((id) => ids.has(id)) },
        ]),
      ),
      tables: [...new Set(workbook.tables)],
    };
  } catch {
    return null;
  }
};

export const readWorkbook = (): Workbook | null => {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored !== null) return parseWorkbook(stored);
    const legacy = window.localStorage.getItem('netbi.local-workbook.v1');
    return legacy === null ? null : parseWorkbook(legacy, true);
  } catch {
    return null;
  }
};

export const saveWorkbook = (workbook: Workbook) => {
  const stored = window.localStorage.getItem(storageKey);
  if (stored !== null && !parseWorkbook(stored)) {
    throw new Error('Cannot overwrite an unreadable workbook');
  }
  window.localStorage.setItem(storageKey, JSON.stringify(workbook));
};
