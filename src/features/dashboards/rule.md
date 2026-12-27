# Dashboard catalog responses

- Dashboard catalogs accept `{ count, next, previous, results }` responses and legacy plain arrays. Load every page before returning the dashboard-summary array to list, overview, and sheet consumers.
- Follow `next` query parameters through the registered dashboard endpoint with the same cancellation signal. Invalid summaries, empty continuing pages, repeated pagination links, and failed pages fail the catalog load rather than returning a partial list.

# Dashboard indicators

- Dashboard charts and indicators are distinct resources and use their respective attach and detach endpoints.
- Indicator detail responses contain dashboard membership. Dashboard detail responses list charts, so indicator cards are discovered from indicator details and display their query results and targets.
- A dashboard may contain charts, indicators, or both. Editing must preserve attached indicators unless the user removes them.
- Indicator card sizes are stored in the browser dashboard layout, independently of chart sizes, and remain responsive on narrow screens.
- Indicator cards default to one quarter of a desktop row and can be resized from one to four columns in the builder and saved dashboard.
- Chart filters are saved against the selected charts and are available wherever those charts are used. A shared chart filter applies to the selected charts; indicator cards use a separate data source and are not affected by chart filters.
- Filters created in the dashboard builder target all charts currently in the dashboard.

# Dashboard creation and preview layout

- Saved dashboard preview headers show the saved title and description (or a localized preview subtitle), an icon-only back action, outlined Edit action, and a CSV download. Edit opens the existing builder for that dashboard.
- Header downloads use the active displayed chart queries and attached indicator results from the query cache, preserving current chart filters and sorting. Loading, failed, or empty results produce feedback instead of a partial export. No extra data endpoint is assumed.
- The builder uses a version-1 draft layout with four columns and typed chart/indicator IDs, zero-based logical x/y coordinates, and w/h cell spans. Grid rows are 48px with 12px gaps.
- Dashboard creation sends title and description. When creating a dashboard, each chart attachment sends `{ layout: [[width, height], [x, y]] }` to `/kpis/{dashboardId}/charts/{chartId}/attach/`. The first pair is size; the second pair is the zero-based position from the preview.
- Edited chart copies are resolved before attachment. The attach URL uses the final resource ID; layout coordinates come from the corresponding original preview widget.
- Saved dashboards read each attached chart's `layout` as `[[width, height], [x, y]]` and map it back to the preview's w/h and x/y grid values. Resolving incomplete chart summaries must preserve this dashboard-specific layout over generic chart details. Positioned charts retain their cells while unpositioned members fill remaining space.
- Older chart object layouts, dashboard-level layouts, and browser card sizes remain fallbacks for existing records. Narrow screens stack in saved reading order without rewriting coordinates.
- The builder preview displays the current draft layout directly. Dashboard creation completes after the create and attachment requests succeed, without a follow-up dashboard fetch or a `layout.version` check. API layout storage is not a prerequisite for completing creation.
- Layout updates to existing dashboards are outside this create/reopen workflow.

# Dashboard grid interactions

- The version-1 dashboard grid uses the installed dnd-kit pointer and keyboard sensors. Native HTML drag/drop is not used in this grid. Dragging starts only from the dedicated handle after a 6px pointer activation threshold.
- Move and resize handles are rendered inside each chart or indicator card beside its existing actions, with no separate control strip outside the card. They retain their keyboard labels and stay hidden in preview mode and on the stacked mobile layout.
- Drag preview is temporary: positions snap in grid units and displace colliding widgets, commit on drop, and revert on Escape. Moves always preserve dimensions. Space or Enter picks up and drops a focused handle; arrows move one cell.
- Resize uses a separate pointer-capture handle with an initial layout snapshot, so incremental previews do not accumulate collision shifts. Pointer cancellation restores the snapshot.
- Preview mode disables move/resize controls. Reset packs the current members into the default layout; cancel restores initial positions while retaining current dashboard members.
- Layout movement uses a 260ms transition and respects reduced-motion preferences. Keyboard positioning is immediate. Existing visualization components, data queries and create/read layout persistence are retained.
