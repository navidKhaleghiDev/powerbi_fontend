import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as zod from 'zod';

function compile(path) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

const layout = {};
runInNewContext(compile('../src/features/dashboards/lib/dashboard-layout.ts'), {
  exports: layout,
  require: (name) => {
    assert.equal(name, 'zod');
    return zod;
  },
});
const queryKeys = {};
runInNewContext(compile('../src/features/kpis/api/query-keys.ts'), { exports: queryKeys });
const source = compile('../src/features/dashboards/api/dashboard-builder-api.ts');
const persistenceSource = compile(
  '../src/features/dashboards/api/dashboard-builder-persistence.ts',
);

function loadBuilder(api = {}, storage = {}) {
  const states = [];
  let cursor = 0;
  const invalidations = [];
  const navigations = [];
  const exports = {};
  const imports = {
    '@tanstack/react-query': { useMutation: (options) => options, useQuery: (options) => options },
    '@tanstack/react-router': {
      useNavigate: () => (destination) => {
        navigations.push(structuredClone(destination));
      },
    },
    react: {
      useRef: (initial) => {
        const index = cursor++;
        if (!(index in states)) states[index] = { current: initial };
        return states[index];
      },
    },
    'use-intl': { useLocale: () => 'fa', useTranslations: () => () => 'Sheet 1' },
    '@/app/query-client': {
      invalidateQueries: (key) => {
        invalidations.push([...key]);
      },
    },
    '@/features/kpis/api/indicator-api': {
      KEY_INDICATOR: ['indicator'],
      KEY_INDICATORS: ['indicators'],
      ...api,
    },
    '@/features/kpis/api/kpi-api': api,
    '@/features/kpis/api/query-keys': queryKeys,
    './dashboard-api': { KEY_DASHBOARDS: ['dashboards'] },
    '../lib/dashboard-layout': layout,
    '../lib/local-workbook': {
      defaultWorkbook: () => ({ dashboardDrafts: {}, refreshSeconds: 0 }),
    },
    '../lib/workbook-storage': { readWorkbook: () => null, saveWorkbook: () => {}, ...storage },
  };
  const persistence = {};
  runInNewContext(persistenceSource, {
    exports: persistence,
    require: (name) => {
      assert.ok(Object.hasOwn(imports, name), `Unexpected persistence import: ${name}`);
      return imports[name];
    },
  });
  imports['./dashboard-builder-persistence'] = persistence;
  runInNewContext(source, {
    exports,
    require: (name) => {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
      return imports[name];
    },
  });
  return {
    api: exports,
    invalidations,
    navigations,
    render: (options) => {
      cursor = 0;
      const input = {
        values: {
          title: options.title,
          selectedIds: options.selectedIds,
          selectedIndicatorIds: options.selectedIndicatorIds,
          gridLayout: options.gridLayout,
          indicatorLayout: options.indicatorLayout ?? {
            version: 1,
            columns: 4,
            items: options.selectedIndicatorIds.map((id) => ({
              type: 'indicator',
              id,
              ...layout.getIndicatorLayoutPosition(options.selectedIndicatorIds, id),
            })),
          },
          widgetEdits: options.widgetEdits,
          filterSelections: [],
        },
        existingChartIds: options.existingChartIds,
        existingIndicatorIds: options.persistedIndicatorIds,
        chartsById: options.chartsById,
      };
      const mutation =
        options.dashboardId === undefined
          ? exports.usePostBuilderDashboard()
          : exports.usePutBuilderDashboard(options.dashboardId);
      return {
        create: {
          ...mutation,
          mutationFn: () => mutation.mutationFn(input),
          onSuccess: (result) => mutation.onSuccess(result, input),
        },
        createdDashboardId: states[0].current.dashboardId,
      };
    },
  };
}

function options(overrides = {}) {
  const result = {
    title: ' Dashboard ',
    selectedIds: [1, 2],
    selectedIndicatorIds: [],
    persistedIndicatorIds: [],
    managedDashboardIds: [],
    existingChartIds: [],
    chartsById: new Map(),
    widgetEdits: {},
    indicatorSizes: {},
    gridLayout: {
      version: 1,
      columns: 4,
      items: [
        { type: 'chart', id: 1, x: 1, y: 7, w: 3, h: 5 },
        { type: 'chart', id: 2, x: 0, y: 0, w: 4, h: 4 },
      ],
    },
    ...overrides,
  };
  result.onPersistedIndicatorIdsChange = (ids) => {
    result.persistedIndicatorIds = [...ids];
  };
  return result;
}

function chart(id) {
  return {
    id,
    title: 'Sales',
    table_name: 'sales',
    dimensions: [{ column: 'region' }],
    measure: 'revenue',
    aggregation: 'sum',
    info: { chart_type: 'bar' },
    chart_filters: [{ id: 4, title: 'Region', column: 'region', filter_type: 'text' }],
  };
}

test('creation copies edited charts and filters before attaching final IDs at original grid positions', async () => {
  const calls = [];
  const builder = loadBuilder({
    createKpiChart: async (body) => {
      calls.push(['copy', structuredClone(body)]);
      return { id: 101 };
    },
    createKpiChartFilter: async (body) => {
      calls.push(['filter', structuredClone(body)]);
    },
    createKpiDashboard: async (body) => {
      calls.push(['create', structuredClone(body)]);
      return { id: 9 };
    },
    attachKpiChart: async (...args) => {
      calls.push(['attach', ...structuredClone(args)]);
    },
    attachIndicator: async (...args) => {
      calls.push(['indicator', ...structuredClone(args)]);
    },
  });
  const input = options({
    chartsById: new Map([[1, chart(1)]]),
    widgetEdits: { 1: { title: ' Renamed ', type: 'number' } },
    selectedIndicatorIds: [8],
  });
  const result = await builder.render(input).create.mutationFn();
  assert.deepEqual(
    calls.map(([operation]) => operation),
    ['copy', 'filter', 'create', 'attach', 'attach', 'indicator'],
  );
  assert.equal(calls[0][1].title, 'Renamed');
  assert.equal(calls[0][1].info.editor_chart_type, 'text');
  assert.deepEqual(calls[1][1], { charts: [101], title: 'Region', column: 'region' });
  assert.deepEqual(calls[2][1], { title: 'Dashboard', description: '' });
  assert.deepEqual(calls[3], ['attach', 9, 101, { x: 1, y: 7, w: 3, h: 5 }]);
  assert.deepEqual(calls[4], ['attach', 9, 2, { x: 0, y: 0, w: 4, h: 4 }]);
  assert.deepEqual(calls[5], ['indicator', 9, 8, { x: 0, y: 0, w: 1, h: 1 }]);
  assert.equal(result.dashboardId, 9);
});

test('creation retry reuses the dashboard and chart copies and skips successful attachments', async () => {
  let creates = 0;
  let copies = 0;
  let fail = true;
  const attached = [];
  const builder = loadBuilder({
    createKpiChart: async () => {
      copies++;
      return { id: 101 };
    },
    createKpiChartFilter: async () => {},
    createKpiDashboard: async () => {
      creates++;
      return { id: 9 };
    },
    attachKpiChart: async (_dashboardId, id) => {
      attached.push(id);
      if (id === 2 && fail) {
        fail = false;
        throw new Error('Temporary failure');
      }
    },
  });
  const input = options({
    chartsById: new Map([[1, chart(1)]]),
    widgetEdits: { 1: { title: 'Renamed', type: 'line' } },
  });
  await assert.rejects(builder.render(input).create.mutationFn(), /Temporary failure/);
  const retry = builder.render(input);
  assert.equal(retry.createdDashboardId, 9);
  await retry.create.mutationFn();
  assert.equal(creates, 1);
  assert.equal(copies, 1);
  assert.deepEqual(attached, [101, 2, 2]);
});

test('editing preserves retained resources, replaces edited charts and detaches removed members', async () => {
  const calls = [];
  const builder = loadBuilder({
    createKpiChart: async () => {
      calls.push(['copy']);
      return { id: 101 };
    },
    createKpiChartFilter: async () => {},
    attachKpiChart: async (...args) => {
      calls.push(['attach', ...structuredClone(args)]);
    },
    detachKpiChart: async (...args) => {
      calls.push(['detach', ...args]);
    },
    attachIndicator: async (...args) => {
      calls.push(['attachIndicator', ...structuredClone(args)]);
    },
    detachIndicator: async (...args) => {
      calls.push(['detachIndicator', ...args]);
    },
  });
  const input = options({
    dashboardId: 9,
    existingChartIds: [1, 2, 3],
    managedDashboardIds: [1, 2, 3],
    chartsById: new Map([
      [1, chart(1)],
      [2, chart(2)],
    ]),
    widgetEdits: { 1: { title: 'Changed', type: 'line' } },
    selectedIndicatorIds: [8, 10],
    persistedIndicatorIds: [8, 11],
  });
  await builder.render(input).create.mutationFn();
  assert.deepEqual(calls, [
    ['copy'],
    ['attach', 9, 101, { x: 1, y: 7, w: 3, h: 5 }],
    ['detach', 9, 1],
    ['attach', 9, 2, { x: 0, y: 0, w: 4, h: 4 }],
    ['detach', 9, 3],
    ['attachIndicator', 9, 8, { x: 0, y: 0, w: 1, h: 1 }],
    ['attachIndicator', 9, 10, { x: 1, y: 0, w: 1, h: 1 }],
    ['detachIndicator', 9, 11],
  ]);
});

test('successful save keeps localized navigation and invalidates caches when browser storage fails', () => {
  const builder = loadBuilder(
    {},
    {
      saveWorkbook: () => {
        throw new Error('Quota exceeded');
      },
    },
  );
  builder.render(options()).create.onSuccess({ dashboardId: 9, chartIds: {} });
  assert.deepEqual(builder.navigations, [
    {
      to: '/$locale/reports/dashboard/$dashboardId',
      params: { locale: 'fa', dashboardId: '9' },
      replace: true,
    },
  ]);
  assert.ok(builder.invalidations.some((key) => key[0] === 'kpi-dashboard' && key[1] === 9));
  assert.ok(builder.invalidations.some((key) => key[0] === 'indicators'));
});

test('chart result queries send only applicable filters with the selected sort and abort signal', async () => {
  const calls = [];
  const builder = loadBuilder({
    getKpiChart: async (...args) => {
      calls.push(structuredClone(args));
    },
  });
  const filters = [
    { filter_id: 4, value: ['North'] },
    { filter_id: 7, value: ['Other'] },
  ];
  const query = builder.api.useGetBuilderChartResult(1, chart(1), filters, 'desc');
  assert.equal(query.enabled, true);
  await query.queryFn({ signal: 'abort-signal' });
  assert.deepEqual(calls, [[1, 'abort-signal', [filters[0]], 'desc']]);
  assert.equal(builder.api.useGetBuilderChartResult(1, chart(1), [], undefined).enabled, false);
  assert.equal(builder.api.useGetBuilderChartResult(1, undefined, filters, 'desc').enabled, false);
});

test('editing saves moved and resized retained charts through attachment layouts', async () => {
  const calls = [];
  const builder = loadBuilder({
    attachKpiChart: async (...args) => calls.push(structuredClone(args)),
  });
  const input = options({ dashboardId: 9, existingChartIds: [1, 2], managedDashboardIds: [1, 2] });
  await builder.render(input).create.mutationFn();
  assert.deepEqual(calls, [
    [9, 1, { x: 1, y: 7, w: 3, h: 5 }],
    [9, 2, { x: 0, y: 0, w: 4, h: 4 }],
  ]);
});

test('KPI-only dashboards attach every selected item with a layout without creating chart placeholders', async () => {
  const calls = [];
  const builder = loadBuilder({
    createKpiDashboard: async () => ({ id: 9 }),
    attachIndicator: async (...args) => calls.push(structuredClone(args)),
  });
  await builder
    .render(options({ selectedIds: [], selectedIndicatorIds: [1, 2, 3, 4, 5] }))
    .create.mutationFn();
  assert.equal(calls.length, 5);
  assert.deepEqual(calls[4], [9, 5, { x: 0, y: 1, w: 1, h: 1 }]);
});

test('resized and moved KPI cards save their own grid geometry', async () => {
  const calls = [];
  const builder = loadBuilder({
    attachIndicator: async (...args) => calls.push(structuredClone(args)),
  });
  const input = options({
    dashboardId: 9,
    selectedIds: [],
    selectedIndicatorIds: [8],
    indicatorLayout: {
      version: 1,
      columns: 4,
      items: [{ type: 'indicator', id: 8, x: 1, y: 5, w: 3, h: 4 }],
    },
  });
  await builder.render(input).create.mutationFn();
  assert.deepEqual(calls, [[9, 8, { x: 1, y: 5, w: 3, h: 4 }]]);
});

test('edit retry resumes a copied chart filter failure without creating another copy', async () => {
  let copies = 0;
  let filters = 0;
  let fail = true;
  const builder = loadBuilder({
    createKpiChart: async () => {
      copies++;
      return { id: 101 };
    },
    createKpiChartFilter: async () => {
      filters++;
      if (fail) {
        fail = false;
        throw new Error('Filter failed');
      }
    },
    attachKpiChart: async () => {},
    detachKpiChart: async () => {},
  });
  const input = options({
    dashboardId: 9,
    selectedIds: [1],
    existingChartIds: [1],
    chartsById: new Map([[1, chart(1)]]),
    widgetEdits: { 1: { title: 'Changed', type: 'line' } },
  });
  await assert.rejects(builder.render(input).create.mutationFn(), /Filter failed/);
  await builder.render(input).create.mutationFn();
  assert.equal(copies, 1);
  assert.equal(filters, 2);
});

test('edit retry skips successful attachments when a later detach fails', async () => {
  let attaches = 0;
  let detaches = 0;
  const builder = loadBuilder({
    attachKpiChart: async () => {
      attaches++;
    },
    detachKpiChart: async () => {
      detaches++;
      if (detaches === 1) throw new Error('Detach failed');
    },
  });
  const input = options({ dashboardId: 9, selectedIds: [1], existingChartIds: [1, 2] });
  await assert.rejects(builder.render(input).create.mutationFn(), /Detach failed/);
  await builder.render(input).create.mutationFn();
  assert.equal(attaches, 1);
  assert.equal(detaches, 2);
});

test('builder indicator catalog loads all pages and fails rather than returning a partial catalog', async () => {
  const offsets = [];
  const builder = loadBuilder({
    listIndicators: async (offset, signal, limit) => {
      offsets.push(offset);
      assert.equal(signal, 'signal');
      assert.equal(limit, 100);
      return offset === 0
        ? { results: [{ id: 1, title: 'First' }], next: '/next' }
        : { results: [{ id: 2, title: 'Second' }], next: null };
    },
  });
  const query = builder.api.useGetBuilderIndicatorCatalog();
  const items = await query.queryFn({ signal: 'signal' });
  assert.deepEqual(offsets, [0, 1]);
  assert.equal(items.length, 2);
  const broken = loadBuilder({ listIndicators: async () => ({ results: [], next: '/next' }) });
  await assert.rejects(
    broken.api.useGetBuilderIndicatorCatalog().queryFn({}),
    /Invalid indicator pagination/,
  );
});

test('successful save persists separate layouts and remaps copied sheet IDs', () => {
  let saved;
  const builder = loadBuilder(
    {},
    {
      saveWorkbook: (value) => {
        saved = structuredClone(value);
      },
    },
  );
  const input = options({
    selectedIndicatorIds: [8],
    indicatorLayout: {
      version: 1,
      columns: 4,
      items: [{ type: 'indicator', id: 8, x: 2, y: 3, w: 2, h: 5 }],
    },
  });
  builder.render(input).create.onSuccess({ dashboardId: 9, chartIds: { 1: 101 } });
  const draft = saved.dashboardDrafts['9'];
  assert.equal(draft.builderLayouts.sheets.items[0].id, 101);
  assert.deepEqual(draft.builderLayouts.kpis, input.indicatorLayout);
});
