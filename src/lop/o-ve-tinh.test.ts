import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ANH_CHUA_CO_DU_LIEU,
  LoiOVeTinh,
  SO_O_DEM,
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
  assert.equal(themBlankTile(`${GOC}/1/2/3?blankTile=true&token=k`), `${GOC}/1/2/3?blankTile=false&token=k`);
  assert.equal(themBlankTile(`${GOC}/1/2/3?BLANKTILE=1`), `${GOC}/1/2/3?BLANKTILE=false`);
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
  createImageBitmap: async (b: Blob) => ({ width: 256, height: 256, z: new Uint8Array(await b.arrayBuffer())[3], close() {} }),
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

test('Esri bỏ qua blankTile, trả ảnh "chưa có dữ liệu" (200) → cũng lùi lên ô tổ tiên, và KHÔNG tính là thành công', async () => {
  const { f, da } = fetchGia(18, 'anh-trong');
  const bao: Promise<boolean | null>[] = [];
  const kq = await taoBoTaiOVeTinh({ fetch: f, ghiKetQua: (p) => bao.push(p) })(`${GOC}/19/244627/420097`);
  assert.equal(kq.loai, 'phong-to');
  assert.equal(da.length, 2);
  assert.deepEqual(await Promise.all(bao), [null, true]);
});

test('ô có thật → trả ảnh đã giải mã', async () => {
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

test('lùi tìm tới z10 (không dừng ở 6 cấp): z20 → ô z13 thật; không có tới z10 → lỗi', async () => {
  const { f, da } = fetchGia(13);
  const kq = await taoBoTaiOVeTinh({ fetch: f })(`${GOC}/20/1600/1600`);
  assert.equal(kq.loai === 'phong-to' && kq.doSau, 7);
  assert.equal(da.length, 8);
  const hetSach = fetchGia(-1);
  await assert.rejects(taoBoTaiOVeTinh({ fetch: hetSach.f })(`${GOC}/20/1600/1600`), (e: unknown) => e instanceof LoiOVeTinh && e.status === 404);
  assert.deepEqual(hetSach.da.map((u) => docToaDo(u)!.z), [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10]);
  await assert.rejects(taoBoTaiOVeTinh({ fetch: fetchGia(-1).f })(`${GOC}/8/1/1`), LoiOVeTinh); // ≤ z10 mà 404 → lỗi ngay
});

test('báo kết quả theo thứ tự gửi: 404 / ảnh "chưa có dữ liệu" → null; ảnh thật → true; lỗi thật / cạn tới z10 → false', async () => {
  const bao: Promise<boolean | null>[] = [];
  const ghi = (p: Promise<boolean | null>) => bao.push(p);
  await taoBoTaiOVeTinh({ fetch: fetchGia(17).f, ghiKetQua: ghi })(`${GOC}/20/1/1`);
  assert.deepEqual(await Promise.all(bao), [null, null, null, true]);
  bao.length = 0;
  await assert.rejects(taoBoTaiOVeTinh({ fetch: fetchGia(17, 403).f, ghiKetQua: ghi })(`${GOC}/19/1/1`));
  assert.deepEqual(await Promise.all(bao), [false]);
  bao.length = 0;
  await assert.rejects(taoBoTaiOVeTinh({ fetch: fetchGia(-1).f, ghiKetQua: ghi })(`${GOC}/12/1/1`));
  assert.deepEqual(await Promise.all(bao), [null, null, null, false]);
  bao.length = 0;
  await assert.rejects(taoBoTaiOVeTinh({ fetch: async () => Promise.reject(new TypeError('mạng')), ghiKetQua: ghi })(`${GOC}/12/1/1`));
  assert.deepEqual(await Promise.all(bao), [false]);
});

/** fetch giả có trễ, tôn trọng AbortSignal; ghi lại các lần bị huỷ. */
function fetchCham(zToiDa: number) {
  const da: string[] = [];
  const huy: string[] = [];
  const f = (url: string, signal?: AbortSignal) =>
    new Promise<Response>((res, rej) => {
      da.push(url);
      const o = docToaDo(url)!;
      let xong = false;
      const t = setTimeout(
        () =>
          (xong = true) &&
          res(
            o.z <= zToiDa
              ? new Response(new Uint8Array([1, 2, 3, o.z]), { headers: { 'content-type': 'image/jpeg' } })
              : new Response('', { status: 404 }),
          ),
        o.z <= zToiDa ? 80 : 5, // ô có ảnh về chậm → đủ thời gian để các ô con cùng chờ
      );
      signal?.addEventListener('abort', () => {
        if (xong) return; // đã trả lời xong: huỷ muộn không tính
        clearTimeout(t);
        huy.push(url);
        rej(signal.reason);
      });
    });
  return { f, da, huy };
}

test('huỷ: ô tổ tiên dùng chung chỉ bị huỷ khi MỌI ô con đã huỷ; kết quả bị huỷ không tính', async () => {
  const { f, da, huy } = fetchCham(18);
  const bao: Promise<boolean | null>[] = [];
  const tai = taoBoTaiOVeTinh({ fetch: f, ghiKetQua: (p) => bao.push(p) });
  const a = new AbortController();
  const b = new AbortController();
  const pa = tai(`${GOC}/19/0/0`, a.signal);
  const pb = tai(`${GOC}/19/0/1`, b.signal);
  // Đợi tới khi cả hai đang chờ ô z18 chung.
  while (!da.some((u) => docToaDo(u)!.z === 18)) await new Promise((r) => setTimeout(r, 5));
  await new Promise((r) => setTimeout(r, 20));
  a.abort();
  await assert.rejects(pa, (e: unknown) => (e as Error).name === 'AbortError');
  assert.equal(huy.length, 0); // b vẫn chờ → không huỷ lần tải chung
  const kb = await pb;
  assert.equal(kb.loai === 'phong-to' && kb.doSau, 1);
  assert.equal(da.filter((u) => docToaDo(u)!.z === 18).length, 1);
  // Cả hai ô con huỷ → lần tải chung bị huỷ, không tính vào bộ đếm.
  const c = new AbortController();
  const d = new AbortController();
  bao.length = 0;
  const pc = tai(`${GOC}/19/4/0`, c.signal);
  const pd = tai(`${GOC}/19/4/1`, d.signal);
  while (da.filter((u) => docToaDo(u)!.z === 18).length < 2) await new Promise((r) => setTimeout(r, 5));
  await new Promise((r) => setTimeout(r, 20));
  c.abort();
  d.abort();
  await assert.rejects(pc);
  await assert.rejects(pd);
  assert.equal(huy.filter((u) => docToaDo(u)!.z === 18).length, 1);
  assert.deepEqual((await Promise.all(bao)).filter((v) => v !== null), []);
  // Sau khi huỷ, ô đó tải lại được (mục huỷ đã rời bộ đệm).
  assert.equal((await tai(`${GOC}/19/4/0`)).loai, 'phong-to');
});

test('bộ đệm: tải trùng gộp một lần; bỏ bớt khi đầy và đóng ImageBitmap; lỗi cũ không xoá mục mới', async () => {
  const dong: number[] = [];
  const goc = globalThis.createImageBitmap;
  Object.assign(globalThis, {
    createImageBitmap: async (b: Blob) => {
      const z = new Uint8Array(await b.arrayBuffer())[3];
      return { width: 256, height: 256, z, close: () => dong.push(z) };
    },
  });
  try {
    const { f, da } = fetchCham(10);
    const tai = taoBoTaiOVeTinh({ fetch: f });
    // 4 ô z11 cùng ô cha z10 cùng lúc → z10 chỉ tải 1 lần.
    await Promise.all([0, 1, 2, 3].map((i) => tai(`${GOC}/11/${i >> 1}/${i & 1}`)));
    assert.equal(da.filter((u) => docToaDo(u)!.z === 10).length, 1);
    // Đổ đầy bộ đệm bằng SO_O_DEM + 5 ô cha khác nhau → ô cũ bị bỏ và đóng.
    for (let i = 1; i <= SO_O_DEM + 5; i++) await tai(`${GOC}/11/0/${2 * i}`);
    await new Promise((r) => setTimeout(r, 5));
    assert.ok(dong.length >= 5, `đã đóng ${dong.length}`);
  } finally {
    Object.assign(globalThis, { createImageBitmap: goc });
  }
  // Lần tải lỗi cũ xong SAU khi đã có mục mới cùng khoá → không xoá mục mới.
  let lan = 0;
  const f2 = (url: string, signal?: AbortSignal) =>
    new Promise<Response>((res, rej) => {
      const z = docToaDo(url)!.z;
      if (z === 19) return res(new Response('', { status: 404 }));
      lan++;
      signal?.addEventListener('abort', () => setTimeout(() => rej(signal.reason), 30)); // lỗi huỷ về trễ
      if (lan > 1) setTimeout(() => res(new Response(new Uint8Array([1, 2, 3, z]), { headers: { 'content-type': 'image/jpeg' } })), 5);
    });
  const tai2 = taoBoTaiOVeTinh({ fetch: f2 });
  const a = new AbortController();
  const pa = tai2(`${GOC}/19/0/0`, a.signal);
  await new Promise((r) => setTimeout(r, 5));
  a.abort(); // mục z18 cũ bị huỷ (lỗi về sau 30 ms)
  await assert.rejects(pa);
  assert.equal((await tai2(`${GOC}/19/0/1`)).loai, 'phong-to'); // mục z18 mới
  await new Promise((r) => setTimeout(r, 50)); // lỗi huỷ của mục cũ về
  assert.equal((await tai2(`${GOC}/19/0/0`)).loai, 'phong-to');
  assert.equal(lan, 2); // mục mới vẫn trong bộ đệm → không tải z18 lần 3
});
