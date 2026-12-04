// Test lấy mẫu + thống kê mặt cắt (GOAL C2): `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { taoBoDocCaoDo, toaDoO, type LayOCaoDo, type OCaoDo } from '../cao-do/doc-cao-do.ts';
import {
  SO_DIEM_TOI_DA,
  buocLayMau,
  diemGanNhat,
  doanThieu,
  khoangCachM,
  kinhDoLienMach,
  chiSoSauPhim,
  layMauMatCat,
  metMotDiemAnh,
  taoDiemMau,
  thongKe,
  type MatCat,
} from './tinh-mat-cat.ts';

const gan = (a: number, b: number, sai: number, ghi = '') => assert.ok(Math.abs(a - b) <= sai, `${ghi} ${a} ≠ ${b} ± ${sai}`);

/** Ô giả: cao độ = số thứ tự cột điểm ảnh toàn cầu × 0,1 m → mặt nghiêng lên đều về phía đông. Đếm số lần xin ô. */
function nguonNghieng() {
  const daXin: string[] = [];
  const layO: LayOCaoDo = async (z, x, y) => {
    daXin.push(`${z}/${x}/${y}`);
    const n = 512;
    const data = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = (x * n + i) * 0.1;
    return { width: n, height: n, data };
  };
  return { layO, daXin };
}

test('khoangCachM: 1° vĩ độ ≈ 111,2 km; cùng điểm = 0', () => {
  gan(khoangCachM([105, 21], [105, 22]), 111_195, 50);
  assert.equal(khoangCachM([105, 21], [105, 21]), 0);
});

test('metMotDiemAnh: đúng tỉ lệ theo vĩ độ (z12, ô 512)', () => {
  gan(metMotDiemAnh(0, 12, 512), 19.109, 0.001);
  gan(metMotDiemAnh(60, 12, 512), 19.109 / 2, 0.001);
  gan(metMotDiemAnh(22.3, 12, 512), 19.109 * Math.cos((22.3 * Math.PI) / 180), 0.001);
});

test('buocLayMau: bằng độ phân giải dữ liệu; đoạn dài thì giãn để ≤ SO_DIEM_TOI_DA điểm', () => {
  gan(buocLayMau(2000, 22, 12, 512), metMotDiemAnh(22, 12, 512), 1e-9);
  const dai = 200_000;
  assert.ok(dai / buocLayMau(dai, 22, 12, 512) + 1 <= SO_DIEM_TOI_DA + 1e-9);
});

test('taoDiemMau: hai đầu đúng A, B; khoảng cách tăng dần; tổng = haversine A–B; số điểm ≤ giới hạn', () => {
  const a = [103.70, 22.25] as const;
  const b = [103.85, 22.35] as const;
  const { diem, tong, buoc } = taoDiemMau(a, b, 12, 512);
  assert.deepEqual([diem[0].lng, diem[0].lat], [...a]);
  assert.deepEqual([diem.at(-1)!.lng, diem.at(-1)!.lat], [...b]);
  for (let i = 1; i < diem.length; i++) assert.ok(diem[i].d > diem[i - 1].d);
  gan(tong, khoangCachM(a, b), 1e-6, 'tổng');
  // Mọi điểm nằm trên đường tròn lớn: tổng hai đoạn A→P, P→B = A→B.
  for (const p of [diem[1], diem[Math.floor(diem.length / 2)], diem.at(-2)!])
    gan(khoangCachM(a, [p.lng, p.lat]) + khoangCachM([p.lng, p.lat], b), tong, 0.01, 'trên đường tròn lớn');
  gan(buoc, buocLayMau(khoangCachM(a, b), 22.3, 12, 512), 0.5, 'bước');
  assert.ok(diem.length <= SO_DIEM_TOI_DA);
  const xa = taoDiemMau([100, 10], [108, 22], 12, 512);
  assert.ok(xa.diem.length <= SO_DIEM_TOI_DA);
});

test('taoDiemMau: qua kinh tuyến 180° đi đường ngắn (179° Đ → 179° T ở vĩ độ 20 ≈ 209 km)', () => {
  const { diem, tong } = taoDiemMau([179, 20], [-179, 20], 12, 512);
  gan(tong, 209_000, 1000, 'tổng');
  assert.ok(diem.every((p) => Math.abs(p.lng) >= 178.99 && Math.abs(p.lng) <= 180), 'có điểm đi vòng qua kinh tuyến 0');
  const lien = kinhDoLienMach(diem.map((p) => p.lng));
  for (let i = 1; i < lien.length; i++) assert.ok(Math.abs(lien[i] - lien[i - 1]) < 0.1, 'đường vẽ không nhảy 360°');
  gan(lien.at(-1)!, 181, 1e-9);
});

test('layMauMatCat: số khớp bộ đọc cao độ chung tại từng điểm; mỗi ô chỉ xin một lần', async () => {
  const { layO, daXin } = nguonNghieng();
  const a = [105.80, 21.00] as const;
  const b = [105.95, 21.01] as const;
  const mc = await layMauMatCat(a, b, layO, 12, 512);
  assert.equal(mc.soDiemThieu, 0);
  assert.equal(mc.loiTai, false);
  assert.equal(new Set(daXin).size, daXin.length, 'xin trùng ô');
  const doc = taoBoDocCaoDo(nguonNghieng().layO, 12);
  for (const i of [0, 1, Math.floor(mc.diem.length / 2), mc.diem.length - 1]) {
    const p = mc.diem[i];
    assert.equal(p.caoDo, (await doc(p.lng, p.lat))!.caoDo);
  }
  // Mặt nghiêng lên về phía đông: A thấp nhất, B cao nhất.
  const tk = thongKe(mc)!;
  assert.equal(tk.thapNhat, mc.diem[0]);
  assert.equal(tk.caoNhat, mc.diem.at(-1));
  assert.equal(tk.chenhCao, Math.round(tk.caoNhat.caoDo!) - Math.round(tk.thapNhat.caoDo!));
  assert.equal(tk.chenhAB, tk.chenhCao);
});

test('layMauMatCat: ô không tải được → điểm null, loiTai, đoạn thiếu đúng chỗ', async () => {
  const { layO } = nguonNghieng();
  const xHong = Math.floor(toaDoO(105.90, 21, 12).x);
  const layOHong: LayOCaoDo = (z, x, y) => (x === xHong ? Promise.reject(new Error('404')) : layO(z, x, y));
  const mc = await layMauMatCat([105.80, 21.0], [106.0, 21.0], layOHong, 12, 512);
  assert.equal(mc.loiTai, true);
  assert.ok(mc.soDiemThieu > 0 && mc.soDiemThieu < mc.diem.length);
  const doan = doanThieu(mc);
  assert.equal(doan.length, 1);
  const thieu = mc.diem.filter((p) => p.caoDo === null);
  assert.ok(doan[0][0] <= thieu[0].d && doan[0][1] >= thieu.at(-1)!.d);
  assert.ok(thongKe(mc));
});

test('doanThieu: thiếu ở đầu, cuối và giữa; không thiếu → rỗng', () => {
  const mk = (cao: (number | null)[]): MatCat => ({
    a: [0, 0],
    b: [0, 0],
    diem: cao.map((c, i) => ({ d: i * 10, lng: 0, lat: 0, caoDo: c })),
    tongKhoangCach: (cao.length - 1) * 10,
    buoc: 10,
    z: 12,
    soDiemThieu: cao.filter((c) => c === null).length,
    loiTai: false,
  });
  assert.deepEqual(doanThieu(mk([1, 2, 3])), []);
  assert.deepEqual(doanThieu(mk([null, null, 3, 4, null, 6, null])), [
    [0, 15],
    [35, 45],
    [55, 60],
  ]);
  assert.equal(thongKe(mk([null, null])), null);
  const tk = thongKe(mk([null, 5, 9, 2, null]))!;
  assert.deepEqual([tk.caoNhat.caoDo, tk.thapNhat.caoDo, tk.chenhCao, tk.chenhAB], [9, 2, 7, null]);
  // Chênh tính từ số đã làm tròn đang hiện: 3106,4 → "3 106", 2008,6 → "2 009" ⇒ 1 097 (không phải round(1097,8) = 1 098).
  const lam = thongKe(mk([3106.4, 2008.6]))!;
  assert.equal(lam.chenhCao, 1097);
  assert.equal(lam.chenhAB, 2009 - 3106);
});

test('chiSoSauPhim: mặt cắt ít mẫu (< 100) – mũi tên đi đúng từng mẫu, không đứng yên; kẹp hai đầu', () => {
  const mk = (n: number, buoc: number) =>
    ({ diem: Array.from({ length: n }, (_, i) => ({ d: i * buoc, lng: 0, lat: 0, caoDo: 1 })) }) as unknown as MatCat;
  // Ca GM báo: 265 m ở Hà Nội ≈ 15 mẫu; bước cũ = tổng/100 = 2,65 m < nửa khoảng mẫu → bật về chỗ cũ.
  const it = mk(15, 18.9);
  let d: number | null = null;
  const daQua: number[] = [];
  for (let k = 0; k < 16; k++) {
    const i = chiSoSauPhim(it, d, 'sau');
    daQua.push(i);
    d = it.diem[i].d;
  }
  assert.deepEqual(daQua, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 14]);
  assert.equal(chiSoSauPhim(it, it.diem[5].d, 'truoc'), 4);
  assert.equal(chiSoSauPhim(it, 0, 'truoc'), 0);
  assert.equal(chiSoSauPhim(it, 37, 'cuoi'), 14);
  assert.equal(chiSoSauPhim(it, 120, 'dau'), 0);
  // Nhiều mẫu: mỗi phím ~1 % (1000 mẫu → 10 mẫu).
  const nhieu = mk(1000, 5);
  assert.equal(chiSoSauPhim(nhieu, nhieu.diem[100].d, 'sau'), 110);
});

test('diemGanNhat: chọn điểm mẫu gần nhất, kẹp hai đầu', () => {
  const mc = { diem: [0, 10, 20, 30].map((d) => ({ d, lng: d, lat: 0, caoDo: d })) } as unknown as MatCat;
  assert.equal(diemGanNhat(mc, -5).d, 0);
  assert.equal(diemGanNhat(mc, 14).d, 10);
  assert.equal(diemGanNhat(mc, 16).d, 20);
  assert.equal(diemGanNhat(mc, 99).d, 30);
});

test('Dữ liệu thật Fansipan: mặt cắt qua đỉnh có điểm cao nhất ≥ 3.100 m, ngay đỉnh', async () => {
  const fx = JSON.parse(readFileSync(new URL('../cao-do/du-lieu-test/fansipan-z12.json', import.meta.url), 'utf8'));
  const n = fx.kichThuocO;
  const data = new Float32Array(n * n).fill(Number.NaN);
  for (let j = 0; j < fx.cao; j++) for (let i = 0; i < fx.rong; i++) data[(fx.j0 + j) * n + fx.i0 + i] = fx.caoDo[j][i];
  const o: OCaoDo = { width: n, height: n, data };
  // Đoạn đông–tây ~370 m qua đỉnh, nằm gọn trong cửa sổ dữ liệu thật.
  const mc = await layMauMatCat([103.7737, 22.30306], [103.7773, 22.30306], async () => o, 12, 512);
  const tk = thongKe(mc)!;
  assert.equal(mc.soDiemThieu, 0);
  assert.ok(tk.caoNhat.caoDo! >= 3100, `cao nhất ${tk.caoNhat.caoDo}`);
  gan(tk.caoNhat.lng, 103.77528, 0.0006, 'vị trí đỉnh');
  assert.ok(tk.chenhCao > 50);
});
