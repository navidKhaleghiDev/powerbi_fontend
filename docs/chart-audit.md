# Chart audit

## Environment

- Framework: React 19.3.0 with Vite 8.3.5.
- Styling: Tailwind CSS 4.3.3. Chart.js canvas uses Chart.js options and shared CSS tokens.
- Libraries: Chart.js 4.6.1 and react-chartjs-2 5.3.1.
- The app uses a dark theme and includes `.dark` theme styles.

## Chart inventory

| File                                                        | Chart type today                                         | Library                    | Data shape received                                                                  | What it shows                                             | Pages where it appears                                          | Verdict                                                                                                                                              |
| ----------------------------------------------------------- | -------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/dashboards/organisms/WorkbookResult.tsx`      | Bar, line, area, pie, point markers, table               | Chart.js                   | KPI response `x[]` categories and `y[]` aggregate values mapped to `{label,value}[]` | One aggregate grouped by one dimension                    | Local workbook worksheet and workbook dashboard                 | Keep types and restyle. Pie with more than five groups is a future candidate for a sorted bar, pending confirmation because it changes presentation. |
| `src/shared/components/organisms/WarehouseChart.tsx`        | Bar, horizontal bar, line, doughnut, radar, heatmap      | Chart.js plus HTML heatmap | `rows[]` of `{label,value}` scalars                                                  | One metric by category or prepared category/value heatmap | Analytics widgets, dashboards, KPI dashboards, cube query panel | Keep types and restyle.                                                                                                                              |
| `src/features/kpis/organisms/KpiResultView.tsx`             | Bar, line, pie, table, number, delegated to shared chart | Chart.js                   | KPI axes mapped to `{label,value}[]`                                                 | Saved KPI result                                          | KPI dashboards and embedded KPI previews                        | Keep types, shared styling applies.                                                                                                                  |
| `src/features/dashboards/organisms/AnalyticsWidgetCard.tsx` | Delegates selected kind to shared chart                  | Chart.js                   | Widget rows mapped to `{label,value}[]`                                              | Analytics widget result                                   | Analytics workspace                                             | Keep types, shared styling applies.                                                                                                                  |
| `src/features/dashboards/organisms/DashboardWidgetCard.tsx` | Delegates selected kind to shared chart                  | Chart.js                   | Widget rows mapped to `{label,value}[]`                                              | Dashboard widget result                                   | Dashboard page                                                  | Keep types, shared styling applies.                                                                                                                  |
| `src/features/data-platform/organisms/CubeQueryPanel.tsx`   | Delegates selected visual to shared chart                | Chart.js                   | Cube query rows mapped to `{label,value}[]`                                          | Cube aggregate by category                                | Data platform query panel                                       | Keep types. The adapter exposes only category/value pairs.                                                                                           |

## Colors and theme

Workbook charts support a per-sheet color. Their pie palette uses generated HSL colors. Warehouse charts use per-widget colors and fixed neutral and pie palettes. Several chart text, grid, and tooltip colors are hard-coded and do not consistently adapt to the dark theme.

## Replacements that need confirmation

The workbook pie may show up to 100 grouped rows. A sorted horizontal bar with an “Other” group could make comparisons easier, but changes chart type and grouping. Saved KPI pies have the same issue above five categories. No type changes are included in this pass.

## Data-supported limits

The current result shape provides one category and one aggregate. It does not provide comparison periods, targets, distribution samples, stage transitions, geographic boundaries, or paired measures. Combo, bullet, waterfall, funnel, Sankey, box/violin, and choropleth charts need additional data or query support and remain recommendations.
