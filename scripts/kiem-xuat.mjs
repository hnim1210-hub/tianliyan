// Kiểm XUẤT PNG / PDF (GOAL C5) trên app thật. Chạy: `npm run build && node scripts/kiem-xuat.mjs`
// Ca Esri (ảnh vệ tinh có trong bản xuất, ghi nguồn đọc từ dữ liệu Esri – máy chủ Esri giả):
//   `VITE_ESRI_API_KEY=khoa-gia npm run build && XUAT_ESRI=1 node scripts/kiem-xuat.mjs` (xong nhớ `npm run build` lại).
// Ca thường (bản build không khóa → ảnh vệ tinh EOX):
//  1. 1280×800 3D Fansipan, la bàn + lô 4 góc + mặt cắt + ảnh vệ tinh (EOX) + độ dốc: xuất PDF → A4, phông nhúng, chữ tiếng Việt trích
//     được (3 vòng, loại bắc, độ lệch, WMM, tâm lô, mặt cắt, ghi chú), ghi nguồn Copernicus đúng mẫu + OSM, ghi chú "bỏ EOX", "bỏ độ dốc",
//     KHÔNG có "Powered by Esri"; trong lúc xuất 0 yêu cầu tới FABDEM/EOX, có yêu cầu Mapterhorn (Copernicus).
//  2. Cùng trạng thái: xuất PNG → đúng tỉ lệ khung bản đồ, có dải chữ dưới ảnh; 0 yêu cầu FABDEM/EOX.
//  3. Thiếu dữ liệu (chặn ô Mapterhorn) → báo lỗi rõ, không có nút Tải về.
//  4. 375×812: nút thẻ Hồ sơ ≥ 44 px, thẻ trong màn, không tràn ngang; xuất PNG 2D chạy được.
// Ca 3b (chặn URL cấm, quá hạn) cần bản build kiểm thử: `VITE_CUA_KIEM_THU=1 npm run build`; bản thường thì kiểm cửa kiểm thử bị tắt.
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
/** Ô ảnh giả hợp lệ 256×256 (JPEG) – ô hỏng thì bản xuất (đúng thiết kế) từ chối xuất. */
const ANH_JPG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAEAAQADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDJooorlOYKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK3aC4Q5jCordooL9j5mFRW7RQHsfMwqK3aKA9j5mFRW7RQHsfMwqK3aKA9j5mFRW7RQHsfMwqK3aKA9j5mFRW7RQHsfMwqK3aKA9j5mFRW7WNP/AMfEn++f50EzhykdFFFBmFFFFABRRRQAUUUUAFFFFABW7WFW7QbUeoUUUUG4UUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABWNP8A8fEn++f51s1jT/8AHxJ/vn+dBjW2RHRRRQYBRRRQAUUUUAFFFFABRRRQAVu1hVu0G1HqFFFFBuFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAVjT/wDHxJ/vn+dbNY0//HxJ/vn+dBjW2RHRRRQYBRRRQAUUUUAFFFFABRRRQAVu1hVu0G1HqFFFFBuFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAVjT/8AHxJ/vn+dbNY0/wDx8Sf75/nQY1tkR0UUUGAUUUUAFFFFABRRRQAUUUUAFbtYVbtBtR6hRRRQbhRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFY0//HxJ/vn+dbNY0/8Ax8Sf75/nQY1tkR0UUUGAUUUUAFFFFABRRRQAUUUUAFbtYVSefN/z1f8A76NBpCfKbNFY3nzf89X/AO+jR583/PV/++jQX7ZdjZorG8+b/nq//fRo8+b/AJ6v/wB9GgPbLsbNFY3nzf8APV/++jR583/PV/8Avo0B7ZdjZorG8+b/AJ6v/wB9Gjz5v+er/wDfRoD2y7GzRWN583/PV/8Avo0efN/z1f8A76NAe2XY2aKxvPm/56v/AN9Gjz5v+er/APfRoD2y7GzRWN583/PV/wDvo0efN/z1f/vo0B7ZdjZorG8+b/nq/wD30aPPm/56v/30aA9suxs0VjefN/z1f/vo0efN/wA9X/76NAe2XY2axp/+PiT/AHz/ADo8+b/nq/8A30ajJJJJOSe9BE58wUUUUGYUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFJkU1FvZALRSbhSbq1jh6j6CuOopmTR1rVYOXVhcdkUbhTcGl21XsaMfikAbqMml20YFHtKEdlf+vMBaKKK4hhRRRQAUUUUAFFFFABRRRQAUUUUAFFFJkU1GT2QC0Um6k3VtHDVH0FcdRTMmitVhH9phcdkUbqTBo20/Z0I7yuAbqTJp20UYFHtaEfhiA3rRg0+ipeMl0QWG7aXbS0VlLEVH1CwmBS0UVk5N7sYUUUUgCiiigAooooAKKKTIqlCUtkAtFN3UbjWscNUfQVx1FMyaMVqsJbWUguOyKTdRg0bafJh47u/wDXkAbjSZNOwKXFHt6MfhiAylwadRUyxkuiCw3bS7RS0VlLEVH1ATApaKKybb3GFFFFIAooooAKKKKACiiigAooooAKKKKACiiigBuTSZp2BS12/WKcfhiKwzBpcGnUVDxc3sgsN20uBS0VlKvUfUYUUUVk23uAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAf/Z', 'base64');

mkdirSync('docs/mau-xuat', { recursive: true });
mkdirSync('docs/anh', { recursive: true });
const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
/** Mở thẻ Hồ sơ (màn nhỏ / tablet: mở "Công cụ ▾" trước) và mở phần cần dùng ('diem' | 'xuat'). */
async function moHoSo(p, phan = 'diem') {
  if (!(await p.isVisible('#khe-ho-so .q3-the'))) {
    const g = p.locator('[data-id="cong-cu"]');
    if ((await g.isVisible()) && (await g.getAttribute('aria-expanded')) !== 'true') await g.click();
    await p.click('[data-id=ho-so]');
  }
  if ((await p.getAttribute(`[data-id=ho-so-${phan}]`, 'aria-expanded')) !== 'true') await p.click(`[data-id=ho-so-${phan}]`);
}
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
    const t = document.querySelector('.xu-tin')?.textContent ?? '';
    return /^Xong|chưa xuất|Không xuất|không được phép|Thiếu|Không đọc được|Không tải được|quá lâu|đã chặn/.test(t);
  }, null, { timeout: 600000 });
  const tin = await p.textContent('.xu-tin');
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
  await moHoSo(p, 'xuat');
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
      'ằ ẳ ẵ ặ ẫ ậ ể ễ ệ ỗ ộ ở ỡ ợ ữ ự ỷ ỹ', 'Tọa độ (WGS84)', 'Cao độ', 'Copernicus GLO-30',
      'Địa bàn chính châm', 'Nhân bàn trung châm', 'Thiên bàn phùng châm', 'theo bắc từ', 'Độ lệch từ', 'WMM2025',
      'Lô đất', 'Tâm lô', 'Góc 4', 'Mặt cắt địa hình', 'Chênh cao', 'Bản đồ 2D', 'Bản đồ 3D', COPERNICUS, '© OpenStreetMap contributors',
      'Lớp độ dốc / hướng sườn không có trong bản xuất', 'do not incur any liability for any use of the Copernicus WorldDEM-30'];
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
    // Ô ảnh của BẢN XUẤT lỗi thật (503 hết) → bản xuất báo thiếu ảnh, còn bản đồ đang xem vẫn Esri, không tải EOX.
    // (404 = thiếu vùng phủ: bản xuất lùi lên ô tổ tiên – có thể đã trong bộ đệm – nên không còn là lỗi, xem src/lop/o-ve-tinh.ts.)
    await p.unroute('https://ibasemaps-api.arcgis.com/**');
    await p.route('https://ibasemaps-api.arcgis.com/**', (r) => r.request().url().includes('/tile/')
      ? r.fulfill({ status: 503, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'x' })
      : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ copyrightText: `Source: ${NGUON_ANH}` }) }));
    const truocEox = yeuCau.filter((u) => /tiles\.maps\.eox\.at/.test(u)).length;
    const o404 = await xuat(p, yeuCau, 'png', null);
    await p.waitForTimeout(1500);
    const nguonSau = await p.evaluate(() => window.__tianliyan.layTrangThai().nguonVeTinh);
    kiem(!o404.ok && /ảnh vệ tinh/.test(o404.tin), `ô ảnh xuất lỗi 503 → báo thiếu ảnh, không có tệp: "${o404.tin}"`);
    kiem(nguonSau === 'esri' && yeuCau.filter((u) => /tiles\.maps\.eox\.at/.test(u)).length === truocEox, `ô xuất lỗi KHÔNG làm bản đồ đang xem chuyển EOX (nguồn = ${nguonSau})`);
    await p.unroute('https://ibasemaps-api.arcgis.com/**');
    await giaEsri(p);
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
    await moHoSo(p, 'xuat');
    const k = await xuat(p, yeuCau, 'png', null);
    kiem(!k.ok && /Thiếu dữ liệu|Không tải được|chưa xuất/.test(k.tin), `chặn Mapterhorn → báo lỗi rõ, không có nút Tải về: "${k.tin}"`);
    await ctx.close();
  }
  // ---------------- Ca 3b: hàng rào chặn yêu cầu cấm; hết giờ tải bản đồ phụ ----------------
  {
    const { p, ctx, yeuCau } = await moTrang(1024, 768, '#13/11.94/108.44/0/0');
    await choBanDoXong(p).catch(() => {});
    await moHoSo(p, 'xuat');
    if (!(await p.evaluate(() => window.__tianliyan.coCuaThuXuat))) {
      // Bản phát hành: cửa kiểm thử phải TẮT (đặt hạn giờ 1 ms cũng không có tác dụng → xuất bình thường).
      await p.evaluate(() => { window.__tianliyanThuXuat = { hanChoMs: 1 }; });
      const k0 = await xuat(p, yeuCau, 'png', null);
      kiem(k0.ok, `bản phát hành bỏ qua cửa kiểm thử (đặt hạn 1 ms vẫn xuất được: ${k0.tin})`);
      console.log('BỎ QUA ca 3b chặn URL / quá hạn: cần bản build kiểm thử – VITE_CUA_KIEM_THU=1 npm run build && KIEM_THU=1 node scripts/kiem-xuat.mjs');
      await ctx.close();
    } else {
    // Nguồn EOX lọt vào bản đồ phụ (qua cửa kiểm thử) → yêu cầu bị chặn (không ra mạng) và bản xuất bị từ chối.
    await p.evaluate((u) => { window.__tianliyanThuXuat = { nguonCam: u }; }, 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg');
    const dau = yeuCau.length;
    const k = await xuat(p, yeuCau, 'png', null);
    const raMang = yeuCau.slice(dau).filter((u) => /tiles\.maps\.eox\.at/.test(u)).length;
    kiem(!k.ok && /không được phép|đã chặn/.test(k.tin) && raMang === 0, `nguồn cấm lọt vào bản xuất → chặn (0 yêu cầu ra mạng), từ chối: "${k.tin}"`);
    kiem((await p.locator('.xuat-khung-an').count()) === 0, 'bị từ chối → bản đồ phụ đã dọn');
    // Hết giờ: treo yêu cầu OpenFreeMap (tilejson) + hạn chờ 4 s → báo "quá lâu", dọn bản đồ phụ.
    await p.evaluate(() => { window.__tianliyanThuXuat = { hanChoMs: 4000 }; });
    await p.route('https://tiles.openfreemap.org/**', () => {}); // không bao giờ trả lời
    const h = await xuat(p, yeuCau, 'png', null);
    kiem(!h.ok && /quá lâu/.test(h.tin), `tải bản đồ phụ quá hạn → báo lỗi rõ: "${h.tin}"`);
    kiem((await p.locator('.xuat-khung-an').count()) === 0, 'quá hạn → bản đồ phụ đã dọn');
    await ctx.close();
    }
  }
  // ---------------- Ca 4: 375×812 ----------------
  {
    const { p, ctx, yeuCau } = await moTrang(375, 812, '#13/21.03/105.85/0/0');
    await choBanDoXong(p).catch(() => {});
    await moHoSo(p, 'xuat');
    await p.waitForTimeout(400);
    const bc = await p.evaluate(() => {
      const the = document.querySelector('#khe-ho-so .q3-the').getBoundingClientRect();
      const nho = [...document.querySelectorAll('#khe-ho-so button, #khe-ho-so input:not([type=file]), #khe-ho-so textarea')].filter((e) => e.getClientRects().length)
        .map((e) => [e.dataset.id, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([id, r]) => `${id} ${Math.round(r.width)}×${Math.round(r.height)}`);
      const phai = document.querySelector('.maplibregl-ctrl-top-right').getBoundingClientRect();
      const cham = !(the.right <= phai.left || the.left >= phai.right || the.bottom <= phai.top || the.top >= phai.bottom);
      return { nho, ngoai: the.left < 0 || the.right > innerWidth, tran: document.documentElement.scrollWidth > innerWidth, cham };
    });
    kiem(!bc.nho.length && !bc.ngoai && !bc.tran && !bc.cham, `375×812: thẻ Hồ sơ – nút ≥ 44 px, trong màn, không tràn, không chồng cột nút phải (${JSON.stringify(bc)})`);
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
