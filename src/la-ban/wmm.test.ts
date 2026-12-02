import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CA_KIEM_NOAA } from './du-lieu-test/ca-kiem-wmm2025.ts';
import { doLechTuNam, namThapPhan, tinhDoLech } from './wmm.ts';

test('khớp 100 ca kiểm chính thức WMM2025 của NOAA (sai ≤ 0,01°, bảng làm tròn 2 số lẻ)', () => {
  for (const [nam, cao, lat, lng, D] of CA_KIEM_NOAA) {
    const d = doLechTuNam(lat, lng, nam, cao);
    assert.ok(Math.abs(d - D) <= 0.0051, `${nam} ${cao} km ${lat},${lng}: ${d.toFixed(4)} ≠ ${D}`);
  }
});

// Giá trị lấy từ máy tính WMM của NOAA (ngdc.noaa.gov/geomag-web, model WMM-2025, cao độ 0, ngày 02/12/2026 = 2026.9178).
const NOAA_VIET_NAM: [string, number, number, number][] = [
  ['Hà Nội', 21.0285, 105.8542, -1.73865],
  ['Đà Lạt', 11.9404, 108.4583, -0.91202],
  ['Fansipan', 22.3033, 103.775, -1.58883],
];
for (const [ten, lat, lng, D] of NOAA_VIET_NAM)
  test(`độ lệch tại ${ten} khớp máy tính NOAA (sai ≤ 0,1°)`, () => {
    const kq = tinhDoLech(lat, lng, new Date(2026, 11, 2, 6, 0));
    assert.ok(Math.abs(kq.doLech - D) <= 0.1, `${kq.doLech} ≠ ${D}`);
    assert.ok(Math.abs(kq.doLech - D) <= 0.005, `chặt hơn: ${kq.doLech} ≠ ${D}`);
    assert.equal(kq.phienBan, 'WMM2025');
    assert.equal(kq.ngay, '2026-12-02');
    assert.equal(kq.ngoaiHan, false);
  });

test('năm thập phân giống NOAA', () => {
  assert.equal(namThapPhan(new Date(2026, 11, 2, 0, 30)).toFixed(4), '2026.9178');
  assert.equal(namThapPhan(new Date(2026, 11, 2, 23, 59)).toFixed(4), '2026.9178');
  assert.equal(namThapPhan(new Date(2025, 0, 1, 23, 59)), 2025);
  assert.equal(namThapPhan(new Date(2028, 11, 31, 12)), 2028 + 365 / 366);
});

test('cảnh báo hết hạn mô hình sau 31/12/2029', () => {
  assert.equal(tinhDoLech(21, 105, new Date(2029, 11, 31, 23, 0)).ngoaiHan, false);
  assert.equal(tinhDoLech(21, 105, new Date(2030, 0, 1, 0, 30)).ngoaiHan, true);
  assert.equal(tinhDoLech(21, 105, new Date(2024, 11, 31, 12)).ngoaiHan, true);
});

test('đầu vào hỏng → NaN', () => {
  assert.ok(Number.isNaN(doLechTuNam(NaN, 105, 2026)));
});
