import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { readFileSync } from 'node:fs';
const source = readFileSync(
  new URL('../src/features/dashboards/lib/dashboard-layout.ts', import.meta.url),
  'utf8',
);
const compiled = ts
  .transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  .outputText.replace(/from ['"]zod['"]/, `from ${JSON.stringify(import.meta.resolve('zod'))}`);
const {
  normalizeLayout,
  moveLayout,
  resizeLayout,
  resizeLayoutFromEdges,
  overlaps,
  getChartLayoutPosition,
  restoreDashboardLayout,
  restoreBuilderDashboardLayout,
} = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const members = [
  { type: 'chart', id: 1 },
  { type: 'indicator', id: 1 },
];
test('typed IDs stay distinct and default placements do not overlap', () => {
  const layout = normalizeLayout(null, members);
  assert.equal(layout.items.length, 2);
  assert.equal(overlaps(...layout.items), false);
});
test('valid coordinates survive JSON round trip', () => {
  const layout = normalizeLayout(null, members);
  const moved = moveLayout(layout, { ...layout.items[1], x: 2, y: 8 });
  const restored = normalizeLayout(JSON.parse(JSON.stringify(moved)), members);
  assert.deepEqual(
    restored.items.find((item) => item.type === 'indicator'),
    moved.items[0],
  );
});
test('malformed entries, duplicate members and obsolete references are repaired', () => {
  const layout = normalizeLayout(
    {
      version: 1,
      items: [
        { type: 'chart', id: 1, x: -1 },
        { type: 'chart', id: 99 },
      ],
    },
    [...members, members[0]],
  );
  assert.equal(layout.items.length, 2);
  assert.equal(overlaps(...layout.items), false);
});
test('moving onto occupied cells relocates other items', () => {
  const layout = normalizeLayout(null, members);
  const moved = moveLayout(layout, { ...layout.items[1], x: 0, y: 0 });
  assert.equal(overlaps(...moved.items), false);
  assert.equal(moved.items[0].y, 0);
});

test('moving a resized chart beyond a boundary preserves its size', () => {
  const layout = normalizeLayout(
    { version: 1, items: [{ type: 'chart', id: 1, x: 1, y: 0, w: 2, h: 3 }] },
    members,
  );
  const current = layout.items[0];
  const moved = moveLayout(layout, { ...current, x: 4, y: 5, w: 4, h: 4 });
  const chart = moved.items.find((item) => item.type === 'chart');
  assert.equal(chart.w, 2);
  assert.equal(chart.h, 3);
  assert.equal(chart.x, 2);
});

test('collision displacement preserves every member and its dimensions', () => {
  const members = Array.from({ length: 8 }, (_, index) => ({ type: 'chart', id: index + 1 }));
  const layout = normalizeLayout(
    {
      version: 1,
      items: members.map((item, index) => ({
        ...item,
        x: (index % 2) * 2,
        y: Math.floor(index / 2) * 3,
        w: 2,
        h: 3,
      })),
    },
    members,
  );
  const moved = moveLayout(layout, { ...layout.items[7], x: 0, y: 0 });
  assert.equal(moved.items.length, 8);
  for (const [index, item] of moved.items.entries()) {
    assert.equal(item.w, 2);
    assert.equal(item.h, 3);
    for (const other of moved.items.slice(index + 1)) assert.equal(overlaps(item, other), false);
  }
  assert.deepEqual(normalizeLayout(JSON.parse(JSON.stringify(moved)), moved.items), moved);
});
test('resize is independent from moving and keeps the grid collision free', () => {
  const layout = normalizeLayout(null, members);
  const resized = resizeLayout(layout, { ...layout.items[0], w: 2, h: 6 });
  assert.equal(resized.items[0].w, 2);
  assert.equal(resized.items[0].h, 6);
  assert.equal(overlaps(...resized.items), false);
});

test('chart attachment positions use the matching chart, independently of indicator IDs', () => {
  const layout = normalizeLayout(
    {
      version: 1,
      items: [
        { type: 'chart', id: 1, x: 2, y: 5, w: 2, h: 6 },
        { type: 'indicator', id: 1, x: 0, y: 0, w: 1, h: 2 },
      ],
    },
    members,
  );
  assert.deepEqual(getChartLayoutPosition(layout, 1), { x: 2, y: 5, w: 2, h: 6 });
  assert.equal(getChartLayoutPosition(layout, 99), undefined);
});

test('per-chart attachment positions restore without a dashboard-level layout', () => {
  const charts = [
    {
      id: 40,
      layout: [
        [2, 5],
        [2, 3],
      ],
    },
    {
      id: 41,
      layout: [
        [2, 4],
        [0, 0],
      ],
    },
  ];
  const restored = restoreDashboardLayout(undefined, charts, [40]);
  for (const chart of charts) {
    const [[w, h], [x, y]] = chart.layout;
    assert.deepEqual(getChartLayoutPosition(restored, chart.id), { x, y, w, h });
  }
  assert.equal(restored.items.length, 3);
  for (const [index, item] of restored.items.entries()) {
    for (const other of restored.items.slice(index + 1)) assert.equal(overlaps(item, other), false);
  }
});

test('unpositioned charts fill free cells without displacing saved chart positions', () => {
  const position = { x: 0, y: 0, w: 4, h: 4 };
  const restored = restoreDashboardLayout(
    undefined,
    [
      { id: 39, layout: {} },
      {
        id: 40,
        layout: [
          [4, 4],
          [0, 0],
        ],
      },
    ],
    [],
  );
  assert.deepEqual(getChartLayoutPosition(restored, 40), position);
  assert.equal(overlaps(...restored.items), false);
});

test('legacy layouts remain a fallback and attached chart positions take precedence', () => {
  const legacy = {
    version: 1,
    items: [{ type: 'chart', id: 40, x: 0, y: 0, w: 4, h: 4 }],
  };
  const position = { x: 1, y: 5, w: 2, h: 6 };
  assert.deepEqual(getChartLayoutPosition(restoreDashboardLayout(legacy, [{ id: 40 }], []), 40), {
    x: 0,
    y: 0,
    w: 4,
    h: 4,
  });
  assert.deepEqual(
    getChartLayoutPosition(
      restoreDashboardLayout(
        legacy,
        [
          {
            id: 40,
            layout: [
              [2, 6],
              [1, 5],
            ],
          },
        ],
        [],
      ),
      40,
    ),
    position,
  );
  assert.equal(restoreDashboardLayout(undefined, [{ id: 40, layout: {} }], []), undefined);
});

test('layout arrays map size and coordinates independently when restoring a chart', () => {
  const restored = restoreDashboardLayout(
    undefined,
    [
      {
        id: 40,
        layout: [
          [3, 7],
          [1, 9],
        ],
      },
    ],
    [],
  );
  assert.deepEqual(getChartLayoutPosition(restored, 40), { x: 1, y: 9, w: 3, h: 7 });
});

test('malformed layout arrays fall back instead of swapping size and coordinates', () => {
  for (const layout of [
    [],
    [[2, 4]],
    [[2, 4], [1]],
    [
      [2, 4],
      [1, 2, 3],
    ],
    [
      ['2', 4],
      [1, 2],
    ],
  ]) {
    assert.equal(restoreDashboardLayout(undefined, [{ id: 40, layout }], []), undefined);
  }
});

test('resizing start and top edges anchors the opposite edges', () => {
  const item = { type: 'chart', id: 1, x: 1, y: 3, w: 2, h: 4 };
  const layout = normalizeLayout({ version: 1, items: [item] }, [item]);
  for (const [edges, dx, dy, expected] of [
    [{ horizontal: 'start' }, -1, 0, { x: 0, y: 3, w: 3, h: 4 }],
    [{ horizontal: 'start' }, 1, 0, { x: 2, y: 3, w: 1, h: 4 }],
    [{ vertical: 'top' }, 0, -2, { x: 1, y: 1, w: 2, h: 6 }],
    [{ vertical: 'top' }, 0, 2, { x: 1, y: 5, w: 2, h: 2 }],
    [{ horizontal: 'start', vertical: 'top' }, -1, -2, { x: 0, y: 1, w: 3, h: 6 }],
  ]) {
    const resized = resizeLayoutFromEdges(layout, item, edges, dx, dy);
    assert.deepEqual(getChartLayoutPosition(resized, 1), expected);
    assert.deepEqual(layout.items[0], item, 'The initial snapshot must remain unchanged');
  }
});

test('edge resizing respects grid and dimension limits while keeping layouts collision free', () => {
  const items = [
    { type: 'chart', id: 1, x: 1, y: 20, w: 2, h: 4 },
    { type: 'chart', id: 2, x: 3, y: 20, w: 1, h: 4 },
  ];
  const layout = normalizeLayout({ version: 1, items }, items);
  for (const [edges, dx, dy, expected] of [
    [{ horizontal: 'start', vertical: 'top' }, -99, -99, { x: 0, y: 8, w: 3, h: 16 }],
    [{ horizontal: 'start', vertical: 'top' }, 99, 99, { x: 2, y: 22, w: 1, h: 2 }],
    [{ horizontal: 'end', vertical: 'bottom' }, 99, 99, { x: 1, y: 20, w: 3, h: 16 }],
    [{ horizontal: 'end', vertical: 'bottom' }, -99, -99, { x: 1, y: 20, w: 1, h: 2 }],
  ]) {
    const resized = resizeLayoutFromEdges(layout, items[0], edges, dx, dy);
    assert.deepEqual(getChartLayoutPosition(resized, 1), expected);
    assert.equal(overlaps(...resized.items), false);
    assert.equal(resized.items.length, 2);
    assert.deepEqual(getChartLayoutPosition(resized, 2).w, 1);
  }
});

test('existing dashboard editor restores server positions before browser sizes', () => {
  const restored = restoreBuilderDashboardLayout(
    undefined,
    [
      {
        id: 1,
        layout: [
          [3, 5],
          [1, 7],
        ],
      },
      {
        id: 2,
        layout: [
          [2, 4],
          [0, 0],
        ],
      },
    ],
    { 'server-1': { width: 4, height: 1 } },
  );
  assert.deepEqual(getChartLayoutPosition(restored, 1), { x: 1, y: 7, w: 3, h: 5 });
  assert.deepEqual(getChartLayoutPosition(restored, 2), { x: 0, y: 0, w: 2, h: 4 });
});

test('legacy editor card dimensions and order migrate to the shared grid without overlaps', () => {
  const restored = restoreBuilderDashboardLayout(undefined, [{ id: 1 }, { id: 2 }], {
    'server-1': { width: 3, height: 2, order: 1 },
    'server-2': { width: 2, height: 1, order: 0 },
  });
  assert.equal(restored.items[0].id, 2);
  assert.equal(getChartLayoutPosition(restored, 1).h, 8);
  assert.equal(getChartLayoutPosition(restored, 1).w, 3);
  assert.equal(overlaps(...restored.items), false);
  const moved = moveLayout(restored, { ...restored.items[1], x: 1, y: 10 });
  const resized = resizeLayoutFromEdges(
    moved,
    moved.items.find((item) => item.id === 1),
    { vertical: 'bottom' },
    0,
    2,
  );
  assert.equal(getChartLayoutPosition(resized, 1).h, 10);
});

test('existing dashboards without a saved layout use the same half-width defaults as creation', () => {
  const restored = restoreBuilderDashboardLayout(undefined, [{ id: 1 }, { id: 2 }], {});
  assert.deepEqual(
    restored,
    normalizeLayout(undefined, [
      { type: 'chart', id: 1 },
      { type: 'chart', id: 2 },
    ]),
  );
});
