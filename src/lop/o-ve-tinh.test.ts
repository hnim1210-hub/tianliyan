import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ANH_CHUA_CO_DU_LIEU,
  LoiOVeTinh,
  docToaDo,
  laAnhChuaCoDuLieu,
  oToTien,
  phanLoaiPhanHoi,
  taoBoTaiOVeTinh,
  themBlankTile,
  urlO,
} from './o-ve-tinh.ts';

const GOC = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile';

test('phân loại phản hồi: chỉ 404 là thiếu vùng phủ; khóa/hạn mức/5xx/không phải ảnh là lỗi', () => {
  assert.equal(phanLoaiPhanHoi(200, 'image/jpeg'), 'anh');
  assert.equal(phanLoaiPhanHoi(200, 'image/png'), 'anh');
  assert.equal(phanLoaiPhanHoi(404, 'text/html'), 'thieu');
  for (const s of [401, 403, 429, 498, 499, 500, 502, 503]) assert.equal(phanLoaiPhanHoi(s, 'image/jpeg'), 'loi', String(s));
  assert.equal(phanLoaiPhanHoi(200, 'application/json'), 'loi'); // JSON lỗi token (498) kèm mã 200
  assert.equal(phanLoaiPhanHoi(200, null), 'loi');
});

test('ô tổ tiên: đúng ô và đúng phần cần cắt', () => {
  assert.deepEqual(oToTien({ z: 19, x: 420097, y: 244627 }, 1), {
    o: { z: 18, x: 210048, y: 122313 },
    trai: 0.5,
    tren: 0.5,
    canh: 0.5,
  });
  assert.deepEqual(oToTien({ z: 20, x: 8, y: 9 }, 2), { o: { z: 18, x: 2, y: 2 }, trai: 0, tren: 0.25, canh: 0.25 });
  // z20 → z17: 8×8 ô con, ô (7, 3) trong khối
  const t = oToTien({ z: 20, x: 8 * 5 + 7, y: 8 * 2 + 3 }, 3);
  assert.deepEqual(t, { o: { z: 17, x: 5, y: 2 }, trai: 7 / 8, tren: 3 / 8, canh: 1 / 8 });
  // Mọi ô con của một ô tổ tiên phủ kín, không chồng nhau.
  const vung = new Set<string>();
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const v = oToTien({ z: 10, x: 40 + x, y: 80 + y }, 2);
    assert.deepEqual(v.o, { z: 8, x: 10, y: 20 });
    vung.add(`${v.trai},${v.tren}`);
  }
  assert.equal(vung.size, 16);
});

test('URL ô ArcGIS: đọc z/y/x, đổi ô giữ tham số, thêm blankTile=false một lần', () => {
  const u = `${GOC}/19/244627/420097?token=abc`;
  assert.deepEqual(docToaDo(u), { z: 19, y: 244627, x: 420097 });
  assert.equal(urlO(u, { z: 18, x: 210048, y: 122313 }), `${GOC}/18/122313/210048?token=abc`);
  assert.equal(themBlankTile(u), u + '&blankTile=false');
  assert.equal(themBlankTile(`${GOC}/1/2/3`), `${GOC}/1/2/3?blankTile=false`);
  assert.equal(themBlankTile(u + '&blankTile=false'), u + '&blankTile=false');
  assert.equal(docToaDo('https://vi-du.vn/anh.jpg'), null);
});

test('nhận ra ảnh "Map data not yet available" của Esri (kích thước + SHA-256)', async () => {
  const p = readFileSync(new URL('./du-lieu-test/esri-chua-co-du-lieu.jpg', import.meta.url));
  assert.equal(p.byteLength, ANH_CHUA_CO_DU_LIEU[0].co);
  assert.equal(await laAnhChuaCoDuLieu(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength)), true);
  // Cùng kích thước nhưng khác nội dung (ô thật nhỏ) → không phải
  const khac = new Uint8Array(p.byteLength).fill(7);
  assert.equal(await laAnhChuaCoDuLieu(khac.buffer), false);
  assert.equal(await laAnhChuaCoDuLieu(new ArrayBuffer(10)), false);
});

/** fetch giả: ô có dữ liệu tới zToiDa (ảnh 'image/jpeg'), sâu hơn → 404 hoặc ảnh "chưa có dữ liệu". */
function fetchGia(zToiDa: number, kieu: '404' | 'anh-trong' | number = '404') {
  const da: string[] = [];
  const trong = readFileSync(new URL('./du-lieu-test/esri-chua-co-du-lieu.jpg', import.meta.url));
  const f = async (url: string) => {
    da.push(url);
    const o = docToaDo(url)!;
    if (typeof kieu === 'number') return new Response('x', { status: kieu });
    if (o.z <= zToiDa) return new Response(new Uint8Array([1, 2, 3, o.z]), { headers: { 'content-type': 'image/jpeg' } });
    if (kieu === 'anh-trong') return new Response(trong, { headers: { 'content-type': 'image/jpeg' } });
    return new Response('not found', { status: 404, headers: { 'content-type': 'text/html' } });
  };
  return { f, da };
}

// Node không có createImageBitmap/OffscreenCanvas: giả lập đủ để ghi lại phép cắt.
const catDaGoi: number[][] = [];
Object.assign(globalThis, {
  createImageBitmap: async (b: Blob) => ({ width: 256, height: 256, z: new Uint8Array(await b.arrayBuffer())[3] }),
  OffscreenCanvas: class {
    w: number;
    constructor(w: number) {
      this.w = w;
    }
    getContext() {
      return { drawImage: (_a: unknown, ...so: number[]) => catDaGoi.push(so) };
    }
    transferToImageBitmap() {
      return { width: this.w, phongTo: true };
    }
  },
});

test('ô vượt vùng phủ (404) → ô tổ tiên gần nhất có thật, cắt đúng phần, mọi yêu cầu có blankTile=false', async () => {
  const { f, da } = fetchGia(17);
  const tai = taoBoTaiOVeTinh({ fetch: f });
  catDaGoi.length = 0;
  const kq = await tai(`${GOC}/20/${8 * 2 + 3}/${8 * 5 + 7}?token=k`);
  assert.equal(kq.loai, 'phong-to');
  assert.equal(kq.loai === 'phong-to' && kq.doSau, 3);
  assert.deepEqual(da.map((u) => docToaDo(u)!.z), [20, 19, 18, 17]);
  assert.ok(da.every((u) => u.includes('token=k') && u.endsWith('&blankTile=false')));
  assert.deepEqual(catDaGoi[0], [(7 / 8) * 256, (3 / 8) * 256, 32, 32, 0, 0, 256, 256]);
  // Ô bên cạnh cùng ô tổ tiên: không tải lại z19/z18/z17 nhiều lần hơn cần (bộ đệm).
  await tai(`${GOC}/20/${8 * 2 + 3}/${8 * 5 + 6}?token=k`);
  assert.deepEqual(da.slice(4).map((u) => docToaDo(u)!.z), [20]);
});

test('Esri bỏ qua blankTile, trả ảnh "chưa có dữ liệu" (200) → cũng lùi lên ô tổ tiên', async () => {
  const { f, da } = fetchGia(18, 'anh-trong');
  const kq = await taoBoTaiOVeTinh({ fetch: f })(`${GOC}/19/244627/420097`);
  assert.equal(kq.loai, 'phong-to');
  assert.equal(da.length, 2);
});

test('ô có thật → trả nguyên dữ liệu gốc', async () => {
  const { f, da } = fetchGia(19);
  const kq = await taoBoTaiOVeTinh({ fetch: f })(`${GOC}/19/244627/420097`);
  assert.equal(kq.loai, 'goc');
  assert.equal(da.length, 1);
});

test('lỗi thật (403, 498, 503) → LoiOVeTinh, kể cả khi xảy ra ở ô tổ tiên', async () => {
  for (const s of [403, 498, 503]) {
    const { f } = fetchGia(17, s);
    await assert.rejects(taoBoTaiOVeTinh({ fetch: f })(`${GOC}/19/1/1`), (e: unknown) => e instanceof LoiOVeTinh && e.status === s);
  }
  // Ô z19 404, ô tổ tiên z18 503 → lỗi (không nuốt lỗi dịch vụ)
  let n = 0;
  const f = async () => (++n === 1 ? new Response('', { status: 404 }) : new Response('', { status: 503 }));
  await assert.rejects(taoBoTaiOVeTinh({ fetch: f })(`${GOC}/19/1/1`), (e: unknown) => e instanceof LoiOVeTinh && e.status === 503);
});

test('không có ảnh ở mọi cấp: ở vùng phủ toàn cầu (≤ z10) là lỗi dịch vụ; ở z cao là ô trống', async () => {
  const hetSach = async () => new Response('', { status: 404 });
  await assert.rejects(taoBoTaiOVeTinh({ fetch: hetSach })(`${GOC}/12/1600/1600`), LoiOVeTinh);
  assert.deepEqual(await taoBoTaiOVeTinh({ fetch: hetSach })(`${GOC}/20/1600/1600`), { loai: 'trong' });
});

test('báo kết quả cho bộ đếm EOX: 404 thiếu vùng phủ không báo; ảnh → true; lỗi thật / cạn ở vùng phủ toàn cầu → false', async () => {
  const bao: boolean[] = [];
  const ghi = (ok: boolean) => bao.push(ok);
  await taoBoTaiOVeTinh({ fetch: fetchGia(17).f, ghiKetQua: ghi })(`${GOC}/20/1/1`);
  assert.deepEqual(bao, [true]); // z20, z19, z18 = 404 (không báo), z17 = ảnh
  bao.length = 0;
  await assert.rejects(taoBoTaiOVeTinh({ fetch: fetchGia(17, 403).f, ghiKetQua: ghi })(`${GOC}/19/1/1`));
  assert.deepEqual(bao, [false]);
  bao.length = 0;
  await assert.rejects(taoBoTaiOVeTinh({ fetch: async () => new Response('', { status: 404 }), ghiKetQua: ghi })(`${GOC}/12/1/1`));
  assert.deepEqual(bao, [false]);
  bao.length = 0;
  await assert.rejects(taoBoTaiOVeTinh({ fetch: async () => Promise.reject(new TypeError('mạng')), ghiKetQua: ghi })(`${GOC}/12/1/1`));
  assert.deepEqual(bao, [false]);
});
