# Dashboard catalog responses

- Dashboard catalogs accept `{ count, next, previous, results }` responses and legacy plain arrays. Load every page before returning the dashboard-summary array to list, overview, and sheet consumers.
- Follow `next` query parameters through the registered dashboard endpoint with the same cancellation signal. Invalid summaries, empty continuing pages, repeated pagination links, and failed pages fail the catalog load rather than returning a partial list.

# Dashboard indicators

- Dashboard charts and indicators are distinct resources and use their respective attach and detach endpoints.
- Indicator detail responses contain dashboard membership. Dashboard detail responses list charts, so indicator cards are discovered from indicator details and display their query results and targets.
- A dashboard may contain charts, indicators, or both. Editing must preserve attached indicators unless the user removes them.
- Indicator attachments send `{ layout: [[width, height], [x, y]] }` from the independent four-column KPI grid. Saving refreshes retained attachments. Standalone attach actions retain their order-based fallback; no attachment sends an empty body.
- Indicator card sizes are stored in the browser dashboard layout, independently of chart sizes, and remain responsive on narrow screens.
- The builder and positioned saved previews show an independent KPI grid above the sheet grid. Both support movement and resizing in the builder; KPI positions never consume sheet coordinates. Saved previews remain non-draggable.
- Date filters use calendar popovers with Persian calendar labels in Persian mode and Gregorian labels in English. Complete ordered ranges retain Gregorian `YYYY-MM-DD` dates in API selections; choosing dates outside the opposite endpoint is disabled.
- Preview titles follow the interface direction, including Latin titles in Persian mode.
- Chart filters are saved against the selected charts and are available wherever those charts are used. A shared chart filter applies to the selected charts; indicator cards use a separate data source and are not affected by chart filters.
- The dashboard filter action targets all currently selected charts. A chart-card filter action targets only that selected chart, reusing the same filter form, value controls, and saved-chart filter API. A missing or no-longer-selected chart never falls back to all selected charts. Existing selections for other filters are preserved, and shared filters retain their existing cross-dashboard behavior.
- Chart-scoped filter creation fixes the source to the chart’s saved mart or semantic model and displays its name without a source picker. Columns come only from that source; semantic columns preserve the existing catalog aliases. Missing or failed sources block creation. Dashboard-wide filter creation retains its mart picker and resets the column when the mart changes. The saved-filter payload remains `{ charts, title, column }`.

# Dashboard creation and preview layout

- New dashboard titles start empty and require a trimmed title of at most 100 characters. Opening an existing dashboard restores its saved title as read-only; existing endpoints support membership/layout edits, not dashboard metadata updates.
- The desktop builder places the component library at the reading start (right in Persian, left in English), followed by the resize separator and canvas. Pointer and keyboard resizing follow the library's physical edge. Narrow screens keep the canvas above the library.
- The dashboard title field is at most 366px wide and contracts on narrower screens. Populated chart sections grow with their grid inside the scrollable canvas, preserving the canvas bottom padding after the last row.
- The builder navbar shows a title and Save dashboard action without a descriptive subtitle. The library lists Sheets before Indicators and omits catalog headings and counts. Selected sheet library entries indicate membership and do not show or open an edit action.
- Chart card headers show the chart title, a configured value-axis label or saved description when available, a chart-filter action, and a remove action. Unit labels are never inferred from chart values.
- Library, chart, and KPI loading states reuse the existing shared loading skeleton without modifying its implementation. Empty and error states remain distinct from loading.
- Saved dashboard preview headers show the saved title and description (or a localized preview subtitle), an icon-only back action, outlined Edit action, and a CSV download. Edit opens the existing builder for that dashboard.
- Header downloads use the active displayed chart queries and attached indicator results from the query cache, preserving current chart filters and sorting. Loading, failed, or empty results produce feedback instead of a partial export. No extra data endpoint is assumed.
- The builder uses a version-1 draft layout with four columns and typed chart/indicator IDs, zero-based logical x/y coordinates, and w/h cell spans. Grid rows are 48px with 12px gaps.
- Charts without a saved position default to two of the four columns (half the desktop canvas width), so two new charts fit side by side. Existing saved positions and resized dimensions take precedence; narrow screens continue to stack cards at full width.
- Dashboard creation sends title and description. Every chart and indicator attachment requires a layout. Chart attachments send `{ layout: [[width, height], [x, y]] }` to `/kpis/{dashboardId}/charts/{chartId}/attach/`. The first pair is size; the second pair is the zero-based position from the preview.
- Edited chart copies are resolved before attachment. The attach URL uses the final resource ID; layout coordinates come from the corresponding original preview widget.
- Saved dashboards read each attached chart's `layout` as `[[width, height], [x, y]]` and map it back to the preview's w/h and x/y grid values. Resolving incomplete chart summaries must preserve this dashboard-specific layout over generic chart details. Positioned charts retain their cells while unpositioned members fill remaining space.
- Older chart object layouts, dashboard-level layouts, and browser card sizes remain fallbacks for existing records. Narrow screens stack in saved reading order without rewriting coordinates.
- The builder preview displays the current draft layout directly. Dashboard creation completes after the create and attachment requests succeed, without a follow-up dashboard fetch or a `layout.version` check. API layout storage is not a prerequisite for completing creation.
- Existing dashboard editing restores saved attachment positions and uses the same chart grid, direct dragging, border resizing, and keyboard behavior as creation. Older browser-only card sizes are a fallback when no saved grid exists; one legacy 220px row maps to four grid rows. Saving sends each selected chart’s current layout through its attachment endpoint, including retained charts and copied widgets.

# Dashboard grid interactions

- Builder chart cards do not show chart sorting controls, including while editing item layout. Saved dashboard views retain chart sorting.
- KPI and chart sections each retain their own empty state when that resource has not been selected. Their add actions select and focus the corresponding existing library tab; no placeholder metrics are generated.
- New and existing dashboard charts can be dragged directly from their card surface, with a grab cursor and no layout-edit toggle, dedicated move button, or reset/cancel toolbar.
- A single builder dnd-kit context handles library additions and canvas movement with pointer and keyboard sensors. Native HTML drag/drop is not used. Pointer dragging starts after 6px and excludes buttons, links, inputs, checkboxes, resize controls, and editable content. Resource types can only drop into their own grid. React-grid-layout renders and resizes each grid with its native dragging disabled.
- A focused chart card supports keyboard movement. Touch scrolling and the stacked mobile layout do not initiate chart dragging. Saved dashboard views without layout changes remain non-draggable; KPI cards use their own editable grid.
- Drag preview is temporary: positions snap in grid units and displace colliding widgets, commit on drop, and revert on Escape. Moves always preserve dimensions. Space or Enter picks up and drops a focused handle; arrows move one cell.
- Chart edges and corners expose directional resize cursors and resize in the corresponding direction. Resizing keeps the opposite edge anchored, respects grid boundaries and minimum dimensions, and handles physical left/right correctly in both RTL and LTR. Pointer capture uses an initial layout snapshot so incremental previews do not accumulate collision shifts; Escape or pointer cancellation restores that snapshot. One corner remains keyboard-focusable for arrow-key resizing. Touch and stacked mobile layouts retain their reading layout without border resizing.
- Layout movement uses a 260ms transition and respects reduced-motion preferences. Existing visualization components, data queries and attachment payloads are retained.
- The builder form owns title, membership, separate layouts, filters, and widget edits. Search, library checkboxes, tabs, drawers, and sidebar sizing are temporary UI state. Editing waits for complete dashboard and indicator membership data and initializes the form once; background refetches never reset the draft.
- Each library tab loads its complete catalog, shares the same item presentation, and supports individual addition and checkbox-based Add selected. Selection survives tab/search changes. Added members are excluded from bulk addition, and membership is deduplicated. Local title search normalizes case, whitespace, Arabic/Persian letter variants, and diacritics, and matches every search token.
- Saving freezes a validated draft and retains confirmed dashboard creation, chart copies, copied filters, attachments, and detachments in the component session. Explicit retries resume that snapshot without repeating confirmed operations; automatic mutation retries are disabled. Lost responses still require backend idempotency support.
- Separate version-1 sheet/KPI layouts are stored in the browser dashboard draft as fallback geometry. Server attachment positions take precedence when available; legacy browser card sizes remain a fallback. Copied chart IDs are remapped before storing sheet positions.

# Filter management API boundary

- The development OpenAPI schema currently exposes only filter creation and value lookup. Editing or deleting persisted filter definitions requires documented backend endpoints; do not simulate these operations by clearing a selected value or removing a filter only from client state.

# Financial dashboard templates

- `/reports/financial` provides 15 financial dashboard templates and 160 localized widget definitions from the financial reporting requirements. Templates are definitions, not live dashboards or generated sample data.
- Users explicitly select a semantic model, measure fields, aggregation and category/series fields. Changing the source resets the mapping form. Only selected widgets are validated and saved. Numeric aggregations require numeric columns; count and distinct count may use other field types.
- Previews query the existing semantic-model endpoint; failures block initial creation. Empty results remain empty. A card is an ordinary number chart so the same persisted chart filters apply to cards and other visualizations.
- Comparisons require prepared measures and a period or actual/budget series dimension. The frontend does not infer account mappings, calculate aging buckets, allocate overhead, predict future values, detect anomalies or reconcile accounts. Balances and ratios must be prepared at the correct reporting grain.
- Financial tables use the existing grouped chart query and its 100-group limit; they are not document drill-through or full financial-statement engines.
- Creation uses the existing dashboard, semantic-chart, chart-attachment and chart-filter APIs. Each attachment includes its four-column layout. Optional date and organization filter definitions target every created chart; users select filter values in the saved dashboard.
- The save operation retains confirmed dashboard, chart, attachment and filter checkpoints in the current component session. Editing is locked after creation starts, and explicit retries resume the same draft. No automatic mutation retry, fabricated backend capability or rollback of confirmed resources is used. Network responses lost after a successful server write still require backend idempotency support.
- Saved resources remain standard dashboards and sheets editable through the existing builder. Backend authorization remains authoritative. No new backend service or endpoint is introduced.
- On small screens the financial workspace uses the full viewport width without the desktop sidebar and navbar. The catalog has no back-to-dashboards link; template setup retains its back-to-templates link.
- The catalog header and search field stay outside the independently scrollable, keyboard-focusable template list. Template setup retains its normal page scrolling. Each card uses a plain configuration link without button padding, background or a trailing icon.
