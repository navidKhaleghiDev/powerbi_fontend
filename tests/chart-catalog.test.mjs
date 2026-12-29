import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function loadModule(path, imports = {}) {
  const exports = {};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(source, {
    exports,
    URL,
    require: (name) => {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
      return imports[name];
    },
  });
  return exports;
}

const endpoints = loadModule('../src/shared/network/endpoints.ts');

function loadApi(get) {
  return loadModule('../src/features/kpis/api/kpi-api.ts', {
    '@tanstack/react-query': {},
    '@/features/dashboards/lib/dashboard-layout': {},
    '@/shared/network/endpoints': endpoints,
    '@/shared/network/http/http': { http: { get } },
    './query-keys': {},
  });
}

const chart = { id: 7, title: 'Revenue', description: null, dashboards: [2] };

test('chart catalogs support arrays and results envelopes, including empty results', async () => {
  const controller = new AbortController();
  for (const response of [
    [chart],
    { count: 1, results: [chart], next: null },
    [],
    { results: [] },
  ]) {
    const api = loadApi(async (endpoint, options) => {
      assert.equal(endpoint, endpoints.API_KPIS_CHARTS);
      assert.equal(options.signal, controller.signal);
      return response;
    });
    const charts = await api.listKpiCharts(controller.signal);
    assert.ok(Array.isArray(charts));
    assert.deepEqual(
      structuredClone(charts),
      Array.isArray(response) ? response : response.results,
    );
    assert.doesNotThrow(() => charts.filter(({ title }) => title.includes('Revenue')));
  }
});

test('invalid chart catalogs become query errors instead of render crashes or empty lists', async () => {
  for (const response of [null, {}, { results: {} }, [null], [{ ...chart, title: null }]]) {
    const api = loadApi(async () => response);
    await assert.rejects(api.listKpiCharts(), /charts response has an unexpected format/);
  }
});

test('builder catalog normalizes an existing cached envelope through its query selector', () => {
  const api = loadApi(async () => [chart]);
  const builder = loadModule('../src/features/dashboards/api/dashboard-builder-api.ts', {
    '@tanstack/react-query': { useQuery: (options) => options },
    '@tanstack/react-router': {},
    react: {},
    'use-intl': {},
    '@/app/query-client': {},
    '@/features/kpis/api/indicator-api': {},
    '@/features/kpis/api/kpi-api': api,
    '@/features/kpis/api/query-keys': { KEY_KPI_CHARTS: ['kpi-charts'] },
    './dashboard-api': {},
    './dashboard-builder-persistence': {},
    '../lib/dashboard-layout': {},
    '../lib/local-workbook': {},
    '../lib/workbook-storage': {},
  });
  const query = builder.useGetBuilderCatalog();
  const charts = query.select({ results: [chart] });
  assert.deepEqual(charts, [chart]);
  assert.equal(charts.filter(({ title }) => title.includes('Revenue')).length, 1);
});

const dashboard = { id: 2, title: 'Sales', description: '', charts: [7] };

for (const [resource, item, loader, endpoint] of [
  ['charts', chart, 'listKpiCharts', endpoints.API_KPIS_CHARTS],
  ['dashboards', dashboard, 'listKpiDashboards', endpoints.API_KPIS_DASHBOARDS],
]) {
  test(`${resource} catalogs load every page using next query parameters and the same signal`, async () => {
    const controller = new AbortController();
    const requests = [];
    const second = { ...item, id: 12 };
    const third = { ...item, id: 13 };
    const pages = [
      {
        count: 3,
        next: `https://bi-dev.npd-co.com/api${endpoint}?limit=1&offset=1`,
        previous: null,
        results: [item],
      },
      {
        count: 3,
        next: '?page=3',
        previous: '?page=1',
        results: [second],
      },
      { count: 3, next: null, previous: '?page=2', results: [third] },
    ];
    const api = loadApi(async (url, options) => {
      assert.equal(url, endpoint);
      assert.equal(options.signal, controller.signal);
      requests.push(structuredClone(options.params));
      assert.ok(pages.length, 'Should stop at the last page');
      return pages.shift();
    });
    assert.deepEqual(structuredClone(await api[loader](controller.signal)), [item, second, third]);
    assert.deepEqual(requests, [undefined, { limit: '1', offset: '1' }, { page: '3' }]);
  });

  test(`${resource} catalogs reject failed later pages instead of returning partial data`, async () => {
    let requests = 0;
    const failure = new Error('Second page failed');
    const api = loadApi(async () => {
      if (requests++ === 0) return { count: 2, next: '?page=2', results: [item] };
      throw failure;
    });
    await assert.rejects(api[loader](), (error) => error === failure);
    assert.equal(requests, 2);
  });

  test(`${resource} catalogs reject repeated links and empty continuing pages`, async () => {
    for (const results of [[item], []]) {
      let requests = 0;
      const api = loadApi(async () => {
        assert.ok(++requests <= 2, 'Should detect pagination that cannot advance');
        return { count: 3, next: '?page=2', results };
      });
      await assert.rejects(api[loader](), /Invalid catalog pagination/);
    }
  });
}

test('dashboard catalogs support legacy arrays, empty results, and validated summaries', async () => {
  for (const response of [[dashboard], { count: 0, next: null, previous: null, results: [] }]) {
    const api = loadApi(async () => response);
    assert.deepEqual(
      structuredClone(await api.listKpiDashboards()),
      Array.isArray(response) ? response : response.results,
    );
  }
  for (const response of [null, {}, { results: {} }, [{ ...dashboard, charts: [{}] }]]) {
    const api = loadApi(async () => response);
    await assert.rejects(api.listKpiDashboards(), /dashboards response has an unexpected format/);
  }
});

test('dashboard query uses the paginated loader and normalizes cached envelopes', async () => {
  const api = loadApi(async () => ({ count: 1, next: null, results: [dashboard] }));
  const queries = loadModule('../src/features/dashboards/api/dashboard-api.ts', {
    '@tanstack/react-query': { useQuery: (options) => options },
    '@/app/query-client': {},
    '@/features/kpis/api/kpi-api': api,
    '@/shared/network/endpoints': endpoints,
    '@/shared/network/http/http': {},
  });
  const query = queries.useGetDashboards();
  assert.deepEqual(structuredClone(await query.queryFn({})), [dashboard]);
  assert.deepEqual(query.select({ count: 1, next: null, results: [dashboard] }), [dashboard]);
});
