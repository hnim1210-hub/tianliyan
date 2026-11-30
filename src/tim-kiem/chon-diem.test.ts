import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chonDiemCham, khoangCachM, type Diem } from './chon-diem.ts';

const DINH: Diem = { lng: 103.77528, lat: 22.30306 };
const PHIA_SAU: Diem = { lng: 103.77528, lat: 22.3716 }; // ~7,6 km về phía Bắc (sau đỉnh)
const NHIN_BAC = 0; // camera ở phía Nam, nhìn lên Bắc

test('khoangCachM: 0,01° vĩ ≈ 1,1 km; 0,01° kinh ở vĩ 22° ≈ 1,03 km', () => {
  assert.ok(Math.abs(khoangCachM({ lng: 0, lat: 22 }, { lng: 0, lat: 22.01 }) - 1105) < 10);
  assert.ok(Math.abs(khoangCachM({ lng: 103, lat: 22 }, { lng: 103.01, lat: 22 }) - 1032) < 15);
});

const d = (p: Diem, banKinh: number) => ({ ...p, banKinh });
const SUON_TRUOC: Diem = { lng: DINH.lng, lat: DINH.lat - 0.0012 }; // ~130 m trước đỉnh (gần camera hơn)

test('các điểm quanh ngón tay gần nhau → dùng đúng điểm chạm, không báo mơ hồ', () => {
  const vong = [0, 1, 2, 3].map((k) => d({ lng: DINH.lng + k * 1e-4, lat: DINH.lat + 1e-4 }, 8));
  const r = chonDiemCham(DINH, vong, NHIN_BAC, 500);
  assert.equal(r.moHo, false);
  assert.deepEqual(r.diem, DINH);
});

test('chạm đúng đỉnh dù vòng dò có điểm lọt ra sau đỉnh → giữ đúng điểm chạm (đo chính xác), không báo', () => {
  const r = chonDiemCham(DINH, [d(PHIA_SAU, 16), d(SUON_TRUOC, 16), d(PHIA_SAU, 8)], NHIN_BAC, 500);
  assert.equal(r.moHo, false);
  assert.deepEqual(r.diem, DINH);
});

test('chạm trúng mép đỉnh: tia lướt qua đỉnh rơi ra sau 7,6 km → lấy điểm của đỉnh sát ngón tay nhất + báo mơ hồ', () => {
  const vong = [d(DINH, 8), d(SUON_TRUOC, 16), d(PHIA_SAU, 16), d(PHIA_SAU, 8), d(SUON_TRUOC, 8)];
  const r = chonDiemCham(PHIA_SAU, vong, NHIN_BAC, 500);
  assert.equal(r.moHo, true);
  // trong nhóm gần (đỉnh + sườn trước) chọn điểm có bán kính nhỏ nhất; hai điểm bán kính 8 → điểm đầu tiên (đỉnh)
  assert.ok(khoangCachM(r.diem, DINH) < 200, 'phải chọn điểm trên đỉnh/sườn trước, không phải điểm sau lưng đỉnh');
  assert.ok(khoangCachM(r.diem, PHIA_SAU) > 5000);
});

test('chạm hoàn toàn vào bầu trời/xa phía sau mà không có gì gần → báo mơ hồ nhưng vẫn là điểm trong nhóm gần', () => {
  const r = chonDiemCham(PHIA_SAU, [d(PHIA_SAU, 8), d(DINH, 16)], NHIN_BAC, 500);
  assert.equal(r.moHo, true);
  assert.deepEqual({ lng: r.diem.lng, lat: r.diem.lat }, DINH);
});

test('hướng nhìn khác: nhìn về Đông thì điểm phía Tây là điểm gần camera', () => {
  const taySau = { lng: DINH.lng - 0.07, lat: DINH.lat };
  const donSau = { lng: DINH.lng + 0.07, lat: DINH.lat };
  const r = chonDiemCham(donSau, [d(taySau, 16), d(donSau, 8)], 90, 500);
  assert.equal(r.moHo, true);
  assert.deepEqual({ lng: r.diem.lng, lat: r.diem.lat }, taySau);
});

test('điểm hỏng (NaN) bị bỏ qua, không làm sai kết quả', () => {
  const r = chonDiemCham(DINH, [d({ lng: Number.NaN, lat: 1 }, 8)], NHIN_BAC, 500);
  assert.equal(r.moHo, false);
  assert.deepEqual(r.diem, DINH);
});
