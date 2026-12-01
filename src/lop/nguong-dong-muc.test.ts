import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doDocDacTrung, giuOnDinh, ketQuaDoDoc, khoangHieuLuc, metMoiDiemAnh, nguongDongMuc } from './nguong-dong-muc.ts';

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

test('núi dốc: khoảng tự giãn để hai đường cách nhau ≥ 5 px', () => {
  const nui = { doDoc: 0.84, viDo: 22.3, cachToiThieuPx: 5 }; // sườn ~40° ở Fansipan
  assert.deepEqual(nguongDongMuc('tu-dong', nui), {
    9: [500, 2500],
    11: [200, 1000],
    12: [100, 500],
    13: [50, 250],
    14: [20, 100],
  });
  assert.equal(khoangHieuLuc('tu-dong', 13.5, nui), 50);
  // Chọn tay 5 m ở núi dốc: phóng to tới zoom 14 vẫn tạm 20 m.
  assert.equal(khoangHieuLuc(5, 14.2, nui), 20);
});

test('đồng bằng: độ dốc nhỏ không đổi bảng theo zoom', () => {
  const phang = { doDoc: 0.01, viDo: 10, cachToiThieuPx: 5 };
  assert.deepEqual(nguongDongMuc('tu-dong', phang), nguongDongMuc('tu-dong'));
  assert.deepEqual(nguongDongMuc(10, phang), nguongDongMuc(10));
});

test('độ dốc đặc trưng = phân vị 80, bỏ giá trị lỗi', () => {
  assert.equal(doDocDacTrung([]), 0);
  assert.equal(doDocDacTrung([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, NaN, -1]), 0.9);
  assert.ok(Math.abs(metMoiDiemAnh(0, 0) - 78271.5) < 1);
});

test('đo hỏng quá nửa thì không tin (không coi là phẳng)', () => {
  assert.equal(ketQuaDoDoc([]), null);
  assert.equal(ketQuaDoDoc([NaN, NaN, NaN, 0.5]), null);
  assert.equal(ketQuaDoDoc([0.5, 0.5, 0.5, NaN]), 0.5);
});

test('ngưỡng trễ: đổi nhỏ giữ số cũ, đổi lớn nhận số mới', () => {
  const a = { doDoc: 0.8, viDo: 22, cachToiThieuPx: 5 };
  assert.equal(giuOnDinh(a, { ...a, doDoc: 0.9 }).doDoc, 0.8);
  assert.equal(giuOnDinh(a, { ...a, doDoc: 0.3 }).doDoc, 0.3);
  assert.equal(giuOnDinh(null, a).doDoc, 0.8);
  // Đồng bằng: 0,01 → 0,02 coi như không đổi.
  assert.equal(giuOnDinh({ ...a, doDoc: 0.01 }, { ...a, doDoc: 0.02 }).doDoc, 0.01);
});
