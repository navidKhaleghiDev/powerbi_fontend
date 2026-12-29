import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as zod from 'zod';

function load(relativePath, imports = {}) {
  const exports = {};
  const code = ts.transpileModule(readFileSync(new URL(relativePath, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(code, {
    exports,
    Set,
    Map,
    require: (name) => {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
      return imports[name];
    },
  });
  return exports;
}

const workbook = load('../src/features/dashboards/lib/local-workbook.ts');
const { financialTemplates } = load('../src/features/dashboards/lib/financial-templates.ts');
const { financialFormDefaults, createFinancialFormSchema, buildFinancialDraft } = load(
  '../src/features/dashboards/lib/financial-form.ts',
  { z: zod, zod, './local-workbook': workbook },
);
const { financialSaveCheckpoint, saveFinancialDashboard } = load(
  '../src/features/dashboards/api/financial-dashboard-api.ts',
  {
    '@tanstack/react-query': {},
    react: {},
    '@/app/query-client': {},
    '@/features/kpis/api/kpi-api': {},
    '@/features/kpis/api/query-keys': {},
    './dashboard-api': {},
    './saved-semantic-models': {},
  },
);

const columns = [
  { name: 'source.amount', type: 'Decimal(18, 2)' },
  { name: 'source.customer', type: 'String' },
  { name: 'source.date', type: 'DateTime' },
  { name: 'source.scenario', type: 'String' },
];
const template = financialTemplates[0];
const labels = {
  description: 'Financial report',
  widget: (id) => id,
  dateFilter: 'Date',
  organizationFilter: 'Customer',
};

function validValues(selectedTemplate = template) {
  const values = financialFormDefaults(selectedTemplate, 'Finance');
  values.sourceId = '7';
  values.widgets.forEach((widget) => {
    widget.measure = 'source.amount';
    widget.aggregation = 'sum';
    widget.dimension = 'source.date';
    widget.series = 'source.scenario';
  });
  return values;
}

test('all 15 financial areas and 160 widgets have matching English and Persian labels', () => {
  assert.equal(financialTemplates.length, 15);
  assert.equal(
    financialTemplates.reduce((total, item) => total + item.widgets.length, 0),
    160,
  );
  const locales = ['en', 'fa'].map(
    (locale) =>
      JSON.parse(readFileSync(new URL(`../src/locales/${locale}.json`, import.meta.url), 'utf8'))
        .financialDashboards,
  );
  function paths(value, prefix = '') {
    return Object.entries(value).flatMap(([key, item]) =>
      typeof item === 'object' ? paths(item, `${prefix}${key}.`) : [`${prefix}${key}`],
    );
  }
  assert.deepEqual(paths(locales[0]).sort(), paths(locales[1]).sort());
  for (const locale of locales) {
    for (const item of financialTemplates) {
      assert.ok(locale.templates[item.id].title);
      assert.ok(locale.templates[item.id].source);
      assert.equal(new Set(item.widgets.map((widget) => widget.id)).size, item.widgets.length);
      for (const widget of item.widgets) {
        assert.ok(locale.templates[item.id].widgets[widget.id]);
        assert.ok(locale.requirementHelp[widget.requirement]);
      }
    }
  }
});

test('mapping validates selected widgets, numeric aggregation and current source fields', () => {
  const schema = createFinancialFormSchema(template, columns);
  const values = validValues();
  assert.equal(schema.safeParse(values).success, true);
  values.widgets[0].measure = 'old_model.amount';
  assert.equal(schema.safeParse(values).success, false);
  values.widgets[0].enabled = false;
  assert.equal(schema.safeParse(values).success, true);
  values.widgets[1].measure = 'source.customer';
  assert.equal(schema.safeParse(values).success, false);
  values.widgets[1].aggregation = 'uniqExact';
  assert.equal(schema.safeParse(values).success, true);
  values.widgets.forEach((widget) => {
    widget.enabled = false;
  });
  assert.equal(schema.safeParse(values).success, false);
});

test('mapping requires aggregation and grouping, rejects duplicate series and invalid date fields', () => {
  const values = validValues();
  const schema = createFinancialFormSchema(template, columns);
  values.widgets[0].aggregation = '';
  assert.equal(schema.safeParse(values).success, false);
  values.widgets[0].aggregation = 'sum';
  values.widgets[0].dimension = '';
  assert.equal(schema.safeParse(values).success, false);
  values.widgets[0].dimension = 'source.date';
  values.widgets[0].series = 'source.date';
  assert.equal(schema.safeParse(values).success, false);
  values.widgets[0].series = '';
  values.dateColumn = 'source.customer';
  assert.equal(schema.safeParse(values).success, false);
});

test('all templates build standard semantic charts without inventing fields or financial calculations', () => {
  for (const item of financialTemplates) {
    const values = validValues(item);
    const draft = buildFinancialDraft(values, item, columns, labels);
    assert.equal(draft.sourceId, 7);
    assert.equal(draft.widgets.length, item.widgets.length);
    for (const { id, chart } of draft.widgets) {
      assert.equal(chart.table_name, 'semantic:7');
      assert.equal(chart.measure, 'source.amount');
      assert.equal(chart.info.financial_template, item.id);
      assert.equal(chart.info.financial_widget, id);
      assert.equal(chart.limit, 100);
      assert.equal(chart.dimensions.length, chart.info.chart_type === 'number' ? 0 : 2);
      if (chart.dimensions.length) assert.equal(chart.dimensions[0].granularity, 'month');
    }
  }
});

test('draft excludes deselected widgets, hidden card grouping and invalid non-date granularity', () => {
  const values = validValues();
  values.widgets.forEach((widget, index) => {
    widget.enabled = index < 2;
  });
  values.widgets[0].type = 'number';
  values.widgets[0].dimension = 'old_model.date';
  values.widgets[0].series = 'old_model.scenario';
  values.widgets[1].dimension = 'source.customer';
  values.dateColumn = 'source.date';
  values.organizationColumn = 'source.customer';
  const draft = buildFinancialDraft(values, template, columns, labels);
  assert.equal(draft.widgets.length, 2);
  assert.equal(draft.widgets[0].chart.dimensions.length, 0);
  assert.equal(draft.widgets[1].chart.dimensions[0].granularity, 'exact');
  assert.deepEqual(
    Array.from(draft.filters, (filter) => filter.column),
    ['source.date', 'source.customer'],
  );
});

test('failed attachment resumes confirmed resources and filters target every created widget', async () => {
  const values = validValues();
  values.widgets.forEach((widget, index) => {
    widget.enabled = index < 3;
  });
  values.dateColumn = 'source.date';
  const draft = buildFinancialDraft(values, template, columns, labels);
  const checkpoint = financialSaveCheckpoint();
  const calls = [];
  let chartId = 100;
  let fail = true;
  const services = {
    createDashboard: async () => {
      calls.push('dashboard');
      return { id: 8 };
    },
    createChart: async () => {
      chartId += 1;
      calls.push(`chart:${chartId}`);
      return { id: chartId };
    },
    attachChart: async (_dashboard, id) => {
      calls.push(`attach:${id}`);
      if (id === 102 && fail) {
        fail = false;
        throw new Error('Temporary failure');
      }
    },
    createFilter: async (filter) => {
      calls.push({ filter });
    },
  };
  await assert.rejects(
    saveFinancialDashboard(draft, checkpoint, () => {}, services),
    /Temporary failure/,
  );
  assert.equal(checkpoint.attached.size, 1);
  assert.equal(await saveFinancialDashboard(draft, checkpoint, () => {}, services), 8);
  assert.equal(calls.filter((call) => call === 'dashboard').length, 1);
  assert.equal(
    calls.filter((call) => typeof call === 'string' && call.startsWith('chart:')).length,
    3,
  );
  assert.equal(calls.filter((call) => call === 'attach:101').length, 1);
  assert.deepEqual(
    Array.from(calls.find((call) => typeof call === 'object').filter.charts),
    [101, 102, 103],
  );
  await assert.rejects(
    saveFinancialDashboard({ ...draft, title: 'Changed' }, checkpoint, () => {}, services),
    /configuration changed/,
  );
});

test('filter failures resume after confirmed filters without recreating charts', async () => {
  const values = validValues();
  values.widgets.forEach((widget, index) => {
    widget.enabled = index === 0;
  });
  values.dateColumn = 'source.date';
  values.organizationColumn = 'source.customer';
  const draft = buildFinancialDraft(values, template, columns, labels);
  const checkpoint = financialSaveCheckpoint();
  let fail = true;
  const filters = [];
  let creations = 0;
  const services = {
    createDashboard: async () => ({ id: 8 }),
    createChart: async () => {
      creations += 1;
      return { id: 10 };
    },
    attachChart: async () => {},
    createFilter: async ({ column }) => {
      filters.push(column);
      if (column === 'source.customer' && fail) {
        fail = false;
        throw new Error('Filter failed');
      }
    },
  };
  await assert.rejects(
    saveFinancialDashboard(draft, checkpoint, () => {}, services),
    /Filter failed/,
  );
  await saveFinancialDashboard(draft, checkpoint, () => {}, services);
  assert.equal(creations, 1);
  assert.deepEqual(filters, ['source.date', 'source.customer', 'source.customer']);
});

test('financial charts attach with nonoverlapping positions inside the four-column grid', async () => {
  const draft = buildFinancialDraft(validValues(), template, columns, labels);
  const positions = [];
  let id = 0;
  await saveFinancialDashboard(draft, financialSaveCheckpoint(), () => {}, {
    createDashboard: async () => ({ id: 7 }),
    createChart: async () => ({ id: ++id }),
    attachChart: async (_dashboard, _chart, position) => {
      positions.push(position);
    },
    createFilter: async () => {},
  });
  for (const [index, a] of positions.entries()) {
    assert.ok(a.x >= 0 && a.x + a.w <= 4 && a.h > 0);
    for (const b of positions.slice(index + 1))
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
  }
});
