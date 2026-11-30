import assert from 'node:assert/strict';
import { test } from 'node:test';
import { khoangHieuLuc, nguongDongMuc } from './nguong-dong-muc.ts';

test('tự động: giữ bảng gốc, đường cái = 5 × đường con', () => {
  assert.deepEqual(nguongDongMuc('tu-dong'), {
    9: [100, 500],
    11: [50, 250],
    12: [20, 100],
    13: [10, 50],
    14: [5, 25],
  });
});

test('chọn tay: áp dụng khi không dày hơn 2 lần mức tự động', () => {
  assert.deepEqual(nguongDongMuc(5), { 9: [100, 500], 11: [50, 250], 12: [20, 100], 13: [5, 25], 14: [5, 25] });
  assert.deepEqual(nguongDongMuc(10), { 9: [100, 500], 11: [50, 250], 12: [10, 50], 13: [10, 50], 14: [10, 50] });
  assert.deepEqual(nguongDongMuc(20), { 9: [100, 500], 11: [50, 250], 12: [20, 100], 13: [20, 100], 14: [20, 100] });
  assert.deepEqual(nguongDongMuc(50), { 9: [50, 250], 11: [50, 250], 12: [50, 250], 13: [50, 250], 14: [50, 250] });
});

test('mọi mức: đường cái luôn là bội 5 của đường con', () => {
  for (const chon of ['tu-dong', 5, 10, 20, 50] as const)
    for (const [con, cai] of Object.values(nguongDongMuc(chon))) assert.equal(cai, con * 5);
});

test('khoảng đang hiện theo zoom bản đồ', () => {
  assert.equal(khoangHieuLuc('tu-dong', 8.5), null);
  assert.equal(khoangHieuLuc('tu-dong', 9.2), 100);
  assert.equal(khoangHieuLuc('tu-dong', 10.9), 100);
  assert.equal(khoangHieuLuc('tu-dong', 12.5), 20);
  assert.equal(khoangHieuLuc('tu-dong', 16), 5);
  assert.equal(khoangHieuLuc(5, 12.5), 20);
  assert.equal(khoangHieuLuc(5, 13), 5);
  assert.equal(khoangHieuLuc(50, 9), 50);
});
