# Chart query ordering

- Chart queries can order grouped results by aggregate value: `asc` (the API default) or `desc`.
- The API applies ordering before the group limit. Equal values are ordered by dimension, with nulls last.
- Ordering is request-scoped and is not saved with the chart. Saved-chart retrieval sends `order_direction` as a query parameter; mart and semantic-model previews send it in the request body.
- Saved-chart filter selections and ordering must be sent together when both are active.
- The sort control is shown for bar, line, and area charts, including horizontal bars and spline lines. It is hidden for other visual types.
- Line and area charts support multiple dimensions: the first dimension forms the category axis and each combination of subsequent dimensions forms a separate series. Missing category and series combinations remain gaps.
- Bar, line, spline, and area charts show a zero baseline when values are negative; their value axis includes zero even when every value is negative. Negative bars, line segments, points, and area fills use the danger color. Percentage-stacked bars retain their existing nonnegative-value requirement.

# Chart catalog responses

- Chart list loaders normalize plain arrays and `results` envelopes into validated chart-summary arrays before consumers search or render them. Invalid response shapes use the query error state rather than silently becoming an empty catalog.
- Paginated chart catalogs follow `next` query parameters until exhausted, preserving the complete list for chart pickers and overview screens. Each page uses the registered chart endpoint and the same cancellation signal; a failed page fails the catalog load.

# Chart shelf placement

- Chart creation and updates include the row and column shelf field names and the transpose setting in the existing chart `info` metadata. Dimension, measure, aggregation, and filter query fields retain their existing meaning.
- Saved charts restore the transpose setting from metadata. Charts saved before this setting existed retain the default orientation.
- Appearance settings for grid lines, line styles, and point shapes are saved in chart metadata and restored when reopening a chart. Older charts use the existing default appearance.

# Semantic-layer catalog search

- Search results keep each matching field grouped under its source table, with the full table name visible while searching and a count of the matching fields.
- Tables without matching fields are omitted during search. Filtering preserves each table's original semantic index so selecting or dragging a result still uses the correct source field.

- Semantic table headings use the API `display_name` when nonblank, falling back to the technical `name`. Search matches both names; query and drag identifiers retain the technical table and field names.

- Filter chips, condition tooltips, remove labels, and filter-editor headings use column display names from the sheet source metadata, falling back to technical names while metadata is unavailable. Saved conditions and value-lookup requests continue using the original column identifiers.

# Responsive chart fitting

- Chart plots fit the width and height allocated by the sheet or dashboard panel, regardless of category count. Category charts must not create a scrollable plot area.
- Category labels thin out as available axis space decreases; all queried data points and exact-value tooltips remain available. Highcharts responsive rules simplify labels, titles, and legends in narrow or short panels.
- Data and SQL views retain their existing independent overflow behavior.
