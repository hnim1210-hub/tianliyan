// Kiểm mặt cắt (C2) + lớp độ dốc/hướng sườn (C3) trong app thật và chụp ảnh docs/anh/ (Q2).
// Cần `npm run build` trước. Chạy: node scripts/kiem-mat-cat.mjs
// Ghi chú: dùng cổng 4173 (CORS R2 chỉ cho cổng này) → mặt cắt ở Việt Nam đọc FABDEM như app thật.
import { mkdirSync } from 'node:fs';
import { batMayChu, choBanDoXong, GOC, moTrinhDuyet } from './chung.mjs';

const ANH = new URL('../docs/anh/', import.meta.url).pathname;
/** Vùng chạm tối thiểu (B9) và độ cao chính thức Fansipan / sai số cho phép ở đỉnh nhọn (GOAL B8). */
const VUNG_CHAM = 44;
const CAO_FANSIPAN = 3143;
const SAI_SO_DINH_NHON = 50;
/** Cỡ màn kiểm che khuất: điện thoại dọc (2 cỡ), điện thoại ngang, tablet dọc, máy tính. */
const CO_MAN_XOAY = [[375, 700, true], [375, 812, true], [812, 375, true], [768, 1024, true], [1280, 800, false]];
const NGHIENG_KIEM = 60;
const XOAY_KIEM = 70;
mkdirSync(ANH, { recursive: true });
const loi = [];
const dat = (dk, ghi) => {
  console.log(`${dk ? 'ĐẠT ' : 'LỖI '} ${ghi}`);
  if (!dk) loi.push(ghi);
};

const tat = await batMayChu();
const tb = await moTrinhDuyet();

async function moTrang(rong, cao, hash) {
  const page = await tb.newPage({ viewport: { width: rong, height: cao }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => loi.push(`pageerror: ${e.message}`));
  await page.addInitScript(() => localStorage.clear());
  await page.goto(`${GOC}#${hash}`);
  await page.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120_000 });
  await choBanDoXong(page);
  return page;
}

/** Nhấp đúng điểm (lng, lat) trên bản đồ. */
async function nhap(page, lng, lat) {
  const p = await page.evaluate(([x, y]) => {
    const m = window.__tianliyan.map;
    const q = m.project([x, y]);
    const r = m.getCanvas().getBoundingClientRect();
    return { x: q.x + r.left, y: q.y + r.top };
  }, [lng, lat]);
  await page.mouse.click(p.x, p.y);
}

async function moCongCuNeuGon(page) {
  const gon = page.locator('[data-id="cong-cu"]');
  if (await gon.isVisible()) {
    if ((await gon.getAttribute('aria-expanded')) !== 'true') await gon.click();
  }
}

/** Chờ có kết quả mặt cắt (nút Gọn/Mở hiện). Tích hợp GĐ2: bản đồ không tự thu nhỏ nữa – màn chật thì bảng tự thu gọn về
 *  một dòng; muốn xem biểu đồ thì bấm "Mở" như người dùng (moChiTiet). */
function choKetQua(page) {
  return page.waitForFunction(() => !document.querySelector('.mc-nut-gon').hidden, null, { timeout: 60_000 });
}
async function moChiTiet(page, cham = false) {
  if (!(await page.evaluate(() => document.querySelector('.mc-chi-tiet').hidden))) return false;
  console.log('   bảng tự thu gọn (màn chật, không tự thu nhỏ bản đồ) → bấm "Mở" như người dùng');
  await (cham ? page.tap('.mc-nut-gon') : page.click('.mc-nut-gon'));
  await page.waitForFunction(() => !document.querySelector('.mc-chi-tiet').hidden, null, { timeout: 5000 });
  return true;
}

/** Phần tử thật sự nằm trên cùng tại tâm dấu (elementFromPoint) phải là chính dấu đó → không bị lớp phủ nào che. */
function kiemCheKhuat(page) {
  return page.evaluate(() => {
    const lo = (e) => {
      if (!e) return false;
      const cu = e.style.pointerEvents;
      e.style.pointerEvents = 'auto'; // dấu con trỏ đặt pointer-events:none – bật tạm để đo
      const r = e.getBoundingClientRect();
      const tren = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)[0]; // phần tử trên cùng tại tâm dấu
      e.style.pointerEvents = cu;
      return !!tren && (tren === e || e.contains(tren));
    };
    const [a, b] = [...document.querySelectorAll('.mc-dau-diem')];
    return { A: lo(a), B: lo(b), conTro: lo(document.querySelector('.mc-dau-con-tro')) };
  });
}

/**
 * Tích hợp GĐ2 – bản đồ không tự thu nhỏ: A, B, con trỏ phải cùng lộ, TRỪ khi không vừa vùng trống (đoạn A–B trên màn dài hơn
 * chỗ trống, người dùng đã tự "Mở" bảng nên không được thu gọn). Khi đó chấp nhận là GIỚI HẠN CHỖ nếu: bộ điều phối tự báo
 * không vừa (mức > 0 hoặc null), con trỏ (điểm đang xem) vẫn lộ, và ít nhất một đầu A/B lộ.
 */
async function kiemLo(page, che, moTa, zoomTruoc) {
  if (che.A && che.B && che.conTro) return dat(true, moTa);
  const vt = await page.evaluate(() => window.__tianliyan.vungTrong());
  const zoom = await page.evaluate(() => window.__tianliyan.map.getZoom());
  const gioiHan = (!vt || vt.muc > 0) && che.conTro && (che.A || che.B) && !(zoom < zoomTruoc - 1e-6);
  if (!gioiHan && process.env.GO_LOI) console.log(JSON.stringify(await page.evaluate(() => window.__nhatKyVungTrong?.map((x) => [x.lanThu, x.batBuoc, x.kq.muc, Math.round(x.kq.dx), Math.round(x.kq.dy)]))));
  dat(gioiHan, `${moTa} → GIỚI HẠN CHỖ (không tự thu nhỏ bản đồ): giữ con trỏ + ${che.A ? 'A' : 'B'}; bộ điều phối ${JSON.stringify(vt)}; zoom ${zoom.toFixed(2)} (trước ${zoomTruoc.toFixed(2)})`);
}

/**
 * Nút × đóng bảng: vùng chạm thật ≥ 44 × 44: hình bao ≥ 44 và điểm cách mép 1 px ở giữa 4 cạnh + tâm đều trúng chính nút
 * (không đo sát góc: nút bo góc nên điểm góc nằm ngoài hình nút theo đúng cách trình duyệt nhận chạm).
 */
async function kiemNutDong(page, ten = '1280') {
  const kq = await page.evaluate(() => {
    const n = document.querySelector('.mc-dong');
    const r = n.getBoundingClientRect();
    const goc = [[r.width / 2, 1], [r.width / 2, r.height - 1], [1, r.height / 2], [r.width - 1, r.height / 2], [r.width / 2, r.height / 2]].map(([x, y]) => {
      const e = document.elementFromPoint(r.left + x, r.top + y);
      return e === n || n.contains(e);
    });
    return { w: Math.round(r.width), h: Math.round(r.height), goc };
  });
  dat(kq.w >= VUNG_CHAM && kq.h >= VUNG_CHAM && kq.goc.every(Boolean), `${ten}: nút × vùng chạm ${kq.w}×${kq.h}, mép 4 cạnh + tâm trúng nút`);
}

// ---------- 1. Mặt cắt qua Fansipan (máy tính, 2D) ----------
// Đường cắt đi ĐÚNG qua đỉnh Fansipan (22.30306° B, 103.77528° Đ): A, B đối xứng qua đỉnh.
const DINH = [103.77528, 22.30306];
const A = [DINH[0] - 0.02, DINH[1] - 0.007];
const B = [DINH[0] + 0.02, DINH[1] + 0.007];
let page = await moTrang(1280, 800, '13.6/22.3025/103.7765/0/0');
await page.click('[data-id="mat-cat"]');
dat(await page.locator('.mc-bang').isVisible(), 'bấm "Mặt cắt" → hiện bảng');
dat((await page.locator('.mc-tin').textContent()).includes('điểm đầu A'), 'nhắc chọn điểm A');
await kiemNutDong(page);
await nhap(page, ...A);
await nhap(page, ...B);
await choKetQua(page);
await moChiTiet(page);
// Rê chuột qua bản đồ vẫn hiện "cao độ tại con trỏ" (P4) – đúng; nhưng CHẠM không được chọn điểm đo cao độ.
const nguonCaoDo = await page.evaluate(() => document.querySelector('#khe-cao-do .tk-cao-do')?.dataset.nguon ?? null);
const soDauP4 = await page.locator('.tk-dau').count();
dat(nguonCaoDo !== 'diem-chon' && soDauP4 === 0, 'chạm khi đang mặt cắt không chọn điểm đo cao độ (P4)');
const kq = await page.evaluate(async () => {
  const so = [...document.querySelectorAll('.mc-muc')].map((m) => [m.querySelector('dt').textContent, m.querySelector('dd').textContent]);
  // Dữ liệu mặt cắt lấy lại qua bộ đọc chung tại điểm cao nhất để đối chiếu.
  return { so: Object.fromEntries(so), svg: document.querySelector('.mc-svg').outerHTML.length };
});
console.log('   số liệu:', JSON.stringify(kq.so));
const cao = Number(kq.so['Cao nhất'].replace(/\D/g, ''));
dat(Math.abs(cao - CAO_FANSIPAN) <= SAI_SO_DINH_NHON, `cao nhất qua đỉnh Fansipan ${cao} m (chính thức ${CAO_FANSIPAN} m, lệch ≤ ${SAI_SO_DINH_NHON} m)`);
dat(['Dài', 'Cao nhất', 'Thấp nhất', 'Chênh cao'].every((k) => kq.so[k]), 'có đủ dài, cao nhất, thấp nhất, chênh cao');
const dai = Number(kq.so['Dài'].replace(' km', '').replace(',', '.'));
const haversine = (p, q) => { const r = (d) => (d * Math.PI) / 180; const h = Math.sin(r(q[1] - p[1]) / 2) ** 2 + Math.cos(r(p[1])) * Math.cos(r(q[1])) * Math.sin(r(q[0] - p[0]) / 2) ** 2; return 2 * 6371.0088 * Math.asin(Math.sqrt(h)); };
dat(Math.abs(dai - haversine(A, B)) <= 0.01, `tổng dài ${dai} km (haversine A–B ${haversine(A, B).toFixed(2)} km)`);
// Chênh cao = cao nhất − thấp nhất
const thap = Number(kq.so['Thấp nhất'].replace(/\D/g, ''));
dat(Number(kq.so['Chênh cao'].replace(/\D/g, '')) === cao - thap, `chênh cao ${kq.so['Chênh cao']} = cao nhất − thấp nhất đang hiện (khớp tuyệt đối)`);

// Rê chuột trên biểu đồ → dấu chạy theo trên bản đồ, đúng tọa độ điểm mẫu, cao độ khớp bộ đọc chung.
const hop = await page.locator('.mc-svg').boundingBox();
await page.mouse.move(hop.x + hop.width * 0.55, hop.y + hop.height / 2);
const dau = await page.evaluate(async () => {
  const t = window.__tianliyan;
  const m = document.querySelector('.mc-dau-con-tro');
  if (!m) return null;
  const r = m.getBoundingClientRect();
  const c = t.map.getCanvas().getBoundingClientRect();
  const ll = t.map.unproject([r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top]);
  const nhan = document.querySelector('.mc-nhan-con-tro').textContent;
  const doc = await t.docCaoDo(ll.lng, ll.lat);
  return { lng: ll.lng, lat: ll.lat, nhan, caoDo: doc?.caoDo };
});
dat(!!dau, 'rê biểu đồ → có dấu trên bản đồ (2D)');
if (dau) {
  // Dấu phải nằm trên đoạn A–B (khoảng cách vuông góc nhỏ).
  const t = ((dau.lng - A[0]) * (B[0] - A[0]) + (dau.lat - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2);
  const lech = Math.hypot(A[0] + t * (B[0] - A[0]) - dau.lng, A[1] + t * (B[1] - A[1]) - dau.lat) * 111_000;
  dat(lech < 20 && t > 0.2 && t < 0.8, `dấu nằm trên đường A–B (lệch ${lech.toFixed(1)} m, vị trí ${(t * 100).toFixed(0)} %)`);
  const soNhan = Number(dau.nhan.split(' m')[0].replace(/\D/g, ''));
  dat(Math.abs(soNhan - dau.caoDo) <= 15, `nhãn con trỏ ${dau.nhan} ≈ cao độ đọc tại dấu ${dau.caoDo} m`);
}
dat(await page.evaluate(() => { const g = document.querySelector('.mc-con-tro'); return getComputedStyle(g).display !== 'none' && g.querySelector('line').getAttribute('x1') !== null; }), 'rê biểu đồ → vạch + chấm con trỏ hiện TRONG biểu đồ');
await page.screenshot({ path: `${ANH}q2-mat-cat-fansipan-2d.png` });

// 3D, phóng đại 3×: số liệu không đổi (không nhân phóng đại), dấu vẫn hiện.
await page.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 3 }));
await page.waitForTimeout(1500);
await choBanDoXong(page);
await page.mouse.move(hop.x + hop.width * 0.3, hop.y + hop.height / 2);
const so3d = await page.evaluate(() => document.querySelector('.mc-so-lieu').textContent);
dat(so3d.includes(kq.so['Cao nhất']), 'ở 3D ×3 số cao nhất không đổi (không nhân phóng đại)');
dat(await page.locator('.mc-dau-con-tro').isVisible(), 'rê biểu đồ → có dấu trên bản đồ (3D)');
await page.screenshot({ path: `${ANH}q2-mat-cat-fansipan-3d.png` });

// Tắt mặt cắt → bỏ đường, dấu; chạm lại đo cao độ (P4) như cũ.
await page.click('[data-id="mat-cat"]');
const conDuong = await page.evaluate(() => window.__tianliyan.map.getSource('mat-cat')._data?.features?.length ?? 0);
dat(conDuong === 0 && !(await page.locator('.mc-dau-diem').count()), 'tắt mặt cắt → bỏ đường và dấu A/B');
await page.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
await page.waitForTimeout(800);
await nhap(page, 103.7753, 22.3031);
await page.waitForFunction(() => document.querySelector('#khe-cao-do .tk-cao-do')?.dataset.lng, null, { timeout: 30_000 });
dat(true, 'tắt mặt cắt → chạm bản đồ lại hiện cao độ tại điểm (P4)');
await page.close();

// ---------- 2. Lớp độ dốc + hướng sườn ở Đà Lạt ----------
const DA_LAT = '13/11.94/108.44/0/0';
page = await moTrang(1280, 800, DA_LAT);
const t0 = Date.now();
await page.click('[data-id="lop"]');
await page.click('[data-id="do-doc"]');
await choBanDoXong(page);
const msDoDoc = Date.now() - t0;
const lopDoDoc = await page.evaluate(() => {
  const m = window.__tianliyan.map;
  return { co: !!m.getLayer('dia-the'), tren: m.getStyle().layers.map((l) => l.id) };
});
dat(lopDoDoc.co, 'bật "Độ dốc" → có lớp dia-the');
const tt = lopDoDoc.tren;
dat(tt.indexOf('do-bong') < tt.indexOf('dia-the') && tt.indexOf('dia-the') < tt.indexOf('duong'), 'lớp dia-the nằm trên đổ bóng, dưới đường (THU_TU_LOP)');
dat(await page.locator('.dt-chu-giai').isVisible(), 'có chú giải độ dốc');
await page.keyboard.press('Escape');
await page.screenshot({ path: `${ANH}q2-do-doc-da-lat.png` });
await page.click('[data-id="lop"]');
await page.click('[data-id="huong-suon"]');
await choBanDoXong(page);
dat((await page.locator('[data-id="do-doc"]').getAttribute('aria-pressed')) === 'false', 'bật hướng sườn thì tắt độ dốc (một lúc một lớp)');
dat((await page.locator('.dt-la-ban .dt-huong').count()) === 8, 'chú giải hướng sườn đủ 8 hướng');
await page.keyboard.press('Escape');
await page.screenshot({ path: `${ANH}q2-huong-suon-da-lat.png` });
await page.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 1.5 }));
await page.waitForTimeout(1500);
await choBanDoXong(page);
await page.screenshot({ path: `${ANH}q2-huong-suon-da-lat-3d.png` });
await page.close();

// Tham khảo hiệu năng: thời gian từ mở trang tới bản đồ xong, không / có lớp độ dốc (container không GPU – chỉ so sánh).
for (const diaThe of ['tat', 'do-doc']) {
  const p = await tb.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript((d) => {
    localStorage.clear();
    if (d !== 'tat') localStorage.setItem('tianliyan:trang-thai:v1', JSON.stringify({ trangThai: { diaThe: d, cheDo: '2d' } }));
    else localStorage.setItem('tianliyan:trang-thai:v1', JSON.stringify({ trangThai: { cheDo: '2d' } }));
  }, diaThe);
  const bd = Date.now();
  await p.goto(`${GOC}#${DA_LAT}`);
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120_000 });
  await choBanDoXong(p);
  console.log(`   tham khảo: tải Đà Lạt 2D (${diaThe}) ${Date.now() - bd} ms`);
  await p.close();
}
console.log(`   tham khảo: bật độ dốc đến khi vẽ xong ${msDoDoc} ms`);

// ---------- 3. Không bị che: 375 (điện thoại), 768 (tablet dọc), 1280 (máy tính); bật cả mặt cắt + độ dốc ----------
for (const [rong, cao, cham, ten] of [[375, 740, true, '375'], [768, 1024, true, '768'], [1280, 800, false, '1280']]) {
  const ctx = await tb.newContext({ viewport: { width: rong, height: cao }, hasTouch: cham, isMobile: cham && rong < 600 });
  page = await ctx.newPage();
  page.on('pageerror', (e) => loi.push(`pageerror: ${e.message}`));
  await page.addInitScript(() => localStorage.clear());
  await page.goto(`${GOC}#13.2/22.3025/103.7765/0/0`);
  await page.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120_000 });
  await choBanDoXong(page);
  const bam = (sel) => (cham ? page.tap(sel) : page.click(sel));
  await page.evaluate(() => window.__tianliyan.datTrangThai({ diaThe: 'do-doc' }));
  await moCongCuNeuGon(page);
  await bam('[data-id="mat-cat"]');
  const caoBang = await page.locator('.mc-bang').evaluate((e) => e.getBoundingClientRect().height);
  dat(caoBang <= 2 * VUNG_CHAM + 8, `${ten}: chưa chọn điểm → bảng mặt cắt gọn (${Math.round(caoBang)} px)`);
  dat(!(await page.isVisible('[data-id="cong-cu"][aria-expanded="true"]')), `${ten}: bật mặt cắt → "Công cụ" tự thu gọn (màn nhỏ)`);
  // Chạm A, B ở nửa dưới bản đồ (chỗ dễ bị bảng/chú giải che khi bảng giãn ra).
  const khung = await page.evaluate(() => { const r = window.__tianliyan.map.getCanvas().getBoundingClientRect(); return { w: r.width, h: r.height }; });
  const chamMan = async (x, y) => (cham ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  await chamMan(khung.w * 0.15, khung.h * 0.72);
  await chamMan(khung.w * 0.8, khung.h * 0.6);
  await choKetQua(page);
  await page.waitForTimeout(1200); // chờ bản đồ dịch cho A, B lộ ra
  await choBanDoXong(page);
  await moChiTiet(page, cham);
  const svg = page.locator('.mc-svg');
  await svg.scrollIntoViewIfNeeded();
  const h = await svg.boundingBox();
  if (cham) await page.touchscreen.tap(h.x + h.width * 0.45, h.y + h.height / 2);
  else await page.mouse.move(h.x + h.width * 0.45, h.y + h.height / 2);
  await page.waitForTimeout(600);
  await choBanDoXong(page);
  const che = await kiemCheKhuat(page);
  dat(che.A && che.B && che.conTro, `${ten}: A, B, dấu con trỏ đều lộ (không bị bảng/chú giải/nút che) ${JSON.stringify(che)}`);
  dat(await page.evaluate(() => getComputedStyle(document.querySelector('.mc-con-tro')).display !== 'none'), `${ten}: con trỏ hiện trong biểu đồ`);
  const tran = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  dat(!tran, `${ten}: không tràn ngang`);
  await kiemNutDong(page, ten);
  // Thu gọn → bảng còn một dòng tóm tắt
  await bam('.mc-nut-gon');
  const caoGon = await page.locator('.mc-bang').evaluate((e) => e.getBoundingClientRect().height);
  dat(caoGon <= 3 * VUNG_CHAM && (await page.locator('.mc-tin').textContent()).includes('cao nhất'), `${ten}: thu gọn → tóm tắt một dòng (${Math.round(caoGon)} px)`);
  await bam('.mc-nut-gon');
  await page.waitForTimeout(800);
  if (cham) await page.touchscreen.tap(h.x + h.width * 0.45, h.y + h.height / 2);
  else await page.mouse.move(h.x + h.width * 0.45, h.y + h.height / 2);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${ANH}q2-mat-cat-${ten}.png` });
  await ctx.close();
}
{
  const ctx = await tb.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
  page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('tianliyan:trang-thai:v1', JSON.stringify({ trangThai: { diaThe: 'do-doc', cheDo: '2d' } })));
  await page.goto(`${GOC}#13/11.94/108.44/0/0`);
  await page.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120_000 });
  await choBanDoXong(page);
  await page.screenshot({ path: `${ANH}q2-do-doc-375.png` });
  await ctx.close();
}

// ---------- 4. Sau XOAY + NGHIÊNG 3D (60°) và ở 5 cỡ màn: A, B, dấu con trỏ vẫn lộ (GM vòng 2, lỗi 2) ----------
for (const [rong, cao, cham] of CO_MAN_XOAY) {
  const ten = `${rong}×${cao}`;
  const ctx = await tb.newContext({ viewport: { width: rong, height: cao }, hasTouch: cham, isMobile: cham && rong < 600 });
  page = await ctx.newPage();
  page.on('pageerror', (e) => loi.push(`pageerror: ${e.message}`));
  await page.addInitScript(() => localStorage.clear());
  await page.goto(`${GOC}#13.2/22.3025/103.7765/0/0`);
  await page.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120_000 });
  await choBanDoXong(page);
  await page.evaluate(() => window.__tianliyan.datTrangThai({ diaThe: 'do-doc' }));
  await moCongCuNeuGon(page);
  await (cham ? page.tap('[data-id="mat-cat"]') : page.click('[data-id="mat-cat"]'));
  const khung = await page.evaluate(() => { const r = window.__tianliyan.map.getCanvas().getBoundingClientRect(); return { w: r.width, h: r.height }; });
  const chamMan = (x, y) => (cham ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  await chamMan(khung.w * 0.2, khung.h * 0.75);
  await chamMan(khung.w * 0.75, khung.h * 0.65);
  await choKetQua(page);
  await page.waitForTimeout(1200);
  await choBanDoXong(page);
  await moChiTiet(page, cham);
  // Chọn một điểm con trỏ (chạm biểu đồ), rồi chuyển 3D, nghiêng 60° và xoay 70° (như hai ngón tay).
  const svg = page.locator('.mc-svg');
  await svg.scrollIntoViewIfNeeded();
  const h = await svg.boundingBox();
  if (cham) await page.touchscreen.tap(h.x + h.width * 0.6, h.y + h.height / 2);
  else await page.mouse.click(h.x + h.width * 0.6, h.y + h.height / 2);
  await page.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
  await page.waitForTimeout(2500); // hiệu ứng chuyển 3D + bản đồ tự dịch cho A, B lộ
  await choBanDoXong(page);
  const zoomTruocXoay = await page.evaluate(() => ((window.__nhatKyVungTrong = []), window.__tianliyan.map.getZoom()));
  // Nghiêng + xoay như hai ngón tay vừa thả (phát pitchend/rotateend như cử chỉ thật).
  await page.evaluate(([n, x]) => window.__tianliyan.map.jumpTo({ pitch: n, bearing: x }), [NGHIENG_KIEM, XOAY_KIEM]);
  await page.waitForTimeout(3000); // bản đồ tự dịch/thu nhỏ (đo lại sau mỗi lần dịch)
  await choBanDoXong(page);
  await page.waitForTimeout(800);
  const goc = await page.evaluate(() => ({ p: Math.round(window.__tianliyan.map.getPitch()), b: Math.round(window.__tianliyan.map.getBearing()) }));
  const che = await kiemCheKhuat(page);
  dat(goc.p >= NGHIENG_KIEM - 1 && Math.abs(goc.b - XOAY_KIEM) <= 1, `${ten}: nghiêng ${goc.p}° xoay ${goc.b}° đúng như thao tác`);
  await kiemLo(page, che, `${ten} sau nghiêng ${goc.p}° xoay ${goc.b}°: A, B, dấu con trỏ đều lộ ${JSON.stringify(che)}`, zoomTruocXoay);
  const tuGon = await page.evaluate(() => document.querySelector('.mc-chi-tiet').hidden);
  if (tuGon) {
    console.log(`   ${ten}: màn quá chật sau nghiêng → bảng mặt cắt tự thu gọn về một dòng (bấm "Mở" để xem lại)`);
    if (rong === 375) await page.screenshot({ path: `${ANH}q2-mat-cat-375-nghieng.png` });
    // Người dùng mở lại bảng: không bị tự thu gọn ngay (tôn trọng lựa chọn).
    await (cham ? page.tap('.mc-nut-gon') : page.click('.mc-nut-gon'));
    await page.waitForTimeout(1500);
    dat(!(await page.evaluate(() => document.querySelector('.mc-chi-tiet').hidden)), `${ten}: bấm "Mở" → bảng mở và giữ nguyên (không tự thu lại)`);
  } else {
    // Dời con trỏ sang đầu kia (phím End) → vẫn không đẩy A/B vào dưới lớp phủ.
    await svg.focus();
    await page.keyboard.press('End');
    await page.waitForTimeout(1500);
    await choBanDoXong(page);
    const che2 = await kiemCheKhuat(page);
    await kiemLo(page, che2, `${ten}: dời con trỏ về B → A, B, con trỏ vẫn lộ ${JSON.stringify(che2)}`, zoomTruocXoay);
  }
  if (rong === 1280) await page.screenshot({ path: `${ANH}q2-mat-cat-1280-nghieng.png` });
  if (rong === 812) await page.screenshot({ path: `${ANH}q2-mat-cat-812-ngang.png` });
  await ctx.close();
}

// ---------- 5. Phím mũi tên trên mặt cắt ngắn (265 m ở Hà Nội, ít mẫu): mỗi lần bấm đi một mẫu (GM vòng 2, lỗi 1) ----------
{
  page = await moTrang(1280, 800, '16/21.0285/105.8542/0/0');
  await page.click('[data-id="mat-cat"]');
  await nhap(page, 105.852, 21.028);
  await nhap(page, 105.8545, 21.0285);
  await choKetQua(page);
  await moChiTiet(page);
  const svg = page.locator('.mc-svg');
  await svg.focus();
  await page.keyboard.press('Home');
  const viTri = [];
  for (let k = 0; k < 5; k++) {
    viTri.push(Number(await svg.getAttribute('aria-valuenow')));
    await page.keyboard.press('ArrowRight');
  }
  const soMau = await page.evaluate(() => document.querySelector('.mc-svg').getAttribute('aria-valuemax'));
  const tangDan = viTri.every((v, i) => i === 0 || v > viTri[i - 1]);
  dat(tangDan, `mặt cắt ${soMau} m: mũi tên phải đi tiếp từng mẫu ${JSON.stringify(viTri)}`);
  await page.keyboard.press('ArrowLeft');
  const lui = Number(await svg.getAttribute('aria-valuenow'));
  dat(lui === viTri[4], `mũi tên trái lùi đúng một mẫu (${lui} m)`);
  await page.close();
}

await tb.close();
tat();
console.log(loi.length ? `\nCÓ ${loi.length} LỖI:\n- ${loi.join('\n- ')}` : '\nTẤT CẢ ĐẠT');
process.exit(loi.length ? 1 : 0);
