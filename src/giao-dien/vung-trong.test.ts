// Test vùng trống (chép từ src/la-ban/vung-trong.test.ts của Q1, bỏ ca co la bàn): `npm test`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { phongQuanh, timDichChuyen, type HinhChuNhat } from './vung-trong.ts';

const hcn = (left: number, top: number, w: number, h: number): HinhChuNhat => ({ left, top, right: left + w, bottom: top + h });
const KHUNG = hcn(0, 0, 375, 700);

test('không bị che → không dịch', () => {
  assert.deepEqual(timDichChuyen([[hcn(50, 300, 270, 270)]], [hcn(8, 8, 300, 200)], KHUNG, 8), { dx: 0, dy: 0, muc: 0 });
});

test('thẻ phía trên che → dịch xuống vừa đủ (ngắn nhất)', () => {
  const kq = timDichChuyen([[hcn(50, 150, 270, 270)]], [hcn(8, 8, 300, 250)], KHUNG, 8)!;
  assert.deepEqual(kq, { dx: 0, dy: 116, muc: 0 }); // 258 + 8 − 150
});

test('tránh nhiều vật cản cùng lúc (thẻ trên + ghi chú dưới phải)', () => {
  const kq = timDichChuyen([[hcn(50, 200, 270, 270)]], [hcn(8, 8, 300, 250), hcn(130, 585, 237, 50)], KHUNG, 8)!;
  const T = hcn(50 + kq.dx, 200 + kq.dy, 270, 270);
  assert.ok(T.top >= 266 && T.bottom <= 577, JSON.stringify(kq));
});

test('không đủ chỗ cho mức 1 → lùi về mức 2 (tâm + tay nắm)', () => {
  const kq = timDichChuyen(
    [[hcn(50, 200, 300, 620)], [hcn(180, 300, 40, 40), hcn(180, 120, 30, 30)]],
    [hcn(8, 8, 300, 100)],
    KHUNG,
    8,
  )!;
  assert.equal(kq.muc, 1);
});

test('không mức nào làm được → null', () => {
  assert.equal(timDichChuyen([[hcn(0, 0, 400, 800)]], [], KHUNG, 8), null);
});

test('phongQuanh: thu nhỏ quanh tâm giữ tâm, co đều hai phía', () => {
  assert.deepEqual(phongQuanh(hcn(0, 0, 100, 50), { x: 50, y: 25 }, 0.5), hcn(25, 12.5, 50, 25));
});

test('tích hợp: các hình xét RIÊNG – khe giữa hai đối tượng được phép có lớp phủ', () => {
  // La bàn bên trái, điểm B bên phải, thẻ nằm giữa hai cái: không cần dịch (gộp thành một hình bao thì sẽ báo chồng).
  const kq = timDichChuyen([[hcn(20, 400, 100, 100), hcn(300, 400, 30, 30)]], [hcn(150, 380, 100, 150)], hcn(0, 0, 375, 700), 8);
  assert.deepEqual(kq, { dx: 0, dy: 0, muc: 0 });
});

test('tích hợp: hai đối tượng cùng dịch một lượng, không cái nào bị che sau khi dịch', () => {
  const vatCan = [hcn(8, 8, 300, 250)];
  const ds = [hcn(40, 200, 120, 120), hcn(250, 240, 30, 30)];
  const kq = timDichChuyen([ds], vatCan, hcn(0, 0, 375, 700), 8)!;
  for (const r of ds) {
    const d = hcn(r.left + kq.dx, r.top + kq.dy, r.right - r.left, r.bottom - r.top);
    assert.ok(d.top >= 266 || d.left >= 316, JSON.stringify({ kq, d }));
  }
});
