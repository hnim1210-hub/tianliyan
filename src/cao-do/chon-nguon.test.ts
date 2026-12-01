// Test bộ chọn nguồn ô DEM (FABDEM ↔ Mapterhorn): `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FABDEM } from '../cau-hinh/nguon.ts';
import { caiBoChuyen, coO, vungPhuHopLe, type CauHinhChuyen, type VungPhu } from './chon-nguon.ts';
import { khungCoFabdem } from './ghi-nguon-fabdem.ts';

const MAU = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp';
const GOC = 'https://pub-x.r2.dev/fabdem-v1-2';
const CH: CauHinhChuyen = { mauMapterhorn: MAU, gocFabdem: GOC, hanChoVungPhuMs: 50, nghiThuLaiMs: 60_000 };
const WEBP = new Uint8Array([...'RIFF'].map((c) => c.charCodeAt(0)).concat([0, 0, 0, 0], [...'WEBPVP8L'].map((c) => c.charCodeAt(0))));
const VP: VungPhu = { minzoom: 8, maxzoom: 12, o: { '12': { '3252': [[1800, 1805], [1810, 1810]] } } };

test('coO: trong đoạn, ngoài đoạn, ngoài zoom, chưa có vùng phủ', () => {
  assert.equal(coO(VP, 12, 3252, 1803), true);
  assert.equal(coO(VP, 12, 3252, 1810), true);
  assert.equal(coO(VP, 12, 3252, 1806), false);
  assert.equal(coO(VP, 12, 3253, 1803), false);
  assert.equal(coO(VP, 13, 3252, 1803), false);
  assert.equal(coO(null, 12, 3252, 1803), false);
});

/** Máy chủ giả: ghi lại URL được gọi; `hong` = tập URL trả lỗi. */
function mayGia(vp: VungPhu | null, hong = new Set<string>(), nem = new Set<string>()) {
  const goi: string[] = [];
  const g = {
    fetch: async (input: RequestInfo | URL) => {
      const url = String(input);
      goi.push(url);
      if (nem.has(url)) throw new TypeError('mạng lỗi');
      if (url.endsWith('/vung-phu.json'))
        return vp ? new Response(JSON.stringify(vp)) : new Response('', { status: 404 });
      if (hong.has(url)) return new Response('', { status: 404 });
      if (url.startsWith(GOC)) return new Response(WEBP, { headers: { 'content-type': 'image/webp', 'x-url': url } });
      return new Response(url);
    },
  };
  caiBoChuyen(g, CH, coO, vungPhuHopLe);
  return { g, goi };
}

test('ô trong vùng phủ → FABDEM; ngoài vùng → Mapterhorn; URL khác → đi thẳng', async () => {
  const { g, goi } = mayGia(VP);
  assert.equal((await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).headers.get('x-url'), `${GOC}/12/3252/1803.webp`);
  assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1807.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1807.webp');
  assert.equal(await (await g.fetch('https://example.com/a.png')).text(), 'https://example.com/a.png');
  assert.equal(goi.filter((u) => u.endsWith('vung-phu.json')).length, 1, 'vùng phủ chỉ tải một lần');
});

test('FABDEM lỗi (404 hoặc lỗi mạng) → rơi về Mapterhorn', async () => {
  const u404 = `${GOC}/12/3252/1803.webp`;
  const uMang = `${GOC}/12/3252/1804.webp`;
  const { g } = mayGia(VP, new Set([u404]), new Set([uMang]));
  assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1803.webp');
  assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1804.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1804.webp');
});

test('chưa có vung-phu.json → mọi ô dùng Mapterhorn; nghỉ rồi mới thử lại (không dồn yêu cầu)', async () => {
  const { g, goi } = mayGia(null);
  assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1803.webp');
  await new Promise((r) => setTimeout(r, 0));
  for (let i = 0; i < 5; i++) await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp');
  assert.equal(goi.filter((u) => u.endsWith('vung-phu.json')).length, 1, 'trong lúc nghỉ không tải lại');
});

test('vung-phu.json treo → quá hạn chờ thì dùng Mapterhorn, không treo ô', async () => {
  const g = {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/vung-phu.json'))
        return new Promise<Response>((_, loi) => init?.signal?.addEventListener('abort', () => loi(new Error('huỷ'))));
      return Promise.resolve(new Response(url));
    },
  };
  caiBoChuyen(g, CH, coO, vungPhuHopLe);
  const t0 = Date.now();
  assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1803.webp');
  assert.ok(Date.now() - t0 < 2000);
});

test('R2 trả 200 nhưng không phải WebP (HTML, sai chữ ký) → rơi về Mapterhorn', async () => {
  const webpThat = new TextDecoder('latin1').decode(WEBP);
  for (const [kieu, than] of [['text/html', '<html>lỗi</html>'], ['image/webp', 'không phải webp'], ['image/webp-invalid', webpThat]] as const) {
    const g = {
      fetch: async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/vung-phu.json')) return new Response(JSON.stringify(VP));
        if (url.startsWith(GOC)) return new Response(than, { headers: { 'content-type': kieu } });
        return new Response(url);
      },
    };
    caiBoChuyen(g, CH, coO, vungPhuHopLe);
    assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1803.webp', kieu);
  }
});

test('FABDEM.goc khớp THU_MUC_PHIEN_BAN của script dựng dữ liệu', () => {
  const py = readFileSync(new URL('../../scripts/fabdem/xay_ca_nuoc.py', import.meta.url), 'utf8');
  const thuMuc = /^THU_MUC_PHIEN_BAN = "([^"]+)"/m.exec(py)?.[1];
  assert.ok(thuMuc);
  assert.ok(FABDEM.goc.endsWith('/' + thuMuc), `${FABDEM.goc} ≠ …/${thuMuc}`);
  assert.ok(FABDEM.ghiNguon.includes(`/${thuMuc}/LICENSE.txt`));
});

test('đã huỷ (kéo bản đồ) → không tải Mapterhorn nữa', async () => {
  const huy = new AbortController();
  huy.abort();
  const goi: string[] = [];
  const g = {
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      goi.push(url);
      if (url.endsWith('/vung-phu.json')) return new Response(JSON.stringify(VP));
      if (init?.signal?.aborted) throw new DOMException('huỷ', 'AbortError');
      return new Response(url);
    },
  };
  caiBoChuyen(g, CH, coO, vungPhuHopLe);
  await assert.rejects(g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp', { signal: huy.signal }));
  assert.deepEqual(goi.filter((u) => u.endsWith('.webp')), [`${GOC}/12/3252/1803.webp`]);
});

test('khungCoFabdem: Hà Nội có, Bangkok không, zoom < 8 không', () => {
  const hn = { w: 105.84, s: 21.0, e: 105.86, n: 21.03 }; // ô z12 3252/1803
  assert.equal(khungCoFabdem(VP, 12.4, hn), true);
  assert.equal(khungCoFabdem(VP, 14, hn), true, 'zoom > 12 dùng ô z12');
  assert.equal(khungCoFabdem(VP, 12, { w: 100.5, s: 13.7, e: 100.55, n: 13.75 }), false);
  assert.equal(khungCoFabdem(VP, 7.9, hn), false);
  assert.equal(khungCoFabdem(null, 12, hn), false);
});

test('vung-phu.json sai cấu trúc ({}, mảng, thiếu o) → coi như lỗi: Mapterhorn, nghỉ rồi thử lại', async () => {
  assert.equal(vungPhuHopLe({}), false);
  assert.equal(vungPhuHopLe([]), false);
  assert.equal(vungPhuHopLe({ minzoom: 8, maxzoom: 12, o: [] }), false);
  assert.equal(vungPhuHopLe(VP), true);
  const goi: string[] = [];
  const g = {
    fetch: async (input: RequestInfo | URL) => {
      const url = String(input);
      goi.push(url);
      if (url.endsWith('/vung-phu.json')) return new Response('{}');
      return new Response(url);
    },
  };
  caiBoChuyen(g, CH, coO, vungPhuHopLe);
  assert.equal(await (await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).text(), 'https://tiles.mapterhorn.com/12/3252/1803.webp');
  await new Promise((r) => setTimeout(r, 0));
  await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp');
  assert.equal(goi.filter((u) => u.endsWith('vung-phu.json')).length, 1, 'đang nghỉ, không tải lại ngay');
  assert.ok(!goi.some((u) => u.startsWith(GOC + '/12/')), 'không hỏi ô FABDEM khi danh mục sai');
});

test('content-type image/webp có tham số (charset) vẫn nhận', async () => {
  const g = {
    fetch: async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/vung-phu.json')) return new Response(JSON.stringify(VP));
      if (url.startsWith(GOC)) return new Response(WEBP, { headers: { 'content-type': 'Image/WebP; q=1', 'x-url': url } });
      return new Response(url);
    },
  };
  caiBoChuyen(g, CH, coO, vungPhuHopLe);
  assert.equal((await g.fetch('https://tiles.mapterhorn.com/12/3252/1803.webp')).headers.get('x-url'), `${GOC}/12/3252/1803.webp`);
});
