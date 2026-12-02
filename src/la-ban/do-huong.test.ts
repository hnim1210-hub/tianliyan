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

// Mô hình camera thu nhỏ của bản đồ Web Mercator: xoay (bearing) quanh tâm màn hình rồi nghiêng (pitch) có phối cảnh.
// Kéo tia = lấy điểm màn hình dưới ngón tay → chiếu ngược ra điểm mặt đất → phương vị từ tâm la bàn tới điểm đó.
// Kiểm thật trên MapLibre: scripts/kiem-la-ban.mjs (xoay 70°/−130°, nghiêng 60°/30°).
function camera(tamBanDo: { lng: number; lat: number }, zoom: number, bearing: number, pitch: number) {
  const tl = (512 * 2 ** zoom) / 360; // px mỗi độ kinh
  const merc = (lat: number) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
  const latTu = (y: number) => (Math.atan(Math.exp((y * Math.PI) / 180)) * 360) / Math.PI - 90;
  const b = (bearing * Math.PI) / 180, p = (pitch * Math.PI) / 180, D = 800; // khoảng cách camera (px)
  return {
    project(ll: { lng: number; lat: number }) {
      const x = (ll.lng - tamBanDo.lng) * tl, y = -(merc(ll.lat) - merc(tamBanDo.lat)) * tl; // y xuống
      const xr = x * Math.cos(b) + y * Math.sin(b), yr = -x * Math.sin(b) + y * Math.cos(b); // xoay
      const sau = D - yr * Math.sin(p); // nghiêng: phía trên màn hình xa hơn
      return { x: (xr * D) / sau, y: (yr * Math.cos(p) * D) / sau };
    },
    unproject(m: { x: number; y: number }) {
      const yr = (m.y * D) / (D * Math.cos(p) + m.y * Math.sin(p));
      const xr = (m.x * (D - yr * Math.sin(p))) / D;
      const x = xr * Math.cos(b) - yr * Math.sin(b), y = xr * Math.sin(b) + yr * Math.cos(b);
      return { lng: tamBanDo.lng + x / tl, lat: latTu(merc(tamBanDo.lat) - y / tl) };
    },
  };
}

test('kéo tia tới cùng một điểm mặt đất → cùng góc, dù bản đồ xoay/nghiêng thế nào', () => {
  const tam = { lng: 105.85, lat: 21.03 };
  const dich = { lng: 105.856, lat: 21.025 }; // điểm đất người dùng kéo tia tới
  const chuan = phuongVi(tam, dich);
  for (const bearing of [0, 37, 90, -130, 179])
    for (const pitch of [0, 30, 60]) {
      const cam = camera({ lng: 105.851, lat: 21.031 }, 15, bearing, pitch);
      const mh = cam.project(dich); // ngón tay đặt đúng chỗ điểm đất hiện trên màn hình
      // Góc trên MÀN HÌNH thì đổi theo bearing/pitch…
      const c = cam.project(tam);
      const gocManHinh = (Math.atan2(mh.x - c.x, -(mh.y - c.y)) * 180) / Math.PI;
      if (bearing !== 0) assert.ok(Math.abs(((gocManHinh - chuan + 540) % 360) - 180) > 1);
      // …nhưng góc la bàn (qua điểm mặt đất) thì không.
      gan(phuongVi(tam, cam.unproject(mh)), chuan, 1e-6);
    }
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
  assert.equal(dinhDangDoLech(-1.73865), '−1,7° (Tây)');
  assert.equal(dinhDangDoLech(0.3), '+0,3° (Đông)');
  assert.equal(dinhDangDoLech(0.01), '0,0°');
});
