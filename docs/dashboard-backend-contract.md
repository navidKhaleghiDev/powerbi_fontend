# Dashboard backend contract (without KPI cards)

The current frontend workbook stores its dashboard in browser localStorage. This is suitable for a personal draft, but cannot share a dashboard or enforce access control. The backend should provide the following authenticated resources before multi-user publishing is enabled.

## Resource

`Dashboard` has `id`, `title`, `description`, `version`, `owner_id`, `created_at`, `updated_at`, `refresh_seconds`, and ordered `cards`. A card has a stable `id`, `type` (`sheet` or `note`), `position` (`x`, `y`), `size` (`w`, `h`), and either a `sheet_id` or note `title` and `text`. The saved Sheet definition must include its source table, dimension, measure, aggregation, chart settings and filters. Validate every referenced table and column against the requesting user's data access.

## Endpoints

| Method | Route                      | Purpose                                                                                                                    |
| ------ | -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/dashboards/`             | List dashboards visible to the caller with `can_view` and `can_edit`.                                                      |
| POST   | `/dashboards/`             | Create a dashboard owned by the caller. Return the complete resource.                                                      |
| GET    | `/dashboards/{id}/`        | Read one dashboard and its cards. Return 403 or 404 when unavailable.                                                      |
| PUT    | `/dashboards/{id}/`        | Save title, cards, layout and refresh settings atomically. Require edit permission and a `version` for conflict detection. |
| DELETE | `/dashboards/{id}/`        | Delete with owner or administrator permission.                                                                             |
| GET    | `/dashboards/{id}/access/` | List members and their `viewer` or `editor` role for authorized managers.                                                  |
| PUT    | `/dashboards/{id}/access/` | Replace or update members and roles. Only owner or administrator.                                                          |

The backend must authorize each request, not trust `can_edit` supplied by the client. A viewer can run the Sheet queries referenced by a dashboard only if their data permissions allow those source tables. Decide whether an inaccessible card is hidden or displayed with a permission message, and return that state per card. Audit changes to layout and sharing. Use an optimistic version or ETag and return 409 on a stale save.

The current `/kpi/dashboards/` response exposes `id`, `title`, `description`, and chart IDs but no access flags or saved layout. Extend its list and detail responses with `can_view`, `can_edit`, and a versioned layout (or supply equivalent endpoints). The frontend currently keeps layout and notes in this browser for each dashboard ID; they cannot be treated as shared, authoritative data until these fields and save routes exist. Return 403 for forbidden reads or writes even if a client shows an edit control.

## Query support

The existing Sheet query endpoint should continue accepting filters for columns present in its source table. For shared filters, the frontend sends an equality or date-range condition only to cards whose source has that column. Return column type metadata so the frontend can offer valid status values and date controls. Query authorization and limits remain server side. Manual and timed refresh simply rerun the queries; no scheduler is required on the backend unless exports or background cache refresh are introduced.

## Migration and acceptance

Provide a one-time import endpoint or let POST accept the local workbook dashboard format so users can move personal drafts into server storage. Verify that viewer edits and unauthorized source queries are rejected, editor saves persist after reload, a stale version yields 409, and a card with no matching shared-filter column is queried without that filter.
