# Chart query ordering

- Chart queries can order grouped results by aggregate value: `asc` (the API default) or `desc`.
- The API applies ordering before the group limit. Equal values are ordered by dimension, with nulls last.
- Ordering is request-scoped and is not saved with the chart. Saved-chart retrieval sends `order_direction` as a query parameter; mart and semantic-model previews send it in the request body.
- Saved-chart filter selections and ordering must be sent together when both are active.
- The sort control is shown for bar, line, and area charts, including horizontal bars and spline lines. It is hidden for other visual types.
- Line and area charts support multiple dimensions: the first dimension forms the category axis and each combination of subsequent dimensions forms a separate series. Missing category and series combinations remain gaps.

# Chart shelf placement

- Chart creation and updates include the row and column shelf field names and the transpose setting in the existing chart `info` metadata. Dimension, measure, aggregation, and filter query fields retain their existing meaning.
- Saved charts restore the transpose setting from metadata. Charts saved before this setting existed retain the default orientation.
