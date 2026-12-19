# Dashboard indicators

- Dashboard charts and indicators are distinct resources and use their respective attach and detach endpoints.
- Indicator detail responses contain dashboard membership. Dashboard detail responses list charts, so indicator cards are discovered from indicator details and display their query results and targets.
- A dashboard may contain charts, indicators, or both. Editing must preserve attached indicators unless the user removes them.
- Indicator card sizes are stored in the browser dashboard layout, independently of chart sizes, and remain responsive on narrow screens.
- Indicator cards default to one quarter of a desktop row and can be resized from one to four columns in the builder and saved dashboard.
