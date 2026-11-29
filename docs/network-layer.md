# Networking layer

The frontend uses three distinct outbound integrations. The application backend uses the shared Axios HTTP client. The assistant calls OpenRouter through its feature API adapter. Cube queries use the Cube SDK through the data-platform API adapter. There are no WebSocket requests in the current application; a socket endpoint and connection contract would be needed before adding a socket client.

| Layer                                                                           | Responsibility                                                 |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `shared/network/http/api.ts`                                                    | Stable public facade, shared `http` instance, endpoint exports |
| `shared/network/http/client.ts`                                                 | Typed HTTP methods and request orchestration                   |
| `shared/network/http/api.ts`                                                    | Compatibility wrapper for `apiRequest`                         |
| `shared/network/http/http.ts`                                                   | Configured Axios transport and locale headers                  |
| `shared/network/http/refresh.ts`                                                | Single-flight access-token refresh                             |
| `shared/network/http/legacy-response.ts`                                        | Fetch `Response` compatibility for existing callers            |
| `shared/network/utils/error-body.ts`, `shared/network/utils/normalize-error.ts` | Backend message extraction and error normalization             |
| `shared/network/utils/save-blob.ts`                                             | Browser file download utilities                                |
| `features/assistant/api/openrouter.ts`                                          | OpenRouter request and response handling                       |
| `features/data-platform/api/cube.ts`                                            | Cube SDK client and result handling                            |

The shared `http` instance in `src/shared/network/http/api.ts` uses the Axios transport in `src/shared/network/http/http.ts`. The top-level `network/api.ts` and `network/http.ts` re-export those entries for existing imports. Its `get`, `post`, `put`, `patch`, and `delete` methods return parsed response data. `getResponse` returns the full Axios response when a caller needs headers, status, text, or an ArrayBuffer. `request` and `requestRaw` retain the older Fetch `Response` contract used by existing authentication and API services.

```ts
import { http, parseDownloadFilename, saveBlob } from '@/shared/network/http/api';

const controller = new AbortController();
const users = await http.get<User[]>('/users/', { signal: controller.signal });
const response = await http.getResponse<ArrayBuffer>('/files/binary/', {
  responseType: 'arraybuffer',
  signal: controller.signal,
});

const form = new FormData();
form.append('file', file);
form.append('category', 'documents');
const uploaded = await http.upload<UploadedFile>('/documents/upload/', form, {
  signal: controller.signal,
  onUploadProgress: (event) => {
    const percent = event.total ? Math.round((event.loaded / event.total) * 100) : undefined;
    // Update UI state with percent when available.
  },
});

const download = await http.getResponse<Blob>('/reports/export/', {
  responseType: 'blob',
  onDownloadProgress: (event) => {
    const percent = event.total ? Math.round((event.loaded / event.total) * 100) : undefined;
    // Update UI state with percent when available.
  },
});
const filename = parseDownloadFilename(download.headers['content-disposition'], 'report.pdf');
saveBlob(download.data, filename);
// For callers that only need the binary body:
const blob = await http.download('/reports/export/');
```

`http.upload` and `http.download` use a bounded default timeout of two minutes. Each accepts the usual Axios configuration, including custom headers, `signal`, timeout, and progress callbacks. Cancelled requests reject with an `AbortError`; the shared TanStack Query notification handler ignores them. Backend HTTP errors reject with `ApiRequestError`, including status, message, code when supplied by Axios, and backend details. JSON errors returned as Blobs are parsed before rejection.

Access and refresh tokens remain in localStorage under the existing keys. One refresh promise serves concurrent 401 responses; each request retries at most once. `skipAuthRefresh` suppresses refresh for a request. The login and refresh endpoints do not trigger refresh. The backend authentication contract was not changed. HttpOnly cookies would require backend support and a separate migration. The current project has no impersonation or admin session flow.

Run the mocked networking tests with `node tests/network.test.mjs`. The tests use Node's built-in test runner and Vite's module loader; in restricted sandboxes Vite may log a nonfatal WebSocket bind warning. No real backend is required.
