# Power BI Control Center

This is an independent Power BI/Data Platform project, not the CRM. Read the colocated rule.md files before changing domain behavior. Keep TypeScript strict, named component exports, use-intl English/Persian parity, and TanStack Query for server state. Preserve the extracted shared loading skeleton without edits. Never represent demo fixtures as live PBRS/SSAS/LDAP integration. This is a frontend-only React/Vite SPA with React Router; do not add Next.js files or backend implementations. Run check-types and build after structural changes.

Use named function declarations for React components, custom hooks, and utility functions (for example, `export function ComponentName() {}`, `export function useSomething() {}`, and `export function formatDate() {}`). Arrow functions are appropriate for callbacks and event handlers. Apply these conventions consistently across the codebase.

Order hooks within each component consistently: React built-in hooks first, third-party library hooks second, and application custom hooks last. Keep all hooks unconditional and at the component's top level.

Name TanStack Query key constants with the `KEY_` prefix and uppercase snake case, for example `KEY_USER_PROFILE`. Reuse the same key constant wherever the query is accessed or invalidated.

Use the application Query Client core in `src/app/query-client.ts` for shared cache operations. Import the provider client and exported `invalidateQueries`, `removeQueries`, `resetQueries`, `prefetchQuery`, or `clearAllCache` helpers instead of creating feature-local clients or calling `useQueryClient` for standard invalidation/removal/reset/prefetch/clear work.

Define frontend API routes as individually exported `API_*` constants or parameterized functions in `src/shared/network/endpoints.ts`. Import them directly from that file. Name each export from its URL path (for example, `API_LOGIN` and `API_DATABASES_TABLES` for `/database/tables/`). Reuse existing route constants and builders for shared prefixes or duplicate URLs; do not create endpoint objects or repeat route literals in feature modules.

Before adding a new frontend API call, define its endpoint in `src/shared/network/endpoints.ts` under the appropriate category. Every feature API action must use the exported endpoint constant or builder instead of constructing its route path locally.

Keep `/api` only in `VITE_API_BASE_URL` (for example, `http://127.0.0.1:8000/api`). Endpoint constants and feature requests begin after that base path; the shared HTTP client joins the base URL and endpoint without inserting another `/api`.

Use the shared `Http` instance in `src/shared/network/http/http.ts` for frontend requests. Feature API modules should call its typed `get`, `post`, `put`, `patch`, and `delete` methods; use `request` or `getResponse` only when status or headers are needed. Keep authorization, locale headers, timeout, error handling, and single-flight token refresh in the shared network layer. Add request methods there when needed, and keep endpoint paths in `endpoints.ts`. Do not create feature-specific HTTP clients or duplicate token refresh logic.

Use the configured Axios instance in `src/shared/network/http/http.ts` as the application's HTTP transport, including public authentication calls. Keep transport configuration and request headers centralized there; feature modules should use the shared `Http` methods instead of importing Axios directly.

Define shared Axios configuration in `API_CONFIG` in `src/shared/network/config.ts`, and have the shared `Http` instance apply it. Add or change network-wide defaults there instead of duplicating configuration in feature modules. Keep request-specific options and dynamic headers in the shared HTTP layer.

// for making the new desgin and archtiruer use the tokens.css and based on them use the tailwind for the project
