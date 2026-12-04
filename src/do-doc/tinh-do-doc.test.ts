// Test độ dốc + hướng sườn bằng lưới cao độ giả (GOAL C3): `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { OCaoDo } from '../cao-do/doc-cao-do.ts';
import { metMotDiemAnh } from '../mat-cat/tinh-mat-cat.ts';
import { BAC_DO_DOC, bacDoDoc, hexSangRgb, huong8, themVien, tinhDoDocHuong, toMau, viDoHang } from './tinh-do-doc.ts';

/** Ô không có ô kề (ngoại suy viền). */
const vien = (o: OCaoDo) => themVien(o, () => null);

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
  const { doDoc, huong } = tinhDoDocHuong(vien(luoi(Y_XICH_DAO, (dong) => dong)), Z, Y_XICH_DAO);
  for (let p = 0; p < N * N; p++) {
    gan(doDoc[p], 45, 0.01, `dốc #${p}`);
    gan(huong[p], 270, 0.01, `hướng #${p}`);
  }
});

test('Mặt nghiêng lên phía bắc: sườn nhìn Nam (180°); lên phía tây nam: sườn nhìn Đông Bắc (45°)', () => {
  const bac = tinhDoDocHuong(vien(luoi(Y_60, (_d, b) => 0.2 * b)), Z, Y_60);
  for (let p = 0; p < N * N; p++) {
    gan(bac.doDoc[p], (Math.atan(0.2) * 180) / Math.PI, 0.05, `dốc #${p}`);
    gan(bac.huong[p], 180, 0.05, `hướng #${p}`);
  }
  const tn = tinhDoDocHuong(vien(luoi(Y_XICH_DAO, (d, b) => -(d + b) * 0.1)), Z, Y_XICH_DAO);
  gan(tn.huong[5 * N + 5], 45, 0.05);
  gan(tn.doDoc[5 * N + 5], (Math.atan(0.1 * Math.SQRT2) * 180) / Math.PI, 0.05);
});

test('Tỉ lệ mét/điểm ảnh theo vĩ độ: cùng chênh 10 m mỗi điểm ảnh, ở 60° dốc hơn ở xích đạo (điểm ảnh chỉ còn nửa số mét)', () => {
  const tang = (): OCaoDo => {
    const data = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data[j * N + i] = i * 10;
    return { width: N, height: N, data };
  };
  const xd = tinhDoDocHuong(vien(tang()), Z, Y_XICH_DAO).doDoc[8 * N + 8];
  const b60 = tinhDoDocHuong(vien(tang()), Z, Y_60).doDoc[8 * N + 8];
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
  const { doDoc, huong } = tinhDoDocHuong(vien(o), Z, Y_XICH_DAO);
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

test('hexSangRgb: đọc đúng mọi token màu lớp địa thế trong token.css (#rrggbb, cả dạng rút gọn #rgb); từ chối dạng khác', () => {
  const css = readFileSync(new URL('../giao-dien/token.css', import.meta.url), 'utf8');
  const tokens = [...css.matchAll(/--ban-do-(?:do-doc-\d|huong-[a-z]+):\s*([^;]+);/g)].map((m) => m[1].trim());
  assert.equal(tokens.length, BAC_DO_DOC.length + 8, 'đủ 6 màu độ dốc + 8 màu hướng');
  const veHex = (c: readonly number[]) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  for (const t of tokens) {
    const rgb = hexSangRgb(t);
    assert.equal(veHex(rgb), t.toLowerCase(), t);
    // Dạng rút gọn 3 chữ số: lấy chữ số đầu mỗi kênh (rút gọn ≡ lặp đôi từng chữ số).
    const gon = '#' + [1, 3, 5].map((i) => t[i]).join('');
    assert.deepEqual(hexSangRgb(gon), [1, 3, 5].map((i) => Number.parseInt(t[i] + t[i], 16)));
  }
  assert.throws(() => hexSangRgb('đỏ'));
  assert.throws(() => hexSangRgb(tokens[0].slice(1)), 'thiếu dấu thăng');
});

test('Địa hình cong cắt qua ranh 4 ô: có ô kề thì khớp hệt tính trên một lưới liền; không ô kề thì lệch ở ranh', () => {
  // Lưới lớn 2N × 2N ở mức Z-1 (cùng mét/điểm ảnh và cùng vĩ độ từng hàng với 4 ô N × N ở mức Z).
  const Y_LON = 600; // hàng ô ở mức Z-1 → 4 ô con có hàng 1200, 1201
  const M = 2 * N;
  const f = (i: number, j: number) => 400 * Math.sin(i / 3.1) + 250 * Math.cos(j / 2.3) + 3 * i * j;
  const lon: OCaoDo = { width: M, height: M, data: Float32Array.from({ length: M * M }, (_, p) => f(p % M, Math.floor(p / M))) };
  const chuan = tinhDoDocHuong(vien(lon), Z - 1, Y_LON);
  const oCon = (tx: number, ty: number): OCaoDo | null =>
    tx < 0 || ty < 0 || tx > 1 || ty > 1
      ? null
      : { width: N, height: N, data: Float32Array.from({ length: N * N }, (_, p) => f(tx * N + (p % N), ty * N + Math.floor(p / N))) };
  let lechKhongKe = 0;
  for (const [tx, ty] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const o = oCon(tx, ty)!;
    const coKe = tinhDoDocHuong(themVien(o, (dx, dy) => oCon(tx + dx, ty + dy)), Z, 2 * Y_LON + ty);
    const khongKe = tinhDoDocHuong(vien(o), Z, 2 * Y_LON + ty);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const gi = tx * N + i, gj = ty * N + j;
        const laVienNgoai = gi === 0 || gj === 0 || gi === M - 1 || gj === M - 1;
        if (laVienNgoai) continue; // mép ngoài lưới lớn: cả hai cách đều ngoại suy
        gan(coKe.doDoc[j * N + i], chuan.doDoc[gj * M + gi], 1e-3, `dốc ô ${tx},${ty} (${i},${j})`);
        gan(coKe.huong[j * N + i], chuan.huong[gj * M + gi], 1e-3, `hướng ô ${tx},${ty} (${i},${j})`);
        lechKhongKe = Math.max(lechKhongKe, Math.abs(khongKe.doDoc[j * N + i] - chuan.doDoc[gj * M + gi]));
      }
  }
  assert.ok(lechKhongKe > 1, `không ô kề phải lệch rõ ở ranh (lệch ${lechKhongKe}°)`);
});
