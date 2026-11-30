# Networking layer

The frontend uses the shared Axios instance in `src/shared/network/http/http.ts` for all backend requests. API paths are exported from `src/shared/network/endpoints.ts`; the base URL and shared defaults are in `src/shared/network/config.ts`.

Feature API modules call the typed `http.get`, `post`, `put`, `patch`, and `delete` methods. These methods return parsed response data. `http.getResponse` is available when a caller needs response status or headers. `upload` and `download` support progress and cancellation. The shared response interceptor turns non-2xx responses into `ApiRequestError` values with status and backend details.

The request interceptor reads the current access token from the session cookie and adds it as a bearer token when the request has no Authorization header. The response interceptor retries eligible 401 responses after a single-flight token refresh. Login and refresh responses do not trigger another refresh. A request can set `skipAuthRefresh` when needed. Login, refresh, and feature requests use the same typed methods and error handling.

Access and refresh tokens are stored in browser cookies under the configured keys, with `Path=/`, `SameSite=Strict`, and `Secure` on HTTPS. The cookies are readable by JavaScript; HttpOnly cookies would require backend support and a separate migration. Old localStorage token keys are removed and never used for authentication.
