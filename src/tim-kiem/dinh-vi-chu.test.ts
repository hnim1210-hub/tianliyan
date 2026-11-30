import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chuLoiDinhVi, chuSaiSo, HAN_GIO_DINH_VI_MS, NGUONG_SAI_SO_CAO_M } from './dinh-vi-chu.ts';

test('lỗi định vị: từ chối quyền / không có vị trí / hết giờ / không rõ — bốn câu khác nhau, có hướng dẫn', () => {
  const c = [1, 2, 3, undefined].map(chuLoiDinhVi);
  assert.equal(new Set(c).size, 4);
  assert.match(c[0], /từ chối quyền/);
  assert.match(c[1], /GPS|mạng định vị/);
  assert.match(c[2], new RegExp(`${HAN_GIO_DINH_VI_MS / 1000} giây`));
});

test('sai số: luôn hiện số mét; sai số lớn (chỉ WiFi) có cảnh báo tham khảo', () => {
  assert.equal(chuSaiSo(12.4), 'Sai số định vị ±12 m.');
  assert.match(chuSaiSo(NGUONG_SAI_SO_CAO_M), /^Sai số định vị ±100 m\.$/); // đúng ngưỡng: chưa cảnh báo
  const cao = chuSaiSo(1850);
  assert.match(cao, /±1\u202f850 m/);
  assert.match(cao, /WiFi/);
  assert.match(cao, /tham khảo/);
});
