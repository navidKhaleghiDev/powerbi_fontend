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
const { Http } = await server.ssrLoadModule('/src/shared/network/http/api.ts');
const { axiosClient } = await server.ssrLoadModule('/src/shared/network/http/http.ts');
const { saveBlob, parseDownloadFilename } = await server.ssrLoadModule(
  '/src/shared/network/utils/save-blob.ts',
);
const { TOKEN_CONFIG } = await server.ssrLoadModule('/src/shared/network/config.ts');
const originalAdapter = axiosClient.defaults.adapter;
const tokens = new Map();
globalThis.localStorage = {
  getItem: (key) => tokens.get(key) ?? null,
  setItem: (key, value) => tokens.set(key, value),
  removeItem: (key) => tokens.delete(key),
};
globalThis.window = { dispatchEvent() {} };
globalThis.document = { documentElement: { lang: 'en' } };

after(async () => {
  axiosClient.defaults.adapter = originalAdapter;
  await server.close();
});
before(() => {
  tokens.clear();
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
  axiosClient.defaults.adapter = async (config) => {
    seen.push(config);
    if (config.signal?.aborted)
      throw Object.assign(new Error('cancelled'), { code: 'ERR_CANCELED', __CANCEL__: true });
    return reply(config, 200, { ok: true });
  };
  const http = new Http();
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
  axiosClient.defaults.adapter = async (config) => {
    if (config.url === '/token/refresh/') {
      refreshes++;
      await new Promise((resolve) => setImmediate(resolve));
      return reply(config, 200, JSON.stringify({ access: 'new' }));
    }
    return reply(config, config.headers.get('Authorization') === 'Bearer new' ? 200 : 401, {
      ok: true,
    });
  };
  const http = new Http();
  const result = await Promise.all([http.get('/a/'), http.get('/b/')]);
  assert.deepEqual(result, [{ ok: true }, { ok: true }]);
  assert.equal(refreshes, 1);
  assert.equal(tokens.get(TOKEN_CONFIG.accessTokenKey), 'new');
});

test('upload, download, progress callbacks, and blob errors', async () => {
  const seen = [];
  axiosClient.defaults.adapter = async (config) => {
    seen.push(config);
    if (config.url === '/bad/')
      return reply(
        config,
        400,
        new Blob([JSON.stringify({ detail: 'Bad file', code: 'INVALID_FILE' })]),
      );
    return reply(config, 200, config.responseType === 'blob' ? new Blob(['file']) : { ok: true });
  };
  const http = new Http();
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
  axiosClient.defaults.adapter = async (config) => {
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
  const http = new Http();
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
  axiosClient.defaults.adapter = async (config) => reply(config, 200, new ArrayBuffer(3));
  const http = new Http();
  const response = await http.getResponse('/binary/', { responseType: 'arraybuffer' });
  assert.equal(response.data.byteLength, 3);
  axiosClient.defaults.adapter = async () => {
    throw new AxiosError('timeout', 'ECONNABORTED');
  };
  await assert.rejects(http.get('/slow/', { timeout: 1000 }), { message: 'Request timed out' });
});

test('a retried 401 stops after one retry and clears stale tokens', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let protectedCalls = 0;
  axiosClient.defaults.adapter = async (config) => {
    if (config.url === '/token/refresh/')
      return reply(config, 200, JSON.stringify({ access: 'new' }));
    protectedCalls++;
    return reply(config, 401, { detail: 'Still unauthorized' });
  };
  await assert.rejects(new Http().get('/private/'), { status: 401 });
  assert.equal(protectedCalls, 2);
  assert.equal(tokens.get(TOKEN_CONFIG.accessTokenKey), undefined);
});

test('public login request uses shared transport without refresh', async () => {
  tokens.set(TOKEN_CONFIG.accessTokenKey, 'old');
  tokens.set(TOKEN_CONFIG.refreshTokenKey, 'refresh');
  let refreshes = 0;
  axiosClient.defaults.adapter = async (config) => {
    if (config.url === '/token/refresh/') refreshes++;
    return reply(config, 401, JSON.stringify({ detail: 'Invalid credentials' }));
  };
  const response = await new Http().requestRaw('/login/', { method: 'POST', body: '{}' });
  assert.equal(response.status, 401);
  assert.equal(refreshes, 0);
});

test('JSON methods reject malformed JSON while raw text responses remain available', async () => {
  axiosClient.defaults.adapter = async (config) => reply(config, 200, '{broken');
  const http = new Http();
  await assert.rejects(http.get('/broken/'), {
    message: 'The server returned an invalid JSON response',
  });
  const response = await http.getResponse('/broken/', { responseType: 'text' });
  assert.equal(response.data, '{broken');
});
