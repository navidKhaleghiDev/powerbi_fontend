import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pivotStackedBar } from './stacked-bar';

void test('pivots dimension tuples into aligned series without filling missing values', () => {
  assert.deepEqual(
    pivotStackedBar([
      { values: ['day 1', 'rial', 'official'], value: 10 },
      { values: ['day 1', 'dollar', 'official'], value: 30 },
      { values: ['day 2', 'rial', 'official'], value: 5 },
      { values: ['day 2', 'rial', 'unofficial'], value: 0 },
    ]),
    {
      categories: ['day 1', 'day 2'],
      series: [
        { name: 'rial / official', data: [10, 5] },
        { name: 'dollar / official', data: [30, null] },
        { name: 'rial / unofficial', data: [null, 0] },
      ],
    },
  );
});

void test('uses the entire series tuple as a key and combines duplicate rows', () => {
  assert.deepEqual(
    pivotStackedBar([
      { values: ['A', 'x / y', 'z'], value: 2 },
      { values: ['A', 'x', 'y / z'], value: 3 },
      { values: ['A', 'x / y', 'z'], value: 4 },
    ]).series.map(({ data }) => data),
    [[6], [3]],
  );
});

void test('aligns four-dimensional line or area data with missing categories', () => {
  assert.deepEqual(
    pivotStackedBar([
      { values: ['day 1', 'north', 'online', 'retail'], value: 12 },
      { values: ['day 2', 'south', 'online', 'retail'], value: 8 },
      { values: ['day 2', 'north', 'online', 'retail'], value: 4 },
    ]),
    {
      categories: ['day 1', 'day 2'],
      series: [
        { name: 'north / online / retail', data: [12, 4] },
        { name: 'south / online / retail', data: [null, 8] },
      ],
    },
  );
});
