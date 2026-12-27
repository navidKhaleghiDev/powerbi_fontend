# Dashboard indicators

- Dashboard charts and indicators are distinct resources and use their respective attach and detach endpoints.
- Indicator detail responses contain dashboard membership. Dashboard detail responses list charts, so indicator cards are discovered from indicator details and display their query results and targets.
- A dashboard may contain charts, indicators, or both. Editing must preserve attached indicators unless the user removes them.
- Indicator card sizes are stored in the browser dashboard layout, independently of chart sizes, and remain responsive on narrow screens.
- Indicator cards default to one quarter of a desktop row and can be resized from one to four columns in the builder and saved dashboard.
- Chart filters are saved against the selected charts and are available wherever those charts are used. A shared chart filter applies to the selected charts; indicator cards use a separate data source and are not affected by chart filters.
- Filters created in the dashboard builder target all charts currently in the dashboard.

# Persisted creation layout

- New dashboards send an opaque version-1 `layout` object with four columns and typed chart/indicator IDs, zero-based logical x/y coordinates, and w/h cell spans. Grid rows are 48px with 12px gaps.
- Edited chart copies are resolved before dashboard creation so layout references final resource IDs. Existing attachment endpoints establish membership separately.
- Supported API layouts control saved dashboard placement; unsupported or absent layouts retain legacy browser fallback. Narrow screens stack in saved reading order without rewriting coordinates.
- Layout updates to existing dashboards are outside this create/reopen workflow. A missing layout in the verification response must not be reported as a successful layout save.

# Dashboard grid interactions

- The version-1 dashboard grid uses the installed dnd-kit pointer and keyboard sensors. Native HTML drag/drop is not used in this grid. Dragging starts only from the dedicated handle after a 6px pointer activation threshold.
- Drag preview is temporary: positions snap in grid units and displace colliding widgets, commit on drop, and revert on Escape. Moves always preserve dimensions. Space or Enter picks up and drops a focused handle; arrows move one cell.
- Resize uses a separate pointer-capture handle with an initial layout snapshot, so incremental previews do not accumulate collision shifts. Pointer cancellation restores the snapshot.
- Preview mode disables move/resize controls. Reset packs the current members into the default layout; cancel restores initial positions while retaining current dashboard members.
- Layout movement uses a 260ms transition and respects reduced-motion preferences. Keyboard positioning is immediate. Existing visualization components, data queries and create/read layout persistence are retained.
