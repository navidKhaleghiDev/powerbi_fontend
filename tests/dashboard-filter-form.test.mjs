import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as zod from 'zod';

function compile(path) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
}
const schema = {};
runInNewContext(compile('../src/features/dashboards/lib/dashboard-filter-schema.ts'), {
  exports: schema,
  require: () => zod,
});
const semantic = {};
runInNewContext(compile('../src/features/dashboards/api/saved-semantic-models.ts'), {
  exports: semantic,
  require: () => ({}),
});

function renderForm(props, { mart = '', pending = false, missing = false } = {}) {
  const requests = [];
  const mutations = [];
  const tables = [
    { name: 'sales', columns: [{ name: 'amount', display_name: 'Amount' }] },
    { name: 'customers', columns: [{ name: 'name', display_name: 'Name' }] },
  ];
  const result = (data) => ({ data, isPending: pending, error: null });
  const exports = {};
  const imports = {
    'react/jsx-runtime': {
      jsx: (type, props) => ({ type, props }),
      jsxs: (type, props) => ({ type, props }),
    },
    '@hookform/resolvers/zod': { zodResolver: () => () => {} },
    'react-hook-form': {
      useForm: () => ({
        register: () => ({}),
        control: {},
        setValue: () => {},
        formState: { errors: {} },
        handleSubmit: (callback) => () =>
          callback({ title: 'Sales filter', column: 'source.amount' }),
      }),
      useWatch: () => ['Sales filter', mart, 'source.amount'],
      Controller: 'controller',
    },
    'use-intl': { useTranslations: () => (key) => key },
    '@/app/query-client': { invalidateQueries: () => {} },
    '@/features/kpis/api/query-keys': {},
    '@/features/kpis/api/kpi-api': {
      useGetMarts: (enabled) => {
        requests.push(['marts', enabled]);
        return result({ marts: ['mart_a'] });
      },
      useGetMartColumns: (name, enabled) => {
        requests.push(['columns', name, enabled]);
        return result({ columns: [{ name: 'amount' }] });
      },
      usePostKpiChartFilter: () => ({ mutate: (payload) => mutations.push(payload) }),
    },
    '../api/local-workbook-api': {
      useGetWorkbookSemanticTables: (id, enabled) => {
        requests.push(['semanticTables', id, enabled]);
        return result(tables);
      },
    },
    '../api/saved-semantic-models': {
      semanticCatalogTable: semantic.semanticCatalogTable,
      useGetSemanticModels: () => result(missing ? [] : [{ id: 7, title: 'Sales semantic model' }]),
    },
    '../lib/dashboard-filter-schema': schema,
  };
  runInNewContext(compile('../src/features/dashboards/components/DashboardFilterForm.tsx'), {
    exports,
    require: (name) => imports[name] ?? {},
  });
  const form = exports.DashboardFilterForm({ onComplete: () => {}, ...props });
  const nodes = [];
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    nodes.push(node);
    if (node.type === 'controller')
      visit(node.props.render({ field: { value: '', onBlur: () => {}, onChange: () => {} } }));
    visit(node.props?.children);
  }
  visit(form);
  return { form, nodes, requests, mutations };
}

test('chart mart source is fixed and only its column endpoint is enabled', () => {
  const rendered = renderForm({
    chartIds: [40],
    chartScoped: true,
    chart: { id: 40, table_name: 'mart_a' },
  });
  assert.deepEqual(
    rendered.requests.find(([key]) => key === 'columns'),
    ['columns', 'mart_a', true],
  );
  assert.deepEqual(
    rendered.requests.find(([key]) => key === 'marts'),
    ['marts', false],
  );
  assert.equal(
    rendered.nodes.some((node) => node.props?.['aria-label'] === 'mart'),
    false,
  );
});

test('semantic chart uses its model title and aliased columns, never its physical table mart endpoint', () => {
  const rendered = renderForm({
    chartIds: [40],
    chartScoped: true,
    chart: { id: 40, table_name: 'physical_table', semantic_model: 7 },
  });
  assert.deepEqual(
    rendered.requests.find(([key]) => key === 'columns'),
    ['columns', '', false],
  );
  assert.deepEqual(
    rendered.requests.find(([key]) => key === 'semanticTables'),
    ['semanticTables', 7, true],
  );
  assert.ok(rendered.nodes.some((node) => node.props?.children === 'Sales semantic model'));
  assert.ok(rendered.nodes.some((node) => node.props?.value === 'source.amount'));
  assert.ok(rendered.nodes.some((node) => node.props?.value === 't1.name'));
  rendered.form.props.onSubmit();
  assert.deepEqual(JSON.parse(JSON.stringify(rendered.mutations)), [
    { charts: [40], title: 'Sales filter', column: 'source.amount' },
  ]);
});

test('dashboard-wide flow retains the mart picker and selected mart columns', () => {
  const rendered = renderForm({ chartIds: [40, 39] }, { mart: 'mart_b' });
  assert.deepEqual(
    rendered.requests.find(([key]) => key === 'marts'),
    ['marts', true],
  );
  assert.deepEqual(
    rendered.requests.find(([key]) => key === 'columns'),
    ['columns', 'mart_b', true],
  );
  assert.ok(rendered.nodes.some((node) => node.props?.['aria-label'] === 'mart'));
});

test('missing or pending chart source cannot submit a filter', () => {
  for (const options of [{ pending: true }, { missing: true }]) {
    const rendered = renderForm(
      { chartIds: [40], chartScoped: true, chart: { id: 40, semantic_model: 7 } },
      options,
    );
    rendered.form.props.onSubmit();
    assert.equal(rendered.mutations.length, 0);
  }
  const rendered = renderForm({ chartIds: [], chartScoped: true });
  rendered.form.props.onSubmit();
  assert.equal(rendered.mutations.length, 0);
});

test('filter validation trims titles and rejects missing fields or overlong titles', () => {
  const valid = schema.dashboardFilterSchema.safeParse({
    title: ' Sales ',
    mart: '',
    column: 'source.amount',
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.title, 'Sales');
  for (const values of [
    { title: ' ', column: 'amount' },
    { title: 'Sales', column: '' },
    { title: 'x'.repeat(101), column: 'amount' },
  ]) {
    assert.equal(schema.dashboardFilterSchema.safeParse({ mart: '', ...values }).success, false);
  }
});
