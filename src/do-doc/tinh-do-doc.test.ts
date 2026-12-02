// Test độ dốc + hướng sườn bằng lưới cao độ giả (GOAL C3): `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { OCaoDo } from '../cao-do/doc-cao-do.ts';
import { metMotDiemAnh } from '../mat-cat/tinh-mat-cat.ts';
import { BAC_DO_DOC, bacDoDoc, hexSangRgb, huong8, tinhDoDocHuong, toMau, viDoHang } from './tinh-do-doc.ts';

const gan = (a: number, b: number, sai: number, ghi = '') => assert.ok(Math.abs(a - b) <= sai, `${ghi} ${a} ≠ ${b} ± ${sai}`);
const N = 16;
const Z = 12;
/** Hàng ô ở xích đạo (y = 2^11 → mép trên ô ở vĩ độ 0) và ở ~60° bắc. */
const Y_XICH_DAO = 2 ** 11;
const Y_60 = 1189;

/** Lưới giả: cao độ (m) = f(mét về phía đông, mét về phía bắc), khoảng cách điểm ảnh đúng theo vĩ độ từng hàng. */
function luoi(yO: number, f: (dong: number, bac: number) => number): OCaoDo {
  const data = new Float32Array(N * N);
  let bac = 0;
  for (let j = N - 1; j >= 0; j--) {
    const m = metMotDiemAnh(viDoHang(Z, yO, j, N), Z, N);
    if (j < N - 1) bac += (m + metMotDiemAnh(viDoHang(Z, yO, j + 1, N), Z, N)) / 2;
    for (let i = 0; i < N; i++) data[j * N + i] = f(i * m, bac);
  }
  return { width: N, height: N, data };
}

test('viDoHang: ô y = 2^11 bắt đầu ở xích đạo, đi xuống phía nam', () => {
  assert.ok(viDoHang(Z, Y_XICH_DAO, 0, N) < 0 && viDoHang(Z, Y_XICH_DAO, 0, N) > -0.01);
  gan(viDoHang(Z, Y_60, 0, N), 60, 0.2);
});

test('Mặt nghiêng 45° lên phía đông: dốc 45°, sườn nhìn Tây (270°) ở MỌI điểm ảnh kể cả mép ô', () => {
  const { doDoc, huong } = tinhDoDocHuong(luoi(Y_XICH_DAO, (dong) => dong), Z, Y_XICH_DAO);
  for (let p = 0; p < N * N; p++) {
    gan(doDoc[p], 45, 0.01, `dốc #${p}`);
    gan(huong[p], 270, 0.01, `hướng #${p}`);
  }
});

test('Mặt nghiêng lên phía bắc: sườn nhìn Nam (180°); lên phía tây nam: sườn nhìn Đông Bắc (45°)', () => {
  const bac = tinhDoDocHuong(luoi(Y_60, (_d, b) => 0.2 * b), Z, Y_60);
  for (let p = 0; p < N * N; p++) {
    gan(bac.doDoc[p], (Math.atan(0.2) * 180) / Math.PI, 0.05, `dốc #${p}`);
    gan(bac.huong[p], 180, 0.05, `hướng #${p}`);
  }
  const tn = tinhDoDocHuong(luoi(Y_XICH_DAO, (d, b) => -(d + b) * 0.1), Z, Y_XICH_DAO);
  gan(tn.huong[5 * N + 5], 45, 0.05);
  gan(tn.doDoc[5 * N + 5], (Math.atan(0.1 * Math.SQRT2) * 180) / Math.PI, 0.05);
});

test('Tỉ lệ mét/điểm ảnh theo vĩ độ: cùng chênh 10 m mỗi điểm ảnh, ở 60° dốc hơn ở xích đạo (điểm ảnh chỉ còn nửa số mét)', () => {
  const tang = (yO: number): OCaoDo => {
    const data = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data[j * N + i] = i * 10;
    return { width: N, height: N, data };
  };
  const xd = tinhDoDocHuong(tang(Y_XICH_DAO), Z, Y_XICH_DAO).doDoc[8 * N + 8];
  const b60 = tinhDoDocHuong(tang(Y_60), Z, Y_60).doDoc[8 * N + 8];
  const m0 = metMotDiemAnh(viDoHang(Z, Y_XICH_DAO, 8, N), Z, N);
  const m60 = metMotDiemAnh(viDoHang(Z, Y_60, 8, N), Z, N);
  gan(xd, (Math.atan(10 / m0) * 180) / Math.PI, 1e-3);
  gan(b60, (Math.atan(10 / m60) * 180) / Math.PI, 1e-3);
  gan(m60 / m0, 0.5, 0.01);
  assert.ok(b60 > xd);
});

test('Phẳng: dốc 0, hướng không xác định; thiếu dữ liệu (NaN) lan sang 8 điểm quanh nó', () => {
  const o = luoi(Y_XICH_DAO, () => 100);
  o.data[5 * N + 5] = Number.NaN;
  const { doDoc, huong } = tinhDoDocHuong(o, Z, Y_XICH_DAO);
  assert.equal(doDoc[0], 0);
  assert.ok(Number.isNaN(huong[0]));
  for (const [i, j] of [[4, 4], [5, 5], [6, 6], [6, 4]]) assert.ok(Number.isNaN(doDoc[j * N + i]));
  assert.equal(doDoc[5 * N + 7], 0);
});

test('bacDoDoc: nửa khoảng [a, b) – hai phía mọi ranh giới', () => {
  assert.equal(bacDoDoc(Number.NaN), -1);
  assert.equal(bacDoDoc(0), -1);
  BAC_DO_DOC.forEach((nguong, k) => {
    assert.equal(bacDoDoc(nguong - 1e-6), k - 1, `dưới ${nguong}`);
    assert.equal(bacDoDoc(nguong), k, `tại ${nguong}`);
  });
  assert.equal(bacDoDoc(89), BAC_DO_DOC.length - 1);
});

test('huong8: ranh giới 22,5° + k·45° hai phía, 0°/360°, góc âm', () => {
  for (let k = 0; k < 8; k++) {
    const ranh = 22.5 + k * 45;
    assert.equal(huong8(ranh - 1e-6), k, `dưới ${ranh}`);
    assert.equal(huong8(ranh), (k + 1) % 8, `tại ${ranh}`);
  }
  assert.equal(huong8(0), 0);
  assert.equal(huong8(360), 0);
  assert.equal(huong8(-10), 0);
  assert.equal(huong8(-90), 6);
  assert.equal(huong8(Number.NaN), -1);
});

test('toMau: dưới 5° trong suốt; độ dốc tô theo bậc, hướng sườn tô theo 8 hướng', () => {
  const mau = Array.from({ length: 8 }, (_, i) => [i * 10, i * 10 + 1, i * 10 + 2] as const);
  const dh = { doDoc: new Float32Array([2, 7, 45, 12]), huong: new Float32Array([90, 90, 180, Number.NaN]) };
  const doc = toMau(dh, 'do-doc', mau);
  assert.deepEqual([...doc], [0, 0, 0, 0, 0, 1, 2, 255, 50, 51, 52, 255, 10, 11, 12, 255]);
  const h = toMau(dh, 'huong-suon', mau);
  assert.deepEqual([...h], [0, 0, 0, 0, 20, 21, 22, 255, 40, 41, 42, 255, 0, 0, 0, 0]);
});

test('hexSangRgb: nhận #rrggbb và #rgb, từ chối dạng khác', () => {
  assert.deepEqual(hexSangRgb('#f3a060'), [243, 160, 96]);
  assert.deepEqual(hexSangRgb(' #0af '), [0, 170, 255]);
  assert.throws(() => hexSangRgb('rgb(1,2,3)'));
});
