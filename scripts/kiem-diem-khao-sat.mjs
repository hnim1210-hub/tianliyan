// Kiểm ĐIỂM KHẢO SÁT (GOAL C4) trên app thật. Chạy: `npm run build && node scripts/kiem-diem-khao-sat.mjs`
//  1. 1280×800 3D: đặt la bàn + lô + mặt cắt → "Lưu điểm" (tên, ghi chú) → danh sách có điểm, kèm la bàn/lô/mặt cắt; dữ liệu lưu đủ trường
//     (tọa độ, cao độ, hướng 3 vòng + loại bắc + độ lệch + ngày + WMM, lô góc + tâm, mặt cắt, ngày tạo). Nhắc sao lưu hiện.
//  2. Tải lại trang → điểm còn (lưu trên máy).
//  3. Dời bản đồ, tắt la bàn, xoá lô, đóng mặt cắt → "Bay tới" → về đúng chỗ, khôi phục la bàn (tâm, góc, loại bắc), lô, mặt cắt (A, B).
//  4. Sửa tên/ghi chú; Xoá có hỏi lại ("Không" giữ, "Xoá" xoá).
//  5. Xuất tệp JSON (số phiên bản) → nhắc sao lưu ẩn; nhập tệp hỏng → báo lỗi rõ, dữ liệu giữ nguyên; nhập tệp trùng → hỏi giữ/ghi đè.
//  6. Bộ nhớ đầy (giả lập) → báo lỗi rõ, danh sách giữ nguyên.
//  7. 375×812 + 667×375: thẻ Hồ sơ – nút ≥ 44 px, trong màn, không tràn ngang, không chồng cột nút phải / ghi nguồn.
// Ảnh: docs/anh/q3-diem-*.png
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { batMayChu, moTrinhDuyet, GOC, choBanDoXong } from './chung.mjs';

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
const thuMuc = mkdtempSync(join(tmpdir(), 'tly-diem-'));

const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => kiem(false, `lỗi trang ${e.message}`));
await p.addInitScript(() => { if (!sessionStorage.getItem('da-xoa')) { localStorage.clear(); sessionStorage.setItem('da-xoa', '1'); } });
await p.goto(GOC + '#15/22.3031/103.7753/20/50');
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
await choBanDoXong(p).catch(() => {});

const LO = [[103.7765, 22.3005], [103.7785, 22.3005], [103.7785, 22.3022], [103.7765, 22.3022]];
const A = [103.765, 22.297], B = [103.785, 22.307];
await p.evaluate(({ LO, A, B }) => {
  const t = window.__tianliyan;
  t.laBan.datTai(103.7753, 22.3031);
  t.laBan.datLaBan({ gocBacThat: 222.2, loaiBac: 'that' });
  t.datTrangThai({ loDat: { goc: LO, dong: true }, congCuCham: 'mat-cat' });
  for (const ll of [A, B]) {
    const point = t.map.project(ll);
    t.map.fire('click', { lngLat: t.map.unproject(point), point, originalEvent: new MouseEvent('click') });
  }
}, { LO, A, B });
await p.waitForFunction(() => !document.querySelector('.mc-nut-gon').hidden, null, { timeout: 120000 });

// ---------- 1. Lưu điểm ----------
await moHoSo(p);
kiem(await p.isVisible('#khe-ho-so .q3-the'), 'bấm "Hồ sơ" → thẻ hồ sơ (điểm khảo sát + xuất) hiện');
kiem(/tâm la bàn.*la bàn 222,2° \(bắc thật\).*lô 4 góc.*mặt cắt/.test(await p.textContent('#khe-ho-so .q3-the')), 'thẻ báo vị trí lưu = tâm la bàn, kèm la bàn, lô, mặt cắt');
await p.fill('[data-id=diem-ten]', 'Mộ tổ – đồi Cấn');
await p.fill('[data-id=diem-ghi-chu]', 'Nước tụ minh đường.\nĐo lại bằng la bàn thật.');
await p.click('[data-id=diem-luu]');
await p.waitForFunction(() => document.querySelectorAll('#khe-ho-so .q3-muc').length === 1, null, { timeout: 30000 });
const luu = await p.evaluate(() => JSON.parse(localStorage.getItem('tianliyan:diem-khao-sat:v1')));
const d = luu?.diem?.[0];
kiem(d?.ten === 'Mộ tổ – đồi Cấn' && d.ghiChu.includes('minh đường') && Math.abs(d.viTri.lng - 103.7753) < 1e-6 && Math.abs(d.viTri.lat - 22.3031) < 1e-6, 'lưu tên, ghi chú, tọa độ (tâm la bàn)');
kiem(typeof d?.caoDo === 'number' && d.caoDo > 2900 && d.caoDo < 3200, `lưu cao độ (nguồn chung) ${d?.caoDo} m`);
kiem(d?.huong?.loaiBac === 'that' && Math.abs(d.huong.gocBacThat - 222.2) < 1e-9 && typeof d.huong.doLech === 'number' && d.huong.phienBanWmm === 'WMM2025'
  && /^\d{4}-\d{2}-\d{2}$/.test(d.huong.ngay) && d.huong.son?.dia && d.huong.son?.nhan && d.huong.son?.thien && d.huong.sonToa?.dia, 'lưu hướng la bàn: góc, loại bắc, độ lệch, ngày, WMM, sơn 3 vòng, sơn tọa');
kiem(d?.loDat?.goc?.length === 4 && d.loDat.dong && Array.isArray(d.loDat.tam), 'lưu lô đất: 4 góc + tâm lô');
kiem(d?.matCat && Math.abs(d.matCat.a[0] - A[0]) < 1e-6 && Math.abs(d.matCat.b[1] - B[1]) < 1e-6 && d.matCat.mau.length > 50 && d.matCat.chenhCao > 0, `lưu mặt cắt: A, B, ${d?.matCat?.mau?.length} mẫu, chênh cao ${d?.matCat?.chenhCao} m`);
kiem(!Number.isNaN(Date.parse(d?.taoLuc)), 'lưu ngày tạo');
kiem(await p.isVisible('#khe-ho-so .q3-nhac'), 'có điểm chưa sao lưu → nhắc sao lưu hiện');
await p.screenshot({ path: 'docs/anh/q3-diem-luu-1280.png' });

// ---------- 2. Tải lại ----------
await p.reload();
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
await moHoSo(p);
kiem((await p.locator('#khe-ho-so .q3-muc').count()) === 1, 'tải lại trang → điểm vẫn còn');

// ---------- 3. Bay tới ----------
await p.evaluate(() => {
  const t = window.__tianliyan;
  t.laBan.tat();
  t.datTrangThai({ loDat: null, congCuCham: 'cao-do', cheDo: '2d' });
  t.map.jumpTo({ center: [105.85, 21.03], zoom: 11, bearing: 0, pitch: 0 });
});
await p.waitForTimeout(500);
await p.click('[data-id=diem-bay]');
await p.waitForTimeout(4000);
await choBanDoXong(p).catch(() => {});
const sau = await p.evaluate(() => {
  const t = window.__tianliyan, c = t.map.getCenter(), lb = t.laBan.layLaBan();
  return { lng: c.lng, lat: c.lat, zoom: t.map.getZoom(), cheDo: t.layTrangThai().cheDo, lo: t.layTrangThai().loDat, lb, cong: t.layTrangThai().congCuCham,
    mc: !document.querySelector('.mc-bang').hidden && !document.querySelector('.mc-nut-gon').hidden };
});
kiem(Math.abs(sau.lng - 103.7753) < 0.02 && Math.abs(sau.lat - 22.3031) < 0.02 && Math.abs(sau.zoom - 15) < 0.6 && sau.cheDo === '3d', `bay tới → về đúng chỗ, zoom, chế độ 3D (${sau.lng.toFixed(4)}, ${sau.lat.toFixed(4)}, z${sau.zoom.toFixed(1)}, ${sau.cheDo})`);
kiem(sau.lb.bat && Math.abs(sau.lb.tam.lng - 103.7753) < 1e-6 && Math.abs(sau.lb.gocBacThat - 222.2) < 1e-6 && sau.lb.loaiBac === 'that', 'bay tới → khôi phục la bàn (tâm, góc, bắc thật)');
kiem(sau.lo?.goc.length === 4 && sau.lo.dong, 'bay tới → khôi phục lô đất');
kiem(sau.cong === 'mat-cat' && sau.mc, 'bay tới → khôi phục mặt cắt (công cụ bật, có kết quả)');
kiem((await p.inputValue('[data-id=xuat-ten]')) === 'Mộ tổ – đồi Cấn', 'bay tới → thẻ Xuất điền sẵn tên điểm');
await p.screenshot({ path: 'docs/anh/q3-diem-bay-toi-1280.png' });

// ---------- 4. Sửa, xoá ----------
await moHoSo(p); // thẻ vẫn mở sau "Bay tới" thì giữ
await p.click('[data-id=diem-sua]');
await p.fill('[data-id=diem-sua-ten]', 'Mộ tổ (đã sửa)');
await p.click('[data-id=diem-sua-luu]');
kiem((await p.textContent('#khe-ho-so .q3-muc-ten')) === 'Mộ tổ (đã sửa)', 'sửa tên điểm');
await p.click('[data-id=diem-xoa]');
kiem(await p.isVisible('[data-id=diem-xoa-chac]'), 'xoá → hỏi lại');
await p.click('[data-id=diem-xoa-khong]');
kiem((await p.locator('#khe-ho-so .q3-muc').count()) === 1, '"Không" → điểm giữ nguyên');

// ---------- 5. Xuất / nhập tệp ----------
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-id=diem-xuat-tep]')]);
const tepJson = join(thuMuc, dl.suggestedFilename());
await dl.saveAs(tepJson);
const tep = JSON.parse(readFileSync(tepJson, 'utf8'));
kiem(tep.phienBan === 1 && tep.ungDung === 'tianliyan' && tep.loai === 'diem-khao-sat' && tep.diem.length === 1, `xuất tệp JSON ${dl.suggestedFilename()} có số phiên bản`);
kiem(!(await p.isVisible('#khe-ho-so .q3-nhac')), 'sao lưu xong → nhắc sao lưu ẩn');

const hong = join(thuMuc, 'hong.json');
writeFileSync(hong, '{"ungDung":"tianliyan","loai":"diem-khao-sat","phienBan":1,"diem":[{"id":"x","ten":"Hỏng","viTri":{"lng":999}}]}');
await p.setInputFiles('[data-id=diem-o-tep]', hong);
await p.waitForTimeout(300);
const tinHong = await p.textContent('.dk-tin');
kiem(/Không nhập.*hỏng.*Dữ liệu đang có giữ nguyên/.test(tinHong) && (await p.locator('#khe-ho-so .q3-muc').count()) === 1, `nhập tệp hỏng → báo lỗi rõ, dữ liệu giữ nguyên: "${tinHong}"`);
writeFileSync(join(thuMuc, 'rac.json'), 'không phải json');
await p.setInputFiles('[data-id=diem-o-tep]', join(thuMuc, 'rac.json'));
await p.waitForTimeout(300);
kiem(/JSON hợp lệ/.test(await p.textContent('.dk-tin')), 'nhập tệp không phải JSON → báo lỗi');

// Tệp trùng (cùng id, ghi chú khác) + 1 điểm mới.
const trung = structuredClone(tep);
trung.diem[0].ghiChu = 'BẢN TRONG TỆP';
trung.diem.push({ ...structuredClone(tep.diem[0]), id: 'moi-1', ten: 'Điểm mới từ tệp', viTri: { lng: 108.44, lat: 11.94 } });
writeFileSync(join(thuMuc, 'trung.json'), JSON.stringify(trung));
await p.setInputFiles('[data-id=diem-o-tep]', join(thuMuc, 'trung.json'));
await p.waitForTimeout(300);
kiem(await p.isVisible('[data-id=diem-nhap-ghi-de]') && /1 điểm trùng.*1 điểm mới/.test(await p.textContent('#khe-ho-so .q3-hoi')), 'nhập tệp trùng → hỏi giữ / ghi đè');
await p.screenshot({ path: 'docs/anh/q3-diem-hoi-trung-1280.png' });
await p.click('[data-id=diem-nhap-giu]');
let ds = await p.evaluate(() => JSON.parse(localStorage.getItem('tianliyan:diem-khao-sat:v1')).diem);
kiem(ds.length === 2 && ds.find((x) => x.id === tep.diem[0].id).ghiChu !== 'BẢN TRONG TỆP', '"Giữ bản đang có" → thêm điểm mới, điểm trùng giữ nguyên');
await p.setInputFiles('[data-id=diem-o-tep]', join(thuMuc, 'trung.json'));
await p.waitForTimeout(300);
await p.click('[data-id=diem-nhap-ghi-de]');
ds = await p.evaluate(() => JSON.parse(localStorage.getItem('tianliyan:diem-khao-sat:v1')).diem);
kiem(ds.length === 2 && ds.find((x) => x.id === tep.diem[0].id).ghiChu === 'BẢN TRONG TỆP', '"Ghi đè" → điểm trùng thay bằng bản trong tệp');
kiem(await p.isVisible('#khe-ho-so .q3-nhac'), 'đổi dữ liệu sau sao lưu → nhắc sao lưu hiện lại');

// ---------- 6. Bộ nhớ đầy ----------
await p.evaluate(() => {
  const goc = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === 'tianliyan:diem-khao-sat:v1') { const e = new Error('The quota has been exceeded.'); e.name = 'QuotaExceededError'; throw e; }
    return goc.call(this, k, v);
  };
});
await p.fill('[data-id=diem-ten]', 'Không lưu được');
await p.click('[data-id=diem-luu]');
await p.waitForTimeout(800);
const tinDay = await p.textContent('.dk-tin');
kiem(/đầy/.test(tinDay) && (await p.locator('#khe-ho-so .q3-muc').count()) === 2, `bộ nhớ đầy → báo lỗi, danh sách giữ nguyên: "${tinDay}"`);
await p.click('[data-id=diem-xoa]');
await p.click('[data-id=diem-xoa-chac]');
kiem((await p.locator('#khe-ho-so .q3-muc').count()) === 2 && /đầy/.test(await p.textContent('.dk-tin')), 'xoá khi bộ nhớ lỗi → không mất điểm nào (giữ nguyên)');
await ctx.close();

// ---------- 6b. Kho hỏng mà không cất được bản gốc → khoá ghi, tải dữ liệu gốc ----------
{
  const GOC_HONG = '{"phienBan":1,"diem":[{"id":"x"}]'; // JSON cụt (hỏng)
  const c3 = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const q = await c3.newPage();
  q.on('pageerror', (e) => kiem(false, `kho hỏng: lỗi trang ${e.message}`));
  await q.addInitScript((g) => {
    if (!sessionStorage.getItem('da-dat')) { localStorage.clear(); localStorage.setItem('tianliyan:diem-khao-sat:v1', g); sessionStorage.setItem('da-dat', '1'); }
    const goc = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.startsWith('tianliyan:diem-khao-sat:hong')) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
      return goc.call(this, k, v);
    };
  }, GOC_HONG);
  await q.goto(GOC + '#13/11.94/108.44/0/0');
  await q.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
  await moHoSo(q);
  kiem(/KHOÁ GHI/.test(await q.textContent('.dk-tin')) && (await q.isVisible('[data-id=diem-tai-goc]')), 'kho hỏng + không cất được bản gốc → báo khoá ghi, có nút "Tải dữ liệu gốc"');
  await q.click('[data-id=diem-luu]');
  await q.waitForTimeout(500);
  kiem((await q.evaluate(() => localStorage.getItem('tianliyan:diem-khao-sat:v1'))) === GOC_HONG && /Chưa lưu/.test(await q.textContent('.dk-tin')), 'đang khoá: "Lưu điểm" không ghi đè bản gốc');
  const [dlg] = await Promise.all([q.waitForEvent('download'), q.click('[data-id=diem-tai-goc]')]);
  const tepGoc = join(thuMuc, dlg.suggestedFilename());
  await dlg.saveAs(tepGoc);
  kiem(readFileSync(tepGoc, 'utf8') === GOC_HONG, 'tải dữ liệu gốc → tệp đúng nguyên bản gốc');
  // Chỉ bấm tải chưa mở khoá (trang không biết tải có thành công) – phải xác nhận "Tôi đã lưu bản gốc".
  await q.click('[data-id=diem-luu]');
  await q.waitForTimeout(400);
  kiem((await q.evaluate(() => localStorage.getItem('tianliyan:diem-khao-sat:v1'))) === GOC_HONG, 'mới bấm tải (chưa xác nhận) → vẫn khoá, không ghi đè');
  await q.click('[data-id=diem-da-luu-goc]');
  await q.click('[data-id=diem-luu]');
  await q.waitForFunction(() => document.querySelectorAll('#khe-ho-so .q3-muc').length === 1, null, { timeout: 30000 }).catch(() => {});
  kiem((await q.locator('#khe-ho-so .q3-muc').count()) === 1, 'xác nhận "Tôi đã lưu bản gốc" → lưu điểm được');
  await c3.close();
}

// ---------- 7. Màn nhỏ ----------
for (const [w, h] of [[375, 812], [667, 375]]) {
  const c2 = await b.newContext({ viewport: { width: w, height: h } });
  const q = await c2.newPage();
  q.on('pageerror', (e) => kiem(false, `${w}×${h}: lỗi trang ${e.message}`));
  await q.goto(GOC + '#14/11.94/108.44/0/0');
  await q.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
  await moHoSo(q);
  await q.fill('[data-id=diem-ten]', 'Đà Lạt');
  await q.click('[data-id=diem-luu]');
  await q.waitForFunction(() => document.querySelectorAll('#khe-ho-so .q3-muc').length === 1, null, { timeout: 30000 });
  await q.waitForTimeout(400);
  const bc = await q.evaluate(() => {
    const khuTren = document.getElementById('khu-tren').getBoundingClientRect();
    const the = document.querySelector('#khe-ho-so .q3-the').getBoundingClientRect();
    const nho = [...document.querySelectorAll('#khe-ho-so button, #khe-ho-so input:not([type=file]), #khe-ho-so textarea')].filter((e) => e.getClientRects().length)
      .map((e) => [e.dataset.id, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([id, r]) => `${id} ${Math.round(r.width)}×${Math.round(r.height)}`);
    const thay = { left: the.left, right: the.right, top: Math.max(the.top, khuTren.top), bottom: Math.min(the.bottom, khuTren.bottom) };
    const cham = ['.maplibregl-ctrl-top-right', '.maplibregl-ctrl-attrib', '.maplibregl-ctrl-scale', '#phien-ban'].filter((s) => {
      const e = document.querySelector(s); if (!e || !e.getClientRects().length) return false;
      const r = e.getBoundingClientRect();
      return Math.min(r.right, thay.right) - Math.max(r.left, thay.left) > 0 && Math.min(r.bottom, thay.bottom) - Math.max(r.top, thay.top) > 0;
    });
    return { nho, ngoai: the.left < -0.5 || the.right > innerWidth + 0.5, tran: document.documentElement.scrollWidth > innerWidth, cham };
  });
  kiem(!bc.nho.length && !bc.ngoai && !bc.tran && !bc.cham.length, `${w}×${h}: thẻ Hồ sơ – nút ≥ 44 px, trong màn, không tràn, không chồng khối góc (${JSON.stringify(bc)})`);
  await q.screenshot({ path: `docs/anh/q3-diem-${w}x${h}.png` });
  await c2.close();
}

await b.close();
tat();
console.log(loi ? `CÓ ${loi} LỖI` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
