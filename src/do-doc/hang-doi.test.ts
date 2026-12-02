// Test hàng đợi huỷ được (worker địa thế): `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HangDoiHuyDuoc } from './hang-doi.ts';

test('HangDoiHuyDuoc: việc bị huỷ trước khi tới lượt thì bỏ qua và được báo lại; việc khác làm đúng thứ tự', () => {
  const h = new HangDoiHuyDuoc<{ id: number }>();
  for (const id of [1, 2, 3, 4]) h.them({ id });
  h.huy(2);
  h.huy(3);
  assert.deepEqual(h.layKe(), { viec: { id: 1 }, boQua: [] });
  assert.deepEqual(h.layKe(), { viec: { id: 4 }, boQua: [2, 3] });
  assert.deepEqual(h.layKe(), { viec: null, boQua: [] });
  assert.equal(h.soViec, 0);
});

test('HangDoiHuyDuoc: huỷ id không còn trong hàng (đã làm/không có) không ảnh hưởng việc sau trùng id', () => {
  const h = new HangDoiHuyDuoc<{ id: number }>();
  h.huy(7);
  h.them({ id: 7 });
  assert.deepEqual(h.layKe(), { viec: { id: 7 }, boQua: [] });
});
