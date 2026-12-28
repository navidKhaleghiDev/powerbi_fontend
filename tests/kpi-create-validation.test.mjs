import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { zodResolver } from '@hookform/resolvers/zod';
import { createFormControl } from 'react-hook-form';
import ts from 'typescript';

async function loadModule(path) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const compiled = ts
    .transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    .outputText.replace(/from ['"]zod['"]/, `from ${JSON.stringify(import.meta.resolve('zod'))}`);
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
}

const { createKpiDraftSchema } = await loadModule('../src/features/kpis/lib/kpi-create-schema.ts');
const { getKpiSourceFields, getKpiDetailsFields } = await loadModule(
  '../src/features/kpis/lib/kpi-create-steps.ts',
);
const schema = createKpiDraftSchema({
  name: 'name',
  source: 'source',
  measure: 'measure',
  filters: 'filters',
  target: 'target',
  period: 'period',
});
const validDraft = {
  name: 'Revenue',
  description: '',
  sourceType: 'mart',
  sourceId: '',
  tableName: 'sales',
  dimension: 'date',
  measure: 'revenue',
  measureMode: 'standard',
  customMeasureId: '',
  customMeasureTitle: '',
  aggregation: 'sum',
  measureOperator: '',
  otherField: '',
  filters: [],
  targetId: '',
  granularity: 'month',
  period: '2026-01-01',
  comparison: '',
  targetValue: '100',
  filterTypes: {},
};

function formFor(patch = {}) {
  const draft = { ...validDraft, ...patch };
  return {
    draft,
    form: createFormControl({ resolver: zodResolver(schema), defaultValues: draft }),
  };
}

test('source continuation allows incomplete settings; full validation blocks Preview', async () => {
  const { draft, form } = formFor({ dimension: '', period: '', targetValue: '' });
  assert.equal(await form.trigger(getKpiSourceFields(draft)), true);
  assert.equal(await form.trigger(), false);
  for (const field of ['dimension', 'period', 'targetValue']) {
    assert.equal(form.getFieldState(field).invalid, true);
  }
});

test('mart and semantic sources validate their active identifier', async () => {
  for (const patch of [{ tableName: '' }, { sourceType: 'semantic', sourceId: '0' }]) {
    const { draft, form } = formFor(patch);
    assert.equal(await form.trigger(getKpiSourceFields(draft)), false);
  }
  const { draft, form } = formFor({ sourceType: 'semantic', sourceId: '7', tableName: '' });
  assert.equal(await form.trigger(getKpiSourceFields(draft)), true);
});

test('custom measures require a positive integer ID and ignore inactive standard calculations', async () => {
  for (const customMeasureId of ['', '0', '-1', '1.5', 'bad']) {
    const { draft, form } = formFor({ measureMode: 'custom', customMeasureId, measure: '' });
    assert.equal(await form.trigger(getKpiSourceFields(draft)), false);
    assert.equal(form.getFieldState('customMeasureId').invalid, true);
  }
  const { draft, form } = formFor({
    measureMode: 'custom',
    customMeasureId: '12',
    measure: '',
    measureOperator: '+',
    otherField: '',
  });
  assert.equal(await form.trigger(getKpiSourceFields(draft)), true);
  assert.equal(await form.trigger(), true);
});

test('a standard sum with an operator requires the second field', async () => {
  const { draft, form } = formFor({ measureOperator: '+', otherField: '' });
  assert.equal(await form.trigger(getKpiSourceFields(draft)), false);
  assert.equal(form.getFieldState('otherField').invalid, true);
  form.setValue('otherField', 'cost');
  assert.equal(await form.trigger(getKpiSourceFields(draft)), true);
});

test('hidden operators cannot block a calculation with another aggregation', async () => {
  const { draft, form } = formFor({ aggregation: 'avg', measureOperator: '+', otherField: '' });
  assert.equal(await form.trigger(getKpiSourceFields(draft)), true);
  assert.equal(await form.trigger(), true);
});

test('full validation catches hidden information and source errors', async () => {
  const { form } = formFor({ name: ' ', measure: '' });
  assert.equal(await form.trigger(), false);
  assert.equal(form.getFieldState('name').invalid, true);
  assert.equal(form.getFieldState('measure').invalid, true);
});

test('full validation enforces comparison periods, integer targets, and typed filters', async () => {
  const { form } = formFor({
    comparison: validDraft.period,
    targetValue: '1.5',
    filters: [{ id: 'one', column: 'revenue', operator: 'in', value: '12,invalid' }],
    filterTypes: { revenue: 'Nullable(Float64)' },
  });
  assert.equal(await form.trigger(), false);
  for (const field of ['period', 'targetValue', 'filters.0.value']) {
    assert.equal(form.getFieldState(field).invalid, true);
  }
});

test('a complete valid draft can proceed to Preview', async () => {
  const { form } = formFor();
  assert.equal(await form.trigger(), true);
});

test('combined first step validates the name and active source together before settings', async () => {
  const { draft, form } = formFor({ name: ' ', measure: '', period: '', targetValue: '' });
  assert.equal(await form.trigger(getKpiDetailsFields(draft)), false);
  assert.equal(form.getFieldState('name').invalid, true);
  assert.equal(form.getFieldState('measure').invalid, true);
  form.setValue('name', 'Revenue');
  form.setValue('measure', 'revenue');
  assert.equal(await form.trigger(getKpiDetailsFields(form.getValues())), true);
  assert.equal(await form.trigger(), false);
});
