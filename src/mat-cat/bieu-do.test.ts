// Test dựng biểu đồ mặt cắt (SVG thuần): `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dinhDangCao, dinhDangKhoangCach, heSoPhongDung, mocDep, taoBoCuc, taoSvgMatCat, type MauBieuDo } from './bieu-do.ts';
import type { MatCat } from './tinh-mat-cat.ts';

const mc = (cao: (number | null)[], buoc = 20): MatCat => ({
  a: [103.77, 22.3],
  b: [103.78, 22.3],
  diem: cao.map((c, i) => ({ d: i * buoc, lng: 103.77 + i * 1e-4, lat: 22.3, caoDo: c })),
  tongKhoangCach: (cao.length - 1) * buoc,
  buoc,
  z: 12,
  soDiemThieu: cao.filter((c) => c === null).length,
  loiTai: false,
});
const MAU: MauBieuDo = { duong: 'D', vung: 'V', thieu: 'T', luoi: 'L', chu: 'C', chuPhu: 'P', net: 2, banKinh: 4 };

test('dinhDangKhoangCach / dinhDangCao: kiểu Việt', () => {
  assert.equal(dinhDangKhoangCach(850.4), '850 m');
  assert.equal(dinhDangKhoangCach(3250), '3,25 km');
  assert.equal(dinhDangKhoangCach(12_400), '12,4 km');
  assert.equal(dinhDangCao(3104.4), '3.104 m');
});

test('mocDep: bước 1-2-5, nằm trong khoảng', () => {
  assert.deepEqual(mocDep(0, 1000, 4), [0, 500, 1000]);
  assert.deepEqual(mocDep(2980, 3120, 3), [3000, 3050, 3100]);
  assert.deepEqual(mocDep(5, 5, 3), [5]);
});

test('taoBoCuc: A ở mép trái, B ở mép phải, cao nhất ở trên; d(x) là nghịch đảo của x(d)', () => {
  const m = mc([100, 300, 200]);
  const bc = taoBoCuc(m, 400, 150, 12);
  assert.equal(bc.x(0), bc.trai);
  assert.equal(bc.x(m.tongKhoangCach), 400 - bc.phai);
  assert.ok(bc.y(300) < bc.y(100));
  assert.ok(bc.y(300) > bc.tren && bc.y(100) < 150 - bc.duoi);
  assert.ok(Math.abs(bc.d(bc.x(17)) - 17) < 1e-9);
  assert.equal(bc.d(-50), 0);
  assert.equal(bc.d(9999), m.tongKhoangCach);
  assert.ok(heSoPhongDung(bc) > 0);
});

test('taoSvgMatCat: có đường cao độ, 2 chấm cao/thấp, dải "Không có dữ liệu" khi thiếu', () => {
  const du = taoSvgMatCat(mc([100, 300, 200, 150]), 400, 150, MAU, 12, 'sans-serif');
  assert.match(du, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="400" height="150"/);
  assert.equal((du.match(/<circle/g) ?? []).length, 2);
  assert.equal((du.match(/stroke:D/g) ?? []).length, 1);
  assert.doesNotMatch(du, /fill:T/);
  const thieu = taoSvgMatCat(mc([100, ...Array(30).fill(null), 300, 200], 50), 400, 150, MAU, 12, 'sans-serif');
  assert.match(thieu, /fill:T/);
  assert.match(thieu, /Không có dữ liệu/);
  assert.equal((thieu.match(/stroke:D/g) ?? []).length, 2, 'đường bị ngắt tại chỗ thiếu');
});

test('taoSvgMatCat: mặt cắt phẳng (chênh < 10 m) không chia cho 0', () => {
  const s = taoSvgMatCat(mc([50, 50, 50]), 300, 120, MAU, 12, 'sans-serif');
  assert.doesNotMatch(s, /NaN|Infinity/);
});
