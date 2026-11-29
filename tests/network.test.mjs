import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { AxiosError } from 'axios';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({
  configFile: false,
  root,
  resolve: { alias: { '@': resolve(root, 'src') } },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
const { Http } = await server.ssrLoadModule('/src/shared/network/http/http.ts');
const { saveBlob, parseDownloadFilename } = await server.ssrLoadModule(
  '/src/shared/network/utils/save-blob.ts',
);
const { TOKEN_CONFIG } = await server.ssrLoadModule('/src/shared/network/config.ts');
let mockAdapter = async () => {
  throw new Error('No adapter configured');
};
const createHttp = () => new Http({ adapter: (config) => mockAdapter(config) });
const tokens = new Map();
const legacyStorage = new Map();
const cookieWrites = [];
globalThis.localStorage = {
  getItem: (key) => legacyStorage.get(key) ?? null,
  setItem: (key, value) => legacyStorage.set(key, value),
  removeItem: (key) => legacyStorage.delete(key),
};
globalThis.window = { dispatchEvent() {} };
globalThis.document = { documentElement: { lang: 'en' } };
Object.defineProperty(globalThis.document, 'cookie', {
  get: () =>
    [...tokens]
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('; '),
  set: (cookie) => {
    cookieWrites.push(cookie);
    const [pair] = cookie.split(';');
    const separator = pair.indexOf('=');
    const key = decodeURIComponent(pair.slice(0, separator));
    const value = decodeURIComponent(pair.slice(separator + 1));
    if (cookie.includes('Max-Age=0')) tokens.delete(key);
    else tokens.set(key, value);
  },
});

after(async () => {
  await server.close();
});
before(() => {
  tokens.clear();
  legacyStorage.clear();
  cookieWrites.length = 0;
});

const reply = (config, status, data, headers = {}) => ({
  config,
  status,
  statusText: '',
  data,
  headers,
});

test('HTTP methods, auth header, custom headers, and cancellation', async () => {
  const seen = [];
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'access');
  mockAdapter = async (config) => {
    seen.push(config);
    if (config.signal?.aborted)
      throw Object.assign(new Error('cancelled'), { code: 'ERR_CANCELED', __CANCEL__: true });
    return reply(config, 200, { ok: true });
  };
  const http = createHttp();
  await http.get('/items/', { headers: { 'X-Test': 'yes' } });
  await http.post('/items/', { name: 'a' });
  await http.put('/items/', { name: 'b' });
  await http.patch('/items/', { name: 'c' });
  await http.delete('/items/');
  assert.deepEqual(
    seen.map((item) => item.method?.toUpperCase()),
    ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  );
  assert.equal(seen[0].headers.get('Authorization'), 'Bearer access');
  assert.equal(seen[0].headers.get('X-Test'), 'yes');
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(http.get('/items/', { signal: controller.signal }), { name: 'AbortError' });
});

test('concurrent 401s share refresh and retry with rotated token', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let refreshes = 0;
  mockAdapter = async (config) => {
    if (config.url === '/token/refresh/') {
      refreshes++;
      await new Promise((resolve) => setImmediate(resolve));
      return reply(config, 200, JSON.stringify({ access: 'new' }));
    }
    return reply(config, config.headers.get('Authorization') === 'Bearer new' ? 200 : 401, {
      ok: true,
    });
  };
  const http = createHttp();
  const result = await Promise.all([http.get('/a/'), http.get('/b/')]);
  assert.deepEqual(result, [{ ok: true }, { ok: true }]);
  assert.equal(refreshes, 1);
  assert.equal(tokens.get(TOKEN_CONFIG.accessTokenKey), 'new');
});

test('upload, download, progress callbacks, and blob errors', async () => {
  const seen = [];
  mockAdapter = async (config) => {
    seen.push(config);
    if (config.url === '/bad/')
      return reply(
        config,
        400,
        new Blob([JSON.stringify({ detail: 'Bad file', code: 'INVALID_FILE' })]),
      );
    return reply(config, 200, config.responseType === 'blob' ? new Blob(['file']) : { ok: true });
  };
  const http = createHttp();
  const form = new FormData();
  form.append('file', new Blob(['a']), 'a.txt');
  form.append('file', new Blob(['b']), 'b.txt');
  form.append('category', 'docs');
  const onUploadProgress = () => {};
  const onDownloadProgress = () => {};
  assert.deepEqual(await http.upload('/upload/', form, { onUploadProgress }), { ok: true });
  assert.equal(seen[0].data, form);
  assert.equal(seen[0].onUploadProgress, onUploadProgress);
  assert.notEqual(seen[0].headers.getContentType(), 'multipart/form-data');
  assert.equal((await http.download('/download/', { onDownloadProgress })).size, 4);
  assert.equal(seen[1].onDownloadProgress, onDownloadProgress);
  await assert.rejects(http.download('/bad/'), {
    message: 'Bad file',
    status: 400,
    code: 'INVALID_FILE',
  });
});

test('filename parsing and object URL cleanup', () => {
  assert.equal(
    parseDownloadFilename(
      "attachment; filename*=UTF-8''%D9%81%D8%A7%DB%8C%D9%84.pdf",
      'fallback.pdf',
    ),
    'فایل.pdf',
  );
  assert.equal(parseDownloadFilename(null, 'fallback.pdf'), 'fallback.pdf');
  let revoked = false;
  globalThis.URL.createObjectURL = () => 'blob:test';
  globalThis.URL.revokeObjectURL = () => {
    revoked = true;
  };
  const anchor = { style: {}, click() {}, remove() {} };
  globalThis.document.createElement = () => anchor;
  globalThis.document.body = { append() {} };
  saveBlob(new Blob(['a']), '../test.pdf');
  assert.equal(anchor.download, '.._test.pdf');
  assert.equal(revoked, true);
});

test('skipAuthRefresh avoids refresh and failed refresh resets for a later request', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let refreshes = 0;
  mockAdapter = async (config) => {
    if (config.url === '/token/refresh/') {
      refreshes++;
      return reply(
        config,
        refreshes === 1 ? 500 : 200,
        refreshes === 1 ? '{}' : JSON.stringify({ access: 'new' }),
      );
    }
    return reply(config, config.headers.get('Authorization') === 'Bearer new' ? 200 : 401, {
      detail: 'Unauthorized',
    });
  };
  const http = createHttp();
  await assert.rejects(http.get('/private/', { skipAuthRefresh: true }), { status: 401 });
  assert.equal(refreshes, 0);
  await assert.rejects(Promise.all([http.get('/private/'), http.get('/private/')]), {
    status: 500,
  });
  assert.equal(refreshes, 1);
  await http.get('/private/');
  assert.equal(refreshes, 2);
});

test('binary response and timeout normalization', async () => {
  mockAdapter = async (config) => reply(config, 200, new ArrayBuffer(3));
  const http = createHttp();
  const response = await http.getResponse('/binary/', { responseType: 'arraybuffer' });
  assert.equal(response.data.byteLength, 3);
  mockAdapter = async () => {
    throw new AxiosError('timeout', 'ECONNABORTED');
  };
  await assert.rejects(http.get('/slow/', { timeout: 1000 }), { message: 'Request timed out' });
});

test('a retried 401 stops after one retry and clears stale tokens', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let protectedCalls = 0;
  mockAdapter = async (config) => {
    if (config.url === '/token/refresh/')
      return reply(config, 200, JSON.stringify({ access: 'new' }));
    protectedCalls++;
    return reply(config, 401, { detail: 'Still unauthorized' });
  };
  await assert.rejects(createHttp().get('/private/'), { status: 401 });
  assert.equal(protectedCalls, 2);
  assert.equal(tokens.get(TOKEN_CONFIG.accessTokenKey), undefined);
});

test('public login request uses shared transport without refresh', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let refreshes = 0;
  let loginAuthorization;
  mockAdapter = async (config) => {
    if (config.url === '/token/refresh/') refreshes++;
    if (config.url === '/login/') loginAuthorization = config.headers.get('Authorization');
    return reply(config, 401, JSON.stringify({ detail: 'Invalid credentials' }));
  };
  const response = await createHttp().requestRaw('/login/', { method: 'POST', body: '{}' });
  assert.equal(response.status, 401);
  assert.equal(refreshes, 0);
  assert.equal(loginAuthorization, undefined);
});

test('Fetch response adapter uses the shared auth interceptors', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let refreshes = 0;
  mockAdapter = async (config) => {
    if (config.url === '/token/refresh/') {
      refreshes++;
      assert.equal(config.headers.get('Authorization'), undefined);
      return reply(config, 200, JSON.stringify({ access: 'new' }));
    }
    return reply(
      config,
      config.headers.get('Authorization') === 'Bearer new' ? 200 : 401,
      JSON.stringify({ ok: true }),
    );
  };
  const response = await createHttp().request('/private/');
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(refreshes, 1);
});

test('JSON methods reject malformed JSON while raw text responses remain available', async () => {
  mockAdapter = async (config) => reply(config, 200, '{broken');
  const http = createHttp();
  await assert.rejects(http.get('/broken/'), {
    message: 'The server returned an invalid JSON response',
  });
  const response = await http.getResponse('/broken/', { responseType: 'text' });
  assert.equal(response.data, '{broken');
});

test('each Http instance owns its adapter without injecting locale headers', async () => {
  const first = new Http({ adapter: async (config) => reply(config, 200, { source: 'first' }) });
  const second = new Http({ adapter: async (config) => reply(config, 200, { source: 'second' }) });
  const firstResponse = await first.getResponse('/source/');
  const secondResponse = await second.getResponse('/source/');
  assert.equal(firstResponse.data.source, 'first');
  assert.equal(secondResponse.data.source, 'second');
  assert.equal(firstResponse.config.headers.get('Accept-Language'), undefined);
  assert.equal(secondResponse.config.headers.get('Content-Language'), undefined);
});

test('Http token methods delegate to the auth session', () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'access');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  const http = createHttp();
  assert.equal(http.readAccessToken(), 'access');
  http.removeAuthTokens();
  assert.equal(http.readAccessToken(), null);
  assert.equal(tokens.get(TOKEN_CONFIG.refreshTokenKey), undefined);
});

test('login tokens use cookies and remove old localStorage secrets', async () => {
  const { saveTokens, getRefreshToken } = await server.ssrLoadModule(
    '/src/features/auth/api/auth-session.ts',
  );
  legacyStorage.set('control-center.access-token', 'old');
  saveTokens({ access: 'a.b+c', refresh: 'r=1' });
  assert.equal(tokens.get(TOKEN_CONFIG.accessTokenKey), 'a.b+c');
  assert.equal(getRefreshToken(), 'r=1');
  assert.equal(legacyStorage.has('control-center.access-token'), false);
  assert.ok(cookieWrites.every((write) => write.includes('Path=/; SameSite=Strict')));
});
