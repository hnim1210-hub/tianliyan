import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chonDiemCham, khoangCachM, type Diem, type TuyChonChon } from './chon-diem.ts';

const DINH: Diem = { lng: 103.77528, lat: 22.30306 };
const PHIA_SAU: Diem = { lng: 103.77528, lat: 22.3716 }; // ~7,6 km về phía Bắc (sau đỉnh)
const SUON_TRUOC: Diem = { lng: DINH.lng, lat: DINH.lat - 0.0012 }; // ~130 m trước đỉnh (gần camera hơn)
const d = (p: Diem, banKinh: number) => ({ ...p, banKinh });
const toaDo = (p: Diem) => ({ lng: p.lng, lat: p.lat });

/** Cao độ giả: đỉnh/sườn trước cao, phía sau thấp. */
const caoNui = (p: Diem) => (khoangCachM(p, PHIA_SAU) < 1000 ? 2250 : 3100);
const goc: TuyChonChon = { huongNhinDo: 0, nguongM: 500, cao: caoNui, nghiengDo: 60 };

test('khoangCachM: 0,01° vĩ ≈ 1,1 km; 0,01° kinh ở vĩ 22° ≈ 1,03 km', () => {
  assert.ok(Math.abs(khoangCachM({ lng: 0, lat: 22 }, { lng: 0, lat: 22.01 }) - 1105) < 10);
  assert.ok(Math.abs(khoangCachM({ lng: 103, lat: 22 }, { lng: 103.01, lat: 22 }) - 1032) < 15);
});

test('các điểm quanh ngón tay gần nhau → dùng đúng điểm chạm, không báo', () => {
  const vong = [0, 1, 2, 3].map((k) => d({ lng: DINH.lng + k * 1e-4, lat: DINH.lat + 1e-4 }, 8));
  const r = chonDiemCham(DINH, vong, goc);
  assert.equal(r.kieu, 'ro');
  assert.deepEqual(r.diem, DINH);
});

test('chạm đúng đỉnh dù vòng dò có điểm lọt ra sau đỉnh → giữ đúng điểm chạm, không báo', () => {
  const r = chonDiemCham(DINH, [d(PHIA_SAU, 16), d(SUON_TRUOC, 16), d(PHIA_SAU, 8)], goc);
  assert.equal(r.kieu, 'ro');
  assert.deepEqual(r.diem, DINH);
});

test('chạm trúng mép đỉnh: tia lướt qua đỉnh rơi ra sau 7,6 km, có vật che cao hơn phía trước → dời lên sườn núi + báo chan-troi', () => {
  const vong = [d(DINH, 8), d(SUON_TRUOC, 16), d(PHIA_SAU, 16), d(PHIA_SAU, 8), d(SUON_TRUOC, 8)];
  const r = chonDiemCham(PHIA_SAU, vong, goc);
  assert.equal(r.kieu, 'chan-troi');
  assert.ok(khoangCachM(r.diem, DINH) < 200, 'phải chọn điểm trên đỉnh/sườn trước');
  assert.ok(khoangCachM(r.diem, PHIA_SAU) > 5000);
});

test('điểm được chọn lệch điểm chạm < 100 m thì không báo (chạm ngay đỉnh)', () => {
  // Ngưỡng nhỏ (zoom cao): nhóm gần nằm sát điểm chạm chính (≈ 20 m) dù có vật che.
  const sat = { lng: DINH.lng, lat: DINH.lat - 0.0002 }; // ~22 m
  const r = chonDiemCham(DINH, [d(sat, 8)], { ...goc, nguongM: 10, cao: () => null });
  assert.equal(r.kieu, 'ro');
  const r2 = chonDiemCham(DINH, [d(sat, 8)], { ...goc, nguongM: 10, cao: (p) => (p === sat ? 3200 : 3100) });
  assert.equal(r2.kieu, 'ro');
  assert.deepEqual(r2.diem, DINH);
});

test('đất phẳng sát chân trời (nghiêng 85°): không có vật che → đọc đúng điểm chạm và báo xien, KHÔNG dời 4,7–19 km', () => {
  const xa: Diem = { lng: 105.5, lat: 10.4 };
  const gan: Diem = { lng: 105.5, lat: 10.3 }; // gần camera hơn ~11 km nhưng cùng độ cao (đồng bằng)
  const vong = [d(gan, 8), d(gan, 16), d(xa, 16)];
  const r = chonDiemCham(xa, vong, { huongNhinDo: 0, nguongM: 500, cao: () => 3, nghiengDo: 85 });
  assert.equal(r.kieu, 'xien');
  assert.deepEqual(toaDo(r.diem), xa);
});

test('đất phẳng ở nghiêng vừa (60°) và không có vật che: không báo gì, đọc đúng điểm chạm', () => {
  const xa: Diem = { lng: 105.5, lat: 10.4 };
  const gan: Diem = { lng: 105.5, lat: 10.3 };
  const r = chonDiemCham(xa, [d(gan, 16)], { huongNhinDo: 0, nguongM: 500, cao: () => 3, nghiengDo: 60 });
  assert.equal(r.kieu, 'ro');
  assert.deepEqual(toaDo(r.diem), xa);
});

test('chưa biết cao độ (ô địa hình chưa tải): không đoán là có vật che; nghiêng lớn thì báo xien', () => {
  const r = chonDiemCham(PHIA_SAU, [d(DINH, 8)], { huongNhinDo: 0, nguongM: 500, cao: () => null, nghiengDo: 80 });
  assert.equal(r.kieu, 'xien');
  assert.deepEqual(toaDo(r.diem), PHIA_SAU);
});

test('điểm chạm cách tâm bản đồ xa bất thường (sát chân trời cực xa) → xien, không dời', () => {
  const r = chonDiemCham(PHIA_SAU, [d(DINH, 8)], { ...goc, xaBatThuong: true });
  assert.equal(r.kieu, 'xien');
  assert.deepEqual(toaDo(r.diem), PHIA_SAU);
});

test('hướng nhìn khác: nhìn về Đông thì điểm phía Tây là điểm gần camera', () => {
  const taySau = { lng: DINH.lng - 0.07, lat: DINH.lat };
  const donSau = { lng: DINH.lng + 0.07, lat: DINH.lat };
  const cao = (p: Diem) => (p.lng < DINH.lng ? 3000 : 100);
  const r = chonDiemCham(donSau, [d(taySau, 16), d(donSau, 8)], { huongNhinDo: 90, nguongM: 500, cao, nghiengDo: 60 });
  assert.equal(r.kieu, 'chan-troi');
  assert.deepEqual(toaDo(r.diem), taySau);
});

test('điểm hỏng (NaN) bị bỏ qua, không làm sai kết quả', () => {
  const r = chonDiemCham(DINH, [d({ lng: Number.NaN, lat: 1 }, 8)], goc);
  assert.equal(r.kieu, 'ro');
  assert.deepEqual(r.diem, DINH);
});
