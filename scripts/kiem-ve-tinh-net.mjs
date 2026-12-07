// Kiểm "ảnh vệ tinh không mờ đi khi phóng to vượt vùng phủ" bằng máy chủ Esri giả (Playwright chặn route), không cần khóa thật.
// Chạy: VITE_ESRI_API_KEY=khoa-gia npm run build && node scripts/kiem-ve-tinh-net.mjs   (xong nhớ `npm run build` lại không khóa giả).
// Máy chủ giả: có ô tới z17 (ô PNG 4 phần tư đỏ/lục/lam/vàng); sâu hơn: có `blankTile=false` → 404, không có → ảnh xám
// "Map data not yet available" thật của Esri (200). Mở Đà Lạt ở z20, tâm màn = góc chung 4 phần tư của một ô z17.
// Đạt khi: xin ô z19 (trần ESRI.maxzoom), không xin z20, 4 góc màn hình đúng 4 màu của ô z17 phóng to (không xám, không trống), nguồn vẫn Esri,
// 0 yêu cầu EOX, mọi yêu cầu ô Esri có blankTile=false; xuất PNG (giao thức tly-anh-xuat) cũng xong nhờ ô z17 phóng to.
import { readFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const Z_CO = 17;
const MAU = [
  [220, 30, 30], // trái trên
  [30, 200, 30], // phải trên
  [30, 30, 220], // trái dưới
  [230, 220, 20], // phải dưới
];

/** PNG 256×256, 4 phần tư 4 màu (bộ mã hoá PNG tối giản). */
function pngBonMau() {
  const w = 256;
  const tho = Buffer.alloc((w * 3 + 1) * w);
  for (let y = 0; y < w; y++) {
    tho[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const m = MAU[(y < 128 ? 0 : 2) + (x < 128 ? 0 : 1)];
      m.forEach((v, k) => (tho[y * (w * 3 + 1) + 1 + x * 3 + k] = v));
    }
  }
  const khoi = (loai, dl) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(dl.length);
    const td = Buffer.concat([Buffer.from(loai), dl]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(w, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    khoi('IHDR', ihdr),
    khoi('IDAT', deflateSync(tho)),
    khoi('IEND', Buffer.alloc(0)),
  ]);
}
const ANH = pngBonMau();
const ANH_TRONG = readFileSync(new URL('../src/lop/du-lieu-test/esri-chua-co-du-lieu.jpg', import.meta.url));

// Tâm màn = góc chung 4 phần tư của ô z17 chứa Đà Lạt (tâm ô).
const n17 = 2 ** Z_CO;
const ox = Math.floor(((108.4583 + 180) / 360) * n17) + 0.5;
const oy = Math.floor(((1 - Math.asinh(Math.tan((11.9404 * Math.PI) / 180)) / Math.PI) / 2) * n17) + 0.5;
const lng = (ox / n17) * 360 - 180;
const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * oy) / n17))) * 180) / Math.PI;

const tat = await batMayChu();
const b = await moTrinhDuyet();
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
const theoZ = {};
let eox = 0;
let thieuBlank = 0;
await p.route('https://basemapstyles-api.arcgis.com/**', (r) =>
  r.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      version: 8,
      sources: { anh: { type: 'raster', tiles: ['https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'] } },
    }),
  }),
);
await p.route('https://ibasemaps-api.arcgis.com/**', (r) => {
  const u = new URL(r.request().url());
  if (!u.pathname.includes('/tile/'))
    // Thông tin dịch vụ (copyrightText) cho ghi nguồn bản xuất.
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ copyrightText: 'Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community' }) });
  const z = +u.pathname.split('/tile/')[1].split('/')[0];
  theoZ[z] = (theoZ[z] ?? 0) + 1;
  const blank = u.searchParams.get('blankTile') === 'false';
  if (!blank) thieuBlank++;
  const h = { 'access-control-allow-origin': '*' };
  if (z <= Z_CO) return r.fulfill({ status: 200, contentType: 'image/png', headers: h, body: ANH });
  if (blank) return r.fulfill({ status: 404, contentType: 'text/html', headers: h, body: 'not found' });
  return r.fulfill({ status: 200, contentType: 'image/jpeg', headers: h, body: ANH_TRONG });
});
await p.route('https://tiles.maps.eox.at/**', (r) => {
  eox++;
  return r.abort();
});

await p.goto(`${GOC}#20/${lat}/${lng}/0/0`);
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
await p.evaluate(() =>
  window.__tianliyan.datTrangThai({ cheDo: '2d', veTinh: true, doBong: false, dongMuc: false, nuoc: false, duong: false, khoiNha: false }),
);
await p.waitForTimeout(1500);
await choBanDoXong(p);
await p.waitForTimeout(500);

const khung = await p.locator('.maplibregl-canvas').boundingBox();
const anh = await p.screenshot({ clip: khung });
// Đọc màu 4 điểm (giữa mỗi phần tư màn hình) bằng canvas của trang.
const mauDo = await p.evaluate(async (b64) => {
  const im = new Image();
  im.src = 'data:image/png;base64,' + b64;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(im, 0, 0);
  return [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ].map(([fx, fy]) => [...ctx.getImageData(Math.round(fx * c.width), Math.round(fy * c.height), 1, 1).data].slice(0, 3));
}, anh.toString('base64'));
const nguon = await p.evaluate(() => window.__tianliyan.layTrangThai().nguonVeTinh);

// Bản xuất PNG (giao thức tly-anh-xuat): cũng phải lùi lên ô z17 thật thay vì báo lỗi / tải EOX.
const truocXuat = { ...theoZ };
const g = p.locator('[data-id="cong-cu"]');
if ((await g.isVisible()) && (await g.getAttribute('aria-expanded')) !== 'true') await g.click();
await p.click('[data-id=ho-so]');
if ((await p.getAttribute('[data-id=ho-so-xuat]', 'aria-expanded')) !== 'true') await p.click('[data-id=ho-so-xuat]');
await p.click('[data-id=xuat-png]');
await p.waitForFunction(() => {
  const t = document.querySelector('.xu-tin')?.textContent ?? '';
  return /^Xong|chưa xuất|Không xuất|không được phép|Thiếu|Không đọc được|Không tải được|quá lâu|đã chặn/.test(t);
}, null, { timeout: 600_000 });
const tinXuat = await p.textContent('.xu-tin');
const xuatOk = await p.isVisible('[data-id=xuat-tai]');
const oXuat = Object.fromEntries(Object.entries(theoZ).map(([z, n]) => [z, n - (truocXuat[z] ?? 0)]));
const nguonSauXuat = await p.evaluate(() => window.__tianliyan.layTrangThai().nguonVeTinh);
await b.close();
tat();

const gan = (a, m) => a.every((v, k) => Math.abs(v - m[k]) <= 40);
const ketQua = [
  [`xin ô z19 (trần 19), không xin z20: z19=${theoZ[19] ?? 0}, z20=${theoZ[20] ?? 0}`, (theoZ[19] ?? 0) > 0 && !theoZ[20]],
  [`4 góc màn = 4 màu ô z${Z_CO} phóng to: ${JSON.stringify(mauDo)}`, mauDo.every((m, i) => gan(m, MAU[i]))],
  [`nguồn vẫn Esri (${nguon}; sau khi xuất: ${nguonSauXuat})`, nguon === 'esri' && nguonSauXuat === 'esri'],
  [`xuất PNG xong ("${tinXuat}"), bản xuất có xin ô z${Z_CO} thật: ${JSON.stringify(oXuat)}`, xuatOk && (oXuat[Z_CO] ?? 0) > 0],
  [`0 yêu cầu EOX (${eox})`, eox === 0],
  [`mọi yêu cầu có blankTile=false (thiếu: ${thieuBlank})`, thieuBlank === 0],
];
for (const [t, ok] of ketQua) console.log(`${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'} – ${t}`);
console.log('Số yêu cầu theo z:', JSON.stringify(theoZ));
process.exit(ketQua.every(([, ok]) => ok) ? 0 : 1);
