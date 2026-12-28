import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const source = readFileSync(
  new URL('../src/features/dashboards/lib/dashboard-builder.ts', import.meta.url),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { getBuilderFilterChartIds } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

test('dashboard filters target all selected charts without changing the selection', () => {
  const selectedIds = [41, 12, 9];
  assert.deepEqual(getBuilderFilterChartIds(selectedIds), selectedIds);
  assert.notEqual(getBuilderFilterChartIds(selectedIds), selectedIds);
});

test('chart filters target only the selected chart that opened the action', () => {
  assert.deepEqual(getBuilderFilterChartIds([41, 12, 9], 12), [12]);
});

test('missing and removed chart targets never broaden to the dashboard', () => {
  assert.deepEqual(getBuilderFilterChartIds([41, 12, 9], null), []);
  assert.deepEqual(getBuilderFilterChartIds([41, 12, 9], 99), []);
  assert.deepEqual(getBuilderFilterChartIds([], 12), []);
});
