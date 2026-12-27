import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(
  new URL('../src/features/dashboards/lib/dashboard-export.ts', import.meta.url),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { dashboardCsv } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);
const headings = ['Section', 'Category', 'Value'];

test('export preserves Persian text, negative numbers, nulls and section ordering', () => {
  const csv = dashboardCsv(
    [
      { title: 'فروش', query: { x: ['زمستان', 'بهار'], y: [-125.5, null] } },
      { title: 'Target', query: { x: [], y: [42] } },
    ],
    headings,
  );
  assert.equal(
    csv,
    '\ufeff"Section","Category","Value"\r\n"فروش","زمستان","-125.5"\r\n"فروش","بهار",""\r\n"Target","","42"',
  );
});

test('export quotes commas, newlines and nested dimension tuples without losing values', () => {
  const csv = dashboardCsv(
    [{ title: 'Sales, "net"\nreport', query: { x: [['north', 'Q1']], y: [150] } }],
    headings,
  );
  assert.ok(csv.includes('"Sales, ""net""\nreport","[""north"",""Q1""]","150"'));
});

test('spreadsheet formulas in text are escaped while numeric negatives stay numeric', () => {
  const csv = dashboardCsv(
    [
      {
        title: '=HYPERLINK("example")',
        query: { x: [' +SUM(A1)', '@SUM(A1)', '-cmd'], y: [-10, 0, 5] },
      },
    ],
    headings,
  );
  assert.ok(csv.includes('"\'=HYPERLINK(""example"")"'));
  assert.ok(csv.includes('"\' +SUM(A1)","-10"'));
  assert.ok(csv.includes('"\'@SUM(A1)","0"'));
  assert.ok(csv.includes('"\'-cmd","5"'));
});
