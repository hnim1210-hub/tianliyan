import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expression } from '@maplibre/maplibre-gl-style-spec';
import { bieuThucNhanMet } from './nhan-met.ts';

// Chạy biểu thức bằng chính bộ diễn giải của MapLibre.
const bt = expression.createExpression(bieuThucNhanMet(['get', 'ele']), 'layers[0].layout.text-field');
assert.equal(bt.result, 'success');
const nhan = (ele: number) => (bt.value as { evaluate: Function }).evaluate({ zoom: 13 }, { properties: { ele } });

test('nhãn mét: số nguyên, ngăn nghìn bằng U+202F', () => {
  assert.equal(nhan(5), '5 m');
  assert.equal(nhan(950), '950 m');
  assert.equal(nhan(1000), '1 000 m');
  assert.equal(nhan(2600), '2 600 m');
  assert.equal(nhan(2750), '2 750 m');
  assert.equal(nhan(3005), '3 005 m');
  assert.equal(nhan(3143.4), '3 143 m');
  assert.equal(nhan(12050), '12 050 m');
});
