import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chonCoVaDichChuyen, timDichChuyen, type HinhChuNhat } from './vung-trong.ts';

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

test('không đủ chỗ ở cỡ chuẩn → thu nhỏ vừa chỗ trống (lớn nhất có thể), không xuống dưới mức tối thiểu', () => {
  // Vòng ngoài 274 px; chỗ trống dọc giữa thẻ (đáy 308 + lề 8) và ghi chú (đỉnh 585 − lề 8) chỉ 261 px.
  const vong = hcn(50, 213, 274, 274), tam = { x: 187, y: 350 };
  const kq = chonCoVaDichChuyen([[vong], [hcn(170, 333, 34, 34)]], tam, [hcn(8, 8, 300, 300), hcn(130, 585, 237, 50)], KHUNG, 8, 0.5, 0.05)!;
  assert.equal(kq.muc, 0);
  assert.equal(kq.heSo, 0.95); // lớn nhất vừa khe: 274 × 0,95 = 260 ≤ 261
  assert.ok(274 * kq.heSo <= 577 - 316);
  // Khe quá hẹp → cỡ nhỏ nhất, lùi về mức 1 (giữ tâm + tay nắm).
  const hep = chonCoVaDichChuyen([[vong], [hcn(170, 333, 34, 34)]], tam, [hcn(8, 8, 300, 520), hcn(0, 600, 375, 100)], KHUNG, 8, 0.5, 0.05)!;
  assert.deepEqual([hep.heSo, hep.muc], [0.5, 1]);
});
