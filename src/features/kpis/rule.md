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

- Creation has three steps: Details, source and measure; Settings; Preview. Name and description share the first screen with the source and measure controls. The former `/kpi/new/data` route redirects to `/kpi/new` for compatibility.
- The first step validates the name together with the active source and measure method. Date settings, targets, and filters are validated before entering Preview with the full draft resolver. Hidden inactive calculation fields never block progression; a second field is required only for a standard sum calculation with an operator.
- Continue and native form submission share the same validation flow. Repeated transitions are blocked while validation or navigation is pending. Full-draft validation returns users to the combined first step for name or active source/measure errors, rather than leaving errors on a hidden step.

- New indicators use a semantic model as their source. The measure-method tabs appear above the indicator details and source controls.

- The standard measure section in indicator creation shows the measure selector without calculation operator buttons or a second-field selector. The API contract retains optional calculation fields for existing indicators.

- In the first step, the name and semantic source share the first row, the active measure method and aggregation share the second row, and the full-width description textarea follows on the third row. Fields stack on narrow screens.

- Indicator stepper buttons support direct navigation. Returning to earlier steps preserves the draft; entering Settings validates first-step fields, and entering Preview validates the complete draft. Invalid fields open the relevant step. Step navigation is blocked during validation or creation. Name validation keeps the invalid field styling and accessible error announcement without visible inline error text.

- In custom-measure mode, aggregation precedes a full-width searchable combobox. Its options show radio-style selection indicators; selecting a measure retrieves its details and selects it only when it matches the current source. No separate detail panel or confirmation button is shown. The dropdown includes the create-measure action, including when there are no saved measures, and retains server pagination.

- Indicator creation footers show only Cancel and the primary Continue/Create action. Earlier steps are reached through the clickable stepper. Preview calculates automatically and does not show a manual refresh button.

- KPI-list Details actions open only the calculation preview in a modal while keeping the list URL and scroll position. The modal hides its visible title, description, source metadata, editing form, and dashboard actions while retaining a screen-reader title. Direct indicator detail URLs retain their full details and actions through the same feature component.
