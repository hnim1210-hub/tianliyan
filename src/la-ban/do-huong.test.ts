import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dinhDangDoLech, phuongVi, taoKetQuaDoHuong } from './do-huong.ts';
import type { DoLech } from './wmm.ts';

const gan = (a: number, b: number, sai = 1e-9) => assert.ok(Math.abs(a - b) <= sai, `${a} ≠ ${b}`);
const HN = { lng: 105.8542, lat: 21.0285 };

test('phương vị Mercator: 4 hướng chính, đường chéo, qua kinh tuyến 180', () => {
  gan(phuongVi(HN, { lng: HN.lng, lat: HN.lat + 0.01 }), 0);
  gan(phuongVi(HN, { lng: HN.lng + 0.01, lat: HN.lat }), 90);
  gan(phuongVi(HN, { lng: HN.lng, lat: HN.lat - 0.01 }), 180);
  gan(phuongVi(HN, { lng: HN.lng - 0.01, lat: HN.lat }), 270);
  gan(phuongVi({ lng: 0, lat: 0 }, { lng: 1, lat: 1 }), 45, 0.01);
  gan(phuongVi({ lng: 179.9, lat: 0 }, { lng: -179.9, lat: 0 }), 90);
  assert.ok(Number.isNaN(phuongVi(HN, HN)));
});

test('phương vị chỉ phụ thuộc 2 điểm trên mặt đất (không phụ thuộc góc xoay/nghiêng của bản đồ)', () => {
  // Cùng hai điểm → cùng một số, gọi bao nhiêu lần cũng vậy; hàm không nhận tham số nào của khung nhìn.
  assert.equal(phuongVi.length, 2);
  const b = { lng: 105.86, lat: 21.035 };
  assert.equal(phuongVi(HN, b), phuongVi({ ...HN }, { ...b }));
});

const LECH: DoLech = { doLech: -1.73865, ngay: '2026-12-02', phienBan: 'WMM2025', ngoaiHan: false };

test('bắc thật = bắc từ + độ lệch; sơn theo loại bắc đang chọn', () => {
  const that = taoKetQuaDoHuong(HN, 1, 'that', LECH)!;
  const tu = taoKetQuaDoHuong(HN, 1, 'tu', LECH)!;
  gan(that.goc, 1);
  gan(tu.goc, 2.73865);
  gan(tu.gocBacTu + tu.doLech, tu.gocBacThat);
  assert.equal(that.gocHienThi, '1,0°');
  assert.equal(tu.gocHienThi, '2,7°');
  assert.equal(that.son.dia, 'Tý');
  assert.equal(that.sonToa.dia, 'Ngọ');
  assert.deepEqual(
    [that.loaiBac, that.ngay, that.phienBanWmm, that.ngoaiHanWmm, that.doLech],
    ['that', '2026-12-02', 'WMM2025', false, -1.73865],
  );
  // Gần ranh: bắc thật 6,5° (Tý, Địa) → bắc từ 8,24° (Quý): đổi loại bắc đổi được sơn.
  assert.equal(taoKetQuaDoHuong(HN, 6.5, 'that', LECH)!.son.dia, 'Tý');
  assert.equal(taoKetQuaDoHuong(HN, 6.5, 'tu', LECH)!.son.dia, 'Quý');
  // Bắc từ quấn qua 0°: thật 359° với lệch đông +2° → từ 357°.
  gan(taoKetQuaDoHuong(HN, 359, 'tu', { ...LECH, doLech: 2 })!.goc, 357);
  gan(taoKetQuaDoHuong(HN, 1, 'tu', { ...LECH, doLech: 2 })!.goc, 359);
  assert.equal(taoKetQuaDoHuong(HN, NaN, 'that', LECH), null);
});

test('định dạng độ lệch', () => {
  assert.equal(dinhDangDoLech(-1.73865), '−1,7° (lệch Tây)');
  assert.equal(dinhDangDoLech(0.3), '+0,3° (lệch Đông)');
  assert.equal(dinhDangDoLech(0.01), '0,0°');
});
