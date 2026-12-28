import assert from 'node:assert/strict';
import { test } from 'vitest';
import { readNumber, writeNumber } from '../../src/shared/typedNumber.ts';

test.for<[string, number | null | undefined]>([
  ['1,5', 1.5],
  ['1.5', 1.5],
  ['1.500', 1500],
  ['1.234,50', 1234.5],
  ['1.000.000', 1_000_000],
  ['1500', 1500],
  ['1.50', 1.5],
  ['0.125', 0.125],
  ['1,500', 1.5],
  [' 12 500 ', 12500],
  ['-3', -3],
  ['-1.500,5', -1500.5],
  ['1,', 1],
  [',5', 0.5],
  ['', null],
  ['-', undefined],
  [',', undefined],
  ['12a', undefined],
  ['1,2,3', undefined],
  ['1.2.3', undefined],
  ['1,234.5', undefined],
  ['1e5', undefined],
])('«%s» si legge %s', ([typed, value]) => {
  assert.equal(readNumber(typed), value);
});

test('un numero riscritto nel campo si rilegge uguale', () => {
  for (const value of [0, 1.5, 1.125, 1500, -0.5, 1234567.89])
    assert.equal(readNumber(writeNumber(value)), value);
});
