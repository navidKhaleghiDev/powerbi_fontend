import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as zod from 'zod';

function load(path, imports = {}) {
  const exports = {};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(source, {
    exports,
    require: (name) => {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
      return imports[name];
    },
  });
  return exports;
}

const layout = load('../src/features/dashboards/lib/dashboard-layout.ts', { zod });
const form = load('../src/features/dashboards/lib/dashboard-builder-form.ts', {
  zod,
  './dashboard-layout': layout,
});
const drag = load('../src/features/dashboards/lib/dashboard-builder-drag.ts', {
  './dashboard-layout': layout,
});
const search = load('../src/shared/lib/local-search.ts');

test('dashboard form validates and trims titles without requiring placeholder resources', () => {
  const values = form.emptyBuilderValues();
  assert.equal(form.dashboardBuilderSchema.safeParse(values).success, false);
  assert.equal(form.dashboardBuilderSchema.safeParse({ ...values, title: '  ' }).success, false);
  assert.equal(
    form.dashboardBuilderSchema.safeParse({ ...values, title: 'x'.repeat(101) }).success,
    false,
  );
  const parsed = form.dashboardBuilderSchema.parse({ ...values, title: '  Sales  ' });
  assert.equal(parsed.title, 'Sales');
  assert.equal(parsed.selectedIds.length, 0);
  assert.equal(parsed.selectedIndicatorIds.length, 0);
});

test('bulk adding deduplicates selected membership and preserves existing geometry', () => {
  const original = {
    version: 1,
    columns: 4,
    items: [{ type: 'chart', id: 1, x: 2, y: 7, w: 2, h: 5 }],
  };
  const before = structuredClone(original);
  const next = form.addBuilderItems(original, [1], 'chart', [2, 1, 2, 3]);
  assert.deepEqual(structuredClone(next.ids), [1, 2, 3]);
  assert.deepEqual(structuredClone(next.layout.items[0]), original.items[0]);
  assert.deepEqual(original, before);
  assert.equal(next.layout.items.length, 3);
});

test('local search matches all title tokens, normalizes Persian/Arabic text and preserves input order', () => {
  const items = [{ title: 'Sales TOTAL' }, { title: 'Total sales west' }, { title: 'Costs' }];
  assert.deepEqual(
    search.searchLocalItems(items, ' total  SALES ', (item) => item.title),
    items.slice(0, 2),
  );
  assert.deepEqual(
    search.searchLocalItems(items, ' ', (item) => item.title),
    items,
  );
  const persian = [{ title: 'كِيفيت فروش' }, { title: 'کیفیت هزینه' }];
  assert.deepEqual(
    search.searchLocalItems(persian, 'کیفیت فروش', (item) => item.title),
    [persian[0]],
  );
  assert.equal(search.normalizeSearchText('  بهره\u200cوری  '), 'بهره وری');
  assert.equal(items.length, 3);
});

test('library drops clamp to the target grid, deduplicate members and displace collisions', () => {
  const base = layout.normalizeLayout(undefined, [{ type: 'chart', id: 1 }]);
  const item = { type: 'chart', id: 2, title: 'New', source: 'library' };
  const next = drag.builderDropLayout(base, item, { x: 3, y: -2 });
  assert.deepEqual(structuredClone(next.items.find(({ id }) => id === 2)), {
    type: 'chart',
    id: 2,
    x: 2,
    y: 0,
    w: 2,
    h: 4,
  });
  assert.equal(drag.builderDropLayout(next, item, { x: 0, y: 0 }), next);
  assert.equal(
    next.items.some((a) => next.items.some((b) => a.id !== b.id && layout.overlaps(a, b))),
    false,
  );
});

test('canvas movement preserves resized dimensions and the source layout', () => {
  const original = {
    version: 1,
    columns: 4,
    items: [{ type: 'indicator', id: 4, x: 0, y: 0, w: 3, h: 5 }],
  };
  const moved = drag.builderDropLayout(
    original,
    { type: 'indicator', id: 4, title: 'KPI', source: 'canvas' },
    { x: 2, y: 4 },
  );
  assert.deepEqual(structuredClone(moved.items[0]), {
    type: 'indicator',
    id: 4,
    x: 1,
    y: 4,
    w: 3,
    h: 5,
  });
  assert.equal(original.items[0].y, 0);
  assert.equal(
    drag.readBuilderDragItem({ id: 4, type: 'unknown', source: 'canvas', title: 'Invalid' }),
    null,
  );
});

test('KPI restoration prefers attachment geometry then browser positions and legacy card sizes', () => {
  const saved = {
    version: 1,
    columns: 4,
    items: [
      { type: 'indicator', id: 1, x: 0, y: 8, w: 1, h: 2 },
      { type: 'indicator', id: 2, x: 1, y: 8, w: 2, h: 3 },
    ],
  };
  const restored = form.restoreIndicatorLayout(
    [1, 2, 3],
    [
      {
        id: 1,
        layout: [
          [2, 4],
          [2, 0],
        ],
      },
    ],
    saved,
    { 'indicator-3': { width: 3, height: 2 } },
  );
  assert.deepEqual(structuredClone(restored.items[0]), {
    type: 'indicator',
    id: 1,
    x: 2,
    y: 0,
    w: 2,
    h: 4,
  });
  assert.deepEqual(structuredClone(restored.items[1]), saved.items[1]);
  assert.equal(restored.items[2].w, 3);
  assert.equal(restored.items[2].h, 4);
});

test('browser storage retains separate full-resolution layouts and accepts older drafts', () => {
  const workbook = load('../src/features/dashboards/lib/local-workbook.ts');
  const storage = load('../src/features/dashboards/lib/workbook-storage.ts', {
    zod,
    './local-workbook': workbook,
    './dashboard-layout': layout,
  });
  const value = workbook.defaultWorkbook('Sheet 1');
  value.dashboardDrafts['9'] = {
    dashboard: [],
    dashboardCards: {},
    dashboardNotes: [],
    refreshSeconds: 0,
    builderLayouts: {
      sheets: { version: 1, columns: 4, items: [{ type: 'chart', id: 8, x: 1, y: 7, w: 3, h: 5 }] },
      kpis: {
        version: 1,
        columns: 4,
        items: [{ type: 'indicator', id: 3, x: 2, y: 2, w: 2, h: 3 }],
      },
    },
  };
  const parsed = storage.parseWorkbook(JSON.stringify(value));
  assert.deepEqual(
    structuredClone(parsed.dashboardDrafts['9'].builderLayouts),
    value.dashboardDrafts['9'].builderLayouts,
  );
  delete value.dashboardDrafts['9'].builderLayouts;
  assert.ok(storage.parseWorkbook(JSON.stringify(value)));
});
