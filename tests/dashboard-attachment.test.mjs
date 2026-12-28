import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as zod from 'zod';

function compile(relativePath) {
  return ts.transpileModule(readFileSync(new URL(relativePath, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

const layout = {};
runInNewContext(compile('../src/features/dashboards/lib/dashboard-layout.ts'), {
  exports: layout,
  require: () => zod,
});
const endpointExports = {};
runInNewContext(compile('../src/shared/network/endpoints.ts'), { exports: endpointExports });
const compiledApi = compile('../src/features/kpis/api/kpi-api.ts');

function loadApi(http) {
  const exports = {};
  const imports = {
    '@tanstack/react-query': {},
    '@/features/dashboards/lib/dashboard-layout': layout,
    '@/shared/network/endpoints': endpointExports,
    '@/shared/network/http/http': { http },
    './query-keys': {},
  };
  runInNewContext(compiledApi, {
    exports,
    require: (specifier) => {
      assert.ok(Object.hasOwn(imports, specifier), `Unexpected import: ${specifier}`);
      return imports[specifier];
    },
  });
  return exports;
}

test('chart attachment sends size first and coordinates second in its layout array', async () => {
  const requests = [];
  const api = loadApi({
    post: async (url, body) => {
      requests.push({ url, body: body && structuredClone(body) });
      return { id: 40 };
    },
  });
  const position = { x: 1, y: 9, w: 3, h: 7 };
  await api.attachKpiChart(39, 40, position);
  assert.deepEqual(requests, [
    {
      url: '/kpis/39/charts/40/attach/',
      body: {
        layout: [
          [3, 7],
          [1, 9],
        ],
      },
    },
  ]);
});

test('chart attachment derives a free position when legacy callers omit a layout', async () => {
  const requests = [];
  const api = loadApi({
    get: async () => ({
      id: 39,
      charts: [
        {
          id: 7,
          title: 'Existing',
          chart_filters: [],
          dimensions: [],
          table_name: 'sales',
          aggregation: 'sum',
          layout: [
            [4, 4],
            [0, 0],
          ],
        },
      ],
    }),
    post: async (_url, body) => requests.push(structuredClone(body)),
  });
  await api.attachKpiChart(39, 40);
  assert.deepEqual(requests, [
    {
      layout: [
        [2, 4],
        [0, 4],
      ],
    },
  ]);
});

function loadIndicatorApi(http, getDashboard = async () => ({ indicators: [] })) {
  const exports = {};
  const imports = {
    '@tanstack/react-query': {},
    '@/shared/network/endpoints': endpointExports,
    '@/shared/network/http/http': { http },
    '@/features/dashboards/lib/dashboard-layout': layout,
    './kpi-api': { getKpiDashboard: getDashboard },
    './query-keys': {},
  };
  runInNewContext(compile('../src/features/kpis/api/indicator-api.ts'), {
    exports,
    require: (name) => {
      assert.ok(Object.hasOwn(imports, name), name);
      return imports[name];
    },
  });
  return exports;
}

test('indicator attachment always sends size and position with no extra fetch for explicit layouts', async () => {
  const requests = [];
  const api = loadIndicatorApi(
    { post: async (url, body) => requests.push({ url, body: structuredClone(body) }) },
    () => {
      throw new Error('Unexpected dashboard lookup');
    },
  );
  await api.attachIndicator(39, 8, { x: 2, y: 1, w: 1, h: 1 });
  assert.deepEqual(requests, [
    {
      url: '/kpis/39/indicators/8/attach/',
      body: {
        layout: [
          [1, 1],
          [2, 1],
        ],
      },
    },
  ]);
});

test('standalone indicator attachments append to the current KPI order', async () => {
  const requests = [];
  const api = loadIndicatorApi(
    { post: async (_url, body) => requests.push(structuredClone(body)) },
    async () => ({ indicators: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] }),
  );
  await api.attachIndicator(39, 8);
  assert.deepEqual(requests, [
    {
      layout: [
        [1, 1],
        [0, 1],
      ],
    },
  ]);
});

test('resolving chart details retains the dashboard attachment layout and filters', async () => {
  const position = [
    [3, 7],
    [1, 9],
  ];
  const filters = [{ id: 7, title: 'Customer', column: 'customer', filter_type: 'text' }];
  const requests = [];
  const api = loadApi({
    get: async (url) => {
      requests.push(url);
      if (url === '/kpis/dashboards/39/') {
        return {
          id: 39,
          title: 'Dashboard',
          description: '',
          charts: [{ id: 40, title: 'Sales', layout: position, chart_filter: filters }],
        };
      }
      assert.equal(url, '/kpis/charts/40/');
      return {
        chart: {
          id: 40,
          title: 'Sales',
          table_name: 'sales',
          dimensions: [],
          aggregation: 'sum',
          layout: {},
        },
        query: { success: true, x: [], y: [] },
      };
    },
  });
  const dashboard = await api.getKpiDashboard(39);
  assert.deepEqual(requests, ['/kpis/dashboards/39/', '/kpis/charts/40/']);
  assert.deepEqual(dashboard.charts[0].layout, position);
  assert.deepEqual(dashboard.charts[0].chart_filters, filters);
});
