# Indicator measure methods

- KPI/indicator creation supports standard field calculations and saved custom measures. The active method controls validation and the preview/create payload.
- Standard mode sends `measure`, with optional `operator` and `other_field` for sum calculations. Custom mode sends only the integer `custom_measure` ID in place of those fields. Aggregation, date periods, targets, and filters work in both modes.
- Custom measures belong to exactly one saved mart (`mart_name`) or semantic model (`semantic_model`). Lists are filtered by the selected source and use page-number pagination. Arbitrary available tables may be used for standard indicators; the custom measure API validates whether a selected table is a saved mart.
- Changing the source clears the selected custom measure. Switching measure tabs preserves each method's selection without sending inactive values.
- Opening a saved measure retrieves its details. Selection is allowed only when the retrieved measure matches the current source. A newly created measure is selected automatically after a successful server response.
- The custom-measure field picker offers numeric columns only, including supported nullable numeric types; expression validation remains the server’s responsibility.
- Names and expressions are required. Expression syntax and source-column validity are validated by the API; semantic-model expressions retain column aliases.
- Use the documented `/kpis/custom-measures/` list/create and `/kpis/custom-measures/{id}/` detail endpoints through the shared HTTP client and feature query hooks. The API requires an authenticated superuser, consistent with the existing indicator creation permissions.

- Period start and optional comparison choices come from all pages of the indicator date endpoint for the selected granularity. Changing granularity clears both selections; choices display the corresponding Persian calendar period while requests retain Gregorian start dates.

- The final creation step is Preview and calculates the current draft through the indicator preview API automatically. Saved indicator details reuse the same calculation panel with their returned query result.
- Match result periods by date, normalizing Gregorian request dates and Jalali response labels; do not assume response order identifies the current period. Missing, null, blank, or non-finite values are unavailable, never zero.
- Preview target attainment means the current value is at least the configured target. Comparison change is `(current - comparison) / abs(comparison)` and is displayed only for matched numeric values and a nonzero, distinct comparison period. An increase or decrease alone does not imply a favorable outcome.
- The trend displays only returned periods, sorted chronologically. Do not invent six months of history, a currency unit, source-freshness timestamps, or evaluation timestamps. Result receipt time is a client fetch timestamp and must be labeled accordingly. Draft status appears only during creation.

- The source step validates only the active source and measure method. Date settings, targets, and filters are validated before entering Preview with the full draft resolver. Hidden inactive calculation fields never block progression; a second field is required only for a standard sum calculation with an operator.
- Continue and native form submission share the same validation flow. Repeated transitions are blocked while validation or navigation is pending. Full-draft validation returns users to Information for name errors or Source for active source/measure errors, rather than leaving errors on a hidden step.
