// Kiểm XUẤT PNG / PDF (GOAL C5) trên app thật. Chạy: `npm run build && node scripts/kiem-xuat.mjs`
// Ca Esri (ảnh vệ tinh có trong bản xuất, ghi nguồn đọc từ dữ liệu Esri – máy chủ Esri giả):
//   `VITE_ESRI_API_KEY=khoa-gia npm run build && XUAT_ESRI=1 node scripts/kiem-xuat.mjs` (xong nhớ `npm run build` lại).
// Ca thường (bản build không khóa → ảnh vệ tinh EOX):
//  1. 1280×800 3D Fansipan, la bàn + lô 4 góc + mặt cắt + ảnh vệ tinh (EOX) + độ dốc: xuất PDF → A4, phông nhúng, chữ tiếng Việt trích
//     được (3 vòng, loại bắc, độ lệch, WMM, tâm lô, mặt cắt, ghi chú), ghi nguồn Copernicus đúng mẫu + OSM, ghi chú "bỏ EOX", "bỏ độ dốc",
//     KHÔNG có "Powered by Esri"; trong lúc xuất 0 yêu cầu tới FABDEM/EOX, có yêu cầu Mapterhorn (Copernicus).
//  2. Cùng trạng thái: xuất PNG → đúng tỉ lệ khung bản đồ, có dải chữ dưới ảnh; 0 yêu cầu FABDEM/EOX.
//  3. Thiếu dữ liệu (chặn ô Mapterhorn) → báo lỗi rõ, không có nút Tải về.
//  4. 375×812: nút thẻ Xuất ≥ 44 px, thẻ trong màn, không tràn ngang; xuất PNG 2D chạy được.
// Lưu mẫu: docs/mau-xuat/bao-cao-mau.pdf, docs/mau-xuat/anh-mau.png; ảnh giao diện docs/anh/q3-xuat-*.png.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { batMayChu, moTrinhDuyet, GOC, choBanDoXong } from './chung.mjs';

const ESRI = process.env.XUAT_ESRI === '1';
const COPERNICUS = 'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved';
const NGUON_ANH = 'Esri, Vantor, Earthstar Geographics, and the GIS User Community';
const CAM = /r2\.dev\/fabdem|tiles\.maps\.eox\.at/;
const ANH_JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64');

mkdirSync('docs/mau-xuat', { recursive: true });
mkdirSync('docs/anh', { recursive: true });
const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (dk, ten) => { if (!dk) loi++; console.log(`${dk ? 'ĐẠT' : 'LỖI'}  ${ten}`); };

/** Máy chủ Esri giả: style, ô ảnh, thông tin dịch vụ (copyrightText) – `thongTin` = false thì trả lỗi 500. */
async function giaEsri(p, o = { thongTin: true }) {
  await p.route('https://basemapstyles-api.arcgis.com/**', (r) => r.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ version: 8, sources: { anh: { type: 'raster', tiles: ['https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'] } } }),
  }));
  await p.route('https://ibasemaps-api.arcgis.com/**', (r) => {
    if (r.request().url().includes('/tile/'))
      return r.fulfill({ status: 200, contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: ANH_JPG });
    if (!o.thongTin) return r.fulfill({ status: 500, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'lỗi' });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ currentVersion: 10.9, copyrightText: `Source: ${NGUON_ANH}` }) });
  });
}

async function moTrang(w, h, hash) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => kiem(false, `${w}×${h}: lỗi trang ${e.message}`));
  const yeuCau = [];
  p.on('request', (r) => yeuCau.push(r.url()));
  if (ESRI) await giaEsri(p);
  await p.addInitScript(() => { if (!sessionStorage.getItem('da-xoa')) { localStorage.clear(); sessionStorage.setItem('da-xoa', '1'); } });
  await p.goto(GOC + hash);
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
  return { p, ctx, yeuCau };
}

/** Bấm nút xuất, chờ xong (hoặc lỗi). Trả { ok, tin, tep, yeuCauTrongLuc }. */
async function xuat(p, yeuCau, loai, luuVao) {
  const dau = yeuCau.length;
  await p.click(`[data-id=xuat-${loai}]`);
  await p.waitForFunction(() => {
    const t = document.querySelector('#khe-xuat .q3-tin')?.textContent ?? '';
    return /^Xong|chưa xuất|Không xuất|không được phép|Thiếu|Không đọc được|Không tải được/.test(t);
  }, null, { timeout: 600000 });
  const tin = await p.textContent('#khe-xuat .q3-tin');
  const ok = await p.isVisible('[data-id=xuat-tai]');
  let tep = null;
  if (ok && luuVao) {
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-id=xuat-tai]')]);
    await dl.saveAs(luuVao);
    tep = { ten: dl.suggestedFilename(), duongDan: luuVao };
  }
  return { ok, tin, tep, yeuCauTrongLuc: yeuCau.slice(dau) };
}

async function datHienTrang(p) {
  await choBanDoXong(p).catch(() => {});
  await p.evaluate(() => {
    const t = window.__tianliyan;
    t.laBan.datTai(103.7753, 22.3031);
    t.laBan.datLaBan({ gocBacThat: 200, loaiBac: 'tu' });
    const d = 0.0018;
    t.datTrangThai({ veTinh: true, diaThe: 'do-doc', loDat: { goc: [[103.7765, 22.3005], [103.7765 + d, 22.3005], [103.7765 + d, 22.3005 + d], [103.7765, 22.3005 + d]], dong: true } });
    // Mặt cắt qua cơ chế chạm chung (như kiem-bo-cuc).
    t.datTrangThai({ congCuCham: 'mat-cat' });
    for (const ll of [[103.765, 22.297], [103.785, 22.307]]) {
      const point = t.map.project(ll);
      t.map.fire('click', { lngLat: t.map.unproject(point), point, originalEvent: new MouseEvent('click') });
    }
  });
  await p.waitForFunction(() => !document.querySelector('.mc-nut-gon').hidden, null, { timeout: 120000 });
  await p.waitForTimeout(1500);
  await choBanDoXong(p).catch(() => {});
  await p.waitForTimeout(1500); // bộ giữ vùng trống dịch bản đồ xong, ô của bản đồ thật tải xong
  await choBanDoXong(p).catch(() => {});
}

function chuPdf(tep) {
  const info = execFileSync('pdfinfo', [tep]).toString();
  const fonts = execFileSync('pdffonts', [tep]).toString();
  const chu = execFileSync('pdftotext', ['-layout', tep, '-']).toString().normalize('NFC').replace(/\s+/g, ' ');
  return { info, fonts, chu };
}

// ---------------- Ca 1 + 2: 1280×800 3D ----------------
{
  const { p, ctx, yeuCau } = await moTrang(1280, 800, '#15/22.3031/103.7753/20/55');
  await datHienTrang(p);
  const nguonVeTinh = await p.evaluate(() => window.__tianliyan.layTrangThai().nguonVeTinh);
  kiem(nguonVeTinh === (ESRI ? 'esri' : 'eox'), `ảnh vệ tinh đang dùng ${nguonVeTinh} (mong đợi ${ESRI ? 'esri' : 'eox'})`);
  await p.click('[data-id=xuat]');
  await p.fill('[data-id=xuat-ten]', 'Đỉnh Fansipan – mẫu báo cáo');
  await p.fill('[data-id=xuat-ghi-chu]', 'Long mạch từ Tây Bắc xuống, thế Tọa Cấn hướng Khôn.\nGhi chú mẫu có dấu tiếng Việt: ằ ẳ ẵ ặ ẫ ậ ể ễ ệ ỗ ộ ở ỡ ợ ữ ự ỷ ỹ.');
  await p.screenshot({ path: `docs/anh/q3-xuat-the-1280${ESRI ? '-esri' : ''}.png` });

  const tepPdf = ESRI ? join(tmpdir(), 'tly-bao-cao-esri.pdf') : 'docs/mau-xuat/bao-cao-mau.pdf';
  const t0 = Date.now();
  const pdf = await xuat(p, yeuCau, 'pdf', tepPdf);
  kiem(pdf.ok, `PDF xuất xong (${((Date.now() - t0) / 1000).toFixed(0)} s): ${pdf.tin}`);
  const cam = pdf.yeuCauTrongLuc.filter((u) => CAM.test(u));
  kiem(cam.length === 0, `PDF: 0 yêu cầu FABDEM/EOX trong lúc xuất (${cam.length}${cam.length ? ': ' + cam[0].slice(0, 90) : ''})`);
  const mt = pdf.yeuCauTrongLuc.filter((u) => u.startsWith('https://tiles.mapterhorn.com/')).length;
  kiem(mt > 0, `PDF: cao độ/3D/đồng mức tải từ Mapterhorn – Copernicus (${mt} ô)`);
  if (pdf.tep) {
    kiem(/^tianliyan-dinh-fansipan-mau-bao-cao-\d{8}-\d{4}\.pdf$/.test(pdf.tep.ten), `tên tệp PDF: ${pdf.tep.ten}`);
    const { info, fonts, chu } = chuPdf(tepPdf);
    kiem(/Page size:\s+595\.28 x 841\.89 pts \(A4\)/.test(info), 'PDF khổ A4');
    kiem(/NotoSans-Regular\S*\s+CID TrueType\s+Identity-H\s+yes/.test(fonts) && /NotoSans-Bold\S*\s+CID TrueType\s+Identity-H\s+yes/.test(fonts), 'PDF nhúng phông Noto Sans (thường + đậm)');
    const can = ['Báo cáo khảo sát địa hình', 'Đỉnh Fansipan – mẫu báo cáo', 'Long mạch từ Tây Bắc xuống, thế Tọa Cấn hướng Khôn.',
      'ằ ẳ ẵ ặ ẫ ậ ể ễ ệ ỗ ộ ở ỡ ợ ữ ự ỷ ỹ', 'Toạ độ (WGS84)', 'Cao độ', 'Copernicus GLO-30',
      'Địa bàn chính châm', 'Nhân bàn trung châm', 'Thiên bàn phùng châm', 'theo bắc từ', 'Độ lệch từ', 'WMM2025',
      'Lô đất', 'Tâm lô', 'Góc 4', 'Mặt cắt địa hình', 'Chênh cao', 'Bản đồ 2D', 'Bản đồ 3D', COPERNICUS, '© OpenStreetMap contributors',
      'Lớp độ dốc / hướng sườn không có trong bản xuất'];
    if (ESRI) can.push(`Powered by Esri · ${NGUON_ANH}`);
    else can.push('Ảnh vệ tinh dự phòng (EOX');
    const thieu = can.filter((c) => !chu.includes(c));
    kiem(!thieu.length, `PDF có đủ nội dung bắt buộc${thieu.length ? ' – thiếu: ' + thieu.join(' | ') : ''}`);
    kiem(ESRI || !chu.includes('Powered by Esri'), 'PDF không ghi Esri khi không có ảnh Esri');
    kiem(!/FABDEM V1-2 \(|s2maps|Sentinel-2 cloudless –/.test(chu), 'PDF không ghi nguồn FABDEM/EOX như nguồn đang dùng');
    if (!ESRI) execFileSync('pdftoppm', ['-r', '60', '-png', tepPdf, 'docs/anh/q3-pdf-trang']);
  }

  const tepPng = ESRI ? join(tmpdir(), 'tly-anh-esri.png') : 'docs/mau-xuat/anh-mau.png';
  const png = await xuat(p, yeuCau, 'png', tepPng);
  kiem(png.ok, `PNG xuất xong: ${png.tin}`);
  const camPng = png.yeuCauTrongLuc.filter((u) => CAM.test(u));
  kiem(camPng.length === 0, `PNG: 0 yêu cầu FABDEM/EOX trong lúc xuất (${camPng.length})`);
  if (png.tep) {
    const buf = readFileSync(tepPng);
    const rong = buf.readUInt32BE(16), cao = buf.readUInt32BE(20);
    const tiLeBanDo = await p.evaluate(() => { const k = window.__tianliyan.map.getContainer(); return k.clientWidth / k.clientHeight; });
    // Ảnh = bản đồ (đúng tỉ lệ khung) + dải chữ dưới → cao hơn bản đồ, rộng / (cao bản đồ) = tỉ lệ khung.
    const caoBanDo = rong / tiLeBanDo;
    kiem(buf.subarray(1, 4).toString() === 'PNG' && cao > caoBanDo + 40 && cao < caoBanDo * 1.4, `PNG ${rong}×${cao}: khung bản đồ ${rong}×${Math.round(caoBanDo)} + dải chữ ghi nguồn`);
  }
  // Ảnh giao diện sau khi xuất (thẻ có Tải về / Chia sẻ).
  await p.screenshot({ path: `docs/anh/q3-xuat-xong-1280${ESRI ? '-esri' : ''}.png` });

  if (ESRI) {
    // Esri không trả ghi nguồn → không xuất (báo lỗi rõ).
    await p.unroute('https://ibasemaps-api.arcgis.com/**');
    await giaEsri(p, { thongTin: false });
    const k = await xuat(p, yeuCau, 'png', null);
    kiem(!k.ok && /ghi nguồn ảnh vệ tinh/.test(k.tin), `Esri thiếu ghi nguồn → báo lỗi, không có tệp: "${k.tin}"`);
  }
  await ctx.close();
}

if (!ESRI) {
  // ---------------- Ca 3: thiếu dữ liệu (chặn ô Mapterhorn) → báo lỗi ----------------
  {
    const { p, ctx, yeuCau } = await moTrang(1024, 768, '#13/11.94/108.44/0/0');
    await choBanDoXong(p).catch(() => {});
    await p.route('https://tiles.mapterhorn.com/**', (r) => r.abort('failed'));
    await p.click('[data-id=xuat]');
    const k = await xuat(p, yeuCau, 'png', null);
    kiem(!k.ok && /Thiếu dữ liệu|Không tải được|chưa xuất/.test(k.tin), `chặn Mapterhorn → báo lỗi rõ, không có nút Tải về: "${k.tin}"`);
    await ctx.close();
  }
  // ---------------- Ca 4: 375×812 ----------------
  {
    const { p, ctx, yeuCau } = await moTrang(375, 812, '#13/21.03/105.85/0/0');
    await choBanDoXong(p).catch(() => {});
    if ((await p.getAttribute('[data-id=cong-cu]', 'aria-expanded')) !== 'true') await p.click('[data-id=cong-cu]');
    await p.click('[data-id=xuat]');
    await p.waitForTimeout(400);
    const bc = await p.evaluate(() => {
      const the = document.querySelector('#khe-xuat .q3-the').getBoundingClientRect();
      const nho = [...document.querySelectorAll('#khe-xuat button, #khe-xuat input, #khe-xuat textarea')].filter((e) => e.getClientRects().length)
        .map((e) => [e.dataset.id, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([id, r]) => `${id} ${Math.round(r.width)}×${Math.round(r.height)}`);
      const phai = document.querySelector('.maplibregl-ctrl-top-right').getBoundingClientRect();
      const cham = !(the.right <= phai.left || the.left >= phai.right || the.bottom <= phai.top || the.top >= phai.bottom);
      return { nho, ngoai: the.left < 0 || the.right > innerWidth, tran: document.documentElement.scrollWidth > innerWidth, cham };
    });
    kiem(!bc.nho.length && !bc.ngoai && !bc.tran && !bc.cham, `375×812: thẻ Xuất – nút ≥ 44 px, trong màn, không tràn, không chồng cột nút phải (${JSON.stringify(bc)})`);
    await p.screenshot({ path: 'docs/anh/q3-xuat-375.png' });
    const k = await xuat(p, yeuCau, 'png', join(tmpdir(), 'tly-375.png'));
    kiem(k.ok, `375×812: xuất PNG 2D chạy được (${k.tin})`);
    await ctx.close();
  }
}

await b.close();
tat();
console.log(loi ? `CÓ ${loi} LỖI` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
