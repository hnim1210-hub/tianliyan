// Kiểm TRÁNH CHE CHUNG (tích hợp GĐ2): la bàn (Q1) và mặt cắt (Q2) CÙNG BẬT, tổ hợp cỡ màn × 2D/3D nghiêng 60° × chuỗi thao tác.
// Đo bằng HÌNH HỌC (hình chữ nhật trên màn), không dùng elementFromPoint: lớp phủ pointer-events:none vẫn che mắt nhìn.
// Phần phải lộ: tâm + tay nắm la bàn, A, B, con trỏ mặt cắt – nằm trong khung bản đồ, không chồng lớp phủ nào; zoom không tự giảm.
// Lớp phủ: thẻ con của khu trên (phần đang thấy), nút bản đồ 4 góc, ghi nguồn, ghi chú, thước, mã bản.
// Kết quả mỗi bước: ĐẠT | GIỚI HẠN (bộ điều phối tự báo không vừa chỗ trống – không được thu nhỏ bản đồ; vẫn giữ tâm la bàn và
// con trỏ/1 đầu mặt cắt) | LỖI. Chạy: npm run build && node scripts/kiem-tranh-che-chung.mjs
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const CO_MAN = [[375, 700], [375, 812], [812, 375], [375, 260], [768, 1024], [800, 1280], [1280, 800]];
const DUNG_SAI_ZOOM_3D = 0.5; // xem chú thích ở kiem()
const tat = await batMayChu();
const b = await moTrinhDuyet();
const dem = { dat: 0, gioiHan: 0, loi: 0 };
const dongLoi = [];

/** Đo: hình mục tiêu, lớp phủ, khung; trả danh sách mục tiêu bị che / ra ngoài. */
const doChe = (p) => p.evaluate(() => {
  // Hiện thật: dùng hình chữ nhật (đúng cả SVG – không có offsetParent – và phần tử position:fixed); display:none ở tổ tiên → không có hình.
  const hien = (e) => {
    if (!e?.isConnected || e.hidden) return false;
    const r = e.getBoundingClientRect();
    if (!e.getClientRects().length || r.width <= 0 || r.height <= 0) return false;
    const st = getComputedStyle(e);
    return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0;
  };
  const khung = document.getElementById('ban-do').getBoundingClientRect();
  const khuTren = document.getElementById('khu-tren').getBoundingClientRect();
  const phu = [];
  for (const con of document.getElementById('khu-tren').children) {
    if (!hien(con)) continue;
    const chau = [...con.children].filter(hien);
    for (const e of chau.length ? chau : [con]) {
      const r = e.getBoundingClientRect();
      const t = Math.max(r.top, khuTren.top), d = Math.min(r.bottom, khuTren.bottom);
      if (d > t) phu.push({ ten: e.id || con.id || e.className, left: r.left, right: r.right, top: t, bottom: d });
    }
  }
  for (const s of ['.maplibregl-ctrl-top-right > *', '.maplibregl-ctrl-top-left > *', '.maplibregl-ctrl-bottom-right > *',
    '.maplibregl-ctrl-bottom-left > *', '#phien-ban'])
    for (const e of document.querySelectorAll(s)) if (hien(e)) { const r = e.getBoundingClientRect(); phu.push({ ten: e.className.toString().slice(10, 40) || e.id, left: r.left, right: r.right, top: r.top, bottom: r.bottom }); }
  const muc = {};
  const them = (ten, e) => { if (hien(e)) muc[ten] = e.getBoundingClientRect(); };
  them('tâm la bàn', document.querySelector('.lb-tam'));
  them('tay nắm', document.querySelector('.lb-tay-nam-hinh'));
  const [a, bb] = document.querySelectorAll('.mc-dau-diem');
  them('A', a);
  them('B', bb);
  const ct = document.querySelector('.mc-dau-con-tro');
  if (ct?.isConnected) them('con trỏ', ct);
  const kq = {};
  for (const [ten, r] of Object.entries(muc)) {
    const ngoai = r.left < khung.left || r.right > khung.right || r.top < khung.top || r.bottom > khung.bottom;
    const che = phu.filter((o) => r.left < o.right && o.left < r.right && r.top < o.bottom && o.top < r.bottom).map((o) => o.ten);
    kq[ten] = ngoai ? ['ngoài màn'] : che;
  }
  const nk = globalThis.__nhatKyVungTrong;
  return { kq, vt: window.__tianliyan.vungTrong(), zoom: window.__tianliyan.map.getZoom(), go: nk && { dau: [...document.querySelectorAll('.mc-dau-diem')].map((e) => [e.textContent, e.getBoundingClientRect().x | 0, e.style.opacity, e.className]), nk: nk.slice(-14), tam: window.__tianliyan.map.getCenter().lng.toFixed(6) } };
});

async function choYen(p) {
  await p.waitForTimeout(700);
  await p.waitForFunction(() => !window.__tianliyan.map.isMoving(), null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(400);
}

// Chạy một phần: node scripts/kiem-tranh-che-chung.mjs 375x700 812x375
const chon = process.argv.slice(2);
for (const [w, h] of CO_MAN.filter(([w, h]) => !chon.length || chon.includes(`${w}x${h}`)))
  for (const cheDo of ['2d', '3d']) {
    const ten = `${w}×${h} ${cheDo.toUpperCase()}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => { dem.loi++; dongLoi.push(`${ten}: lỗi trang ${e.message}`); });
    await p.addInitScript(() => localStorage.clear());
    if (process.env.GO_LOI) await p.addInitScript(() => { globalThis.__nhatKyVungTrong = []; });
    await p.goto(GOC + '#14/22.3025/103.7765/0/0');
    await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
    if (cheDo === '3d') {
      await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
      await p.waitForTimeout(800);
      await p.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 60 }));
    }
    await choBanDoXong(p).catch(() => {});
    if (process.env.GO_LOI) await p.evaluate(() => window.__tianliyan.map.on('moveend', (e) => globalThis.__nhatKyVungTrong.push({ moveend: window.__tianliyan.map.getCenter().lng.toFixed(6), A: document.querySelector('.mc-dau-diem')?.getBoundingClientRect().x | 0 })));
    const zoom0 = await p.evaluate(() => window.__tianliyan.map.getZoom());

    const kiem = async (buoc) => {
      await choYen(p);
      const { kq, vt, zoom, go } = await doChe(p);
      const bi = Object.entries(kq).filter(([, c]) => c.length);
      const moTa = `${ten} · ${buoc}`;
      // 2D: zoom không được giảm chút nào. 3D có địa hình: khi tâm bản đồ dời qua vùng cao/thấp, MapLibre tự tính lại zoom để giữ
      // độ cao camera (giống người dùng tự kéo bản đồ) – cho phép lệch nhỏ (≤ DUNG_SAI_ZOOM_3D), ghi lại; giảm hơn thế là LỖI.
      if (cheDo === '3d' && zoom < zoom0 - 1e-6 && zoom >= zoom0 - DUNG_SAI_ZOOM_3D) dem.zoomDiaHinh = (dem.zoomDiaHinh ?? 0) + 1;
      if (zoom < zoom0 - (cheDo === '3d' ? DUNG_SAI_ZOOM_3D : 1e-6)) {
        dem.loi++;
        dongLoi.push(`${moTa}: zoom tự giảm ${zoom0.toFixed(2)} → ${zoom.toFixed(2)}`);
        return console.log(`LỖI  ${moTa}: zoom tự giảm ${zoom0.toFixed(2)} → ${zoom.toFixed(2)}`);
      }
      if (!bi.length) {
        dem.dat++;
        return console.log(`ĐẠT  ${moTa} (${Object.keys(kq).join(', ')})`);
      }
      const chuoi = bi.map(([t, c]) => `${t}: ${[...new Set(c)].join('/')}`).join('; ');
      // GIỚI HẠN CHỖ (GM duyệt vòng 1): bộ điều phối tự báo không vừa (null, mức > 0 hoặc chỉ giữ một công cụ) VÀ ít nhất một công cụ
      // được giữ TRỌN – la bàn: tâm + tay nắm; mặt cắt: A, B và con trỏ (nếu có) – không bị che, trong màn. Còn lại là LỖI.
      const khongVua = !vt || vt.muc > 0 || vt.rieng;
      const tron = (ds) => ds.every((t) => t in kq) && ds.every((t) => !kq[t].length);
      const laBanTron = tron(['tâm la bàn', 'tay nắm']);
      const matCatTron = 'A' in kq && tron(['A', ...('B' in kq ? ['B'] : []), ...('con trỏ' in kq ? ['con trỏ'] : [])]);
      if (khongVua && (laBanTron || matCatTron)) {
        dem.gioiHan++;
        return console.log(`GIỚI HẠN  ${moTa}: bị che ${chuoi} · trọn: ${laBanTron ? 'la bàn' : 'mặt cắt'} · bộ điều phối ${vt ? `mức ${vt.muc}, cỡ ×${vt.heSo}${vt.rieng ? ', chỉ giữ một công cụ' : ''}` : 'không vừa'}`);
      }
      dem.loi++;
      dongLoi.push(`${moTa}: ${chuoi}`);
      console.log(`LỖI  ${moTa}: bị che ${chuoi} · bộ điều phối ${JSON.stringify(vt)}`);
      if (go) console.log(JSON.stringify(go));
      if (process.env.GO_LOI) console.log('THĂM', JSON.stringify(await p.evaluate(() => {
        const m = window.__tianliyan.map, t = window.__tianliyan.laBan.layLaBan().tam;
        m.jumpTo({ center: [t.lng, t.lat] });
        const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left | 0, b.top | 0, b.right | 0, b.bottom | 0]; };
        return { tam: r('.lb-tam'), tay: r('.lb-tay-nam-hinh'), vong: r('.lb-khung-ngoai'), khu: [...document.querySelectorAll('#khu-tren > *')].filter((e) => e.offsetParent).map((e) => [e.id, ...(() => { const b = e.getBoundingClientRect(); return [b.top | 0, b.bottom | 0]; })()]), bearing: m.getBearing() | 0, pitch: m.getPitch() | 0, thuNho: getComputedStyle(document.querySelector('.lb-dau')).getPropertyValue('--la-ban-thu-nho') };
      })));
    };

    /** Điểm trống trên bản đồ để chạm (không trúng thẻ/nút, không sát la bàn). */
    const diemTrong = (tranh) => p.evaluate((tranh) => {
      const k = document.getElementById('ban-do').getBoundingClientRect();
      const ds = [];
      for (let y = 0.35; y <= 0.85; y += 0.05)
        for (let x = 0.15; x <= 0.85; x += 0.05) {
          const px = k.left + k.width * x, py = k.top + k.height * y;
          const e = document.elementFromPoint(px, py);
          if (!e?.classList.contains('maplibregl-canvas')) continue;
          if (tranh.some(([tx, ty]) => Math.hypot(px - tx, py - ty) < 90)) continue;
          ds.push([px, py]);
        }
      return ds[Math.floor(ds.length / 2)] ?? null;
    }, tranh);
    const moCongCu = async () => {
      const g = p.locator('[data-id="cong-cu"]');
      if ((await g.isVisible()) && (await g.getAttribute('aria-expanded')) !== 'true') await g.click();
    };

    // 1. Đặt la bàn
    await p.click('[data-id=la-ban]');
    await kiem('đặt la bàn');
    // 2. Chọn A, B
    await moCongCu();
    await p.click('[data-id=mat-cat]');
    await choYen(p);
    const tam = await p.evaluate(() => { const r = document.querySelector('.lb-tam').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const diemA = await diemTrong([tam]);
    if (!diemA) { console.log(`BỎ   ${ten}: không còn chỗ trống để chạm A`); await ctx.close(); continue; }
    await p.mouse.click(...diemA);
    await kiem('chọn A');
    const tamSau = await p.evaluate(() => { const r = document.querySelector('.lb-tam').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const aSau = await p.evaluate(() => { const r = document.querySelector('.mc-dau-diem').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const diemB = await diemTrong([tamSau, aSau]);
    if (!diemB) { console.log(`BỎ   ${ten}: không còn chỗ trống để chạm B`); await ctx.close(); continue; }
    await p.mouse.click(...diemB);
    await p.waitForFunction(() => !document.querySelector('.mc-nut-gon').hidden, null, { timeout: 60000 });
    await kiem('chọn B (có kết quả)');
    // 3. Rê con trỏ trên biểu đồ (bảng tự thu gọn thì bấm "Mở" như người dùng)
    if (await p.evaluate(() => document.querySelector('.mc-chi-tiet').hidden)) await p.click('.mc-nut-gon');
    const svg = p.locator('.mc-svg');
    await svg.scrollIntoViewIfNeeded();
    const hb = await svg.boundingBox();
    if (hb) await p.mouse.click(hb.x + hb.width * 0.3, hb.y + hb.height / 2);
    await kiem('rê con trỏ');
    // 4. Thu gọn / mở thẻ
    await p.click('.mc-nut-gon');
    await kiem('thu gọn bảng mặt cắt');
    // Ảnh 375: lúc bảng mặt cắt thu gọn (la bàn, A, B cùng lộ); bảng mở thì đoạn A–B dài hơn chỗ trống (xem GIỚI HẠN CHỖ).
    if (w === 375 && h === 812 && cheDo === '2d') await p.screenshot({ path: 'docs/anh/tich-hop-375.png' });
    await p.click('.mc-nut-gon');
    await kiem('mở lại bảng mặt cắt');
    await p.click('[data-id=la-ban-chi-tiet]');
    await kiem('đổi chi tiết thẻ la bàn');
    // 5. Bật độ dốc (chú giải hiện)
    await p.evaluate(() => window.__tianliyan.datTrangThai({ diaThe: 'do-doc' }));
    await kiem('bật độ dốc');
    // 6. Xoay tức thì và có hoạt ảnh
    await p.evaluate(() => window.__tianliyan.map.jumpTo({ bearing: 75 }));
    await kiem('xoay tức thì 75°');
    await p.evaluate(() => window.__tianliyan.map.rotateTo(-40, { duration: 500 }));
    await kiem('xoay hoạt ảnh −40°');
    await p.evaluate(() => window.__tianliyan.map.rotateTo(-100, { duration: 600 }));
    await kiem('xoay hoạt ảnh −100°');
    // 7. Nghiêng (3D)
    if (cheDo === '3d') {
      await p.evaluate(() => window.__tianliyan.map.easeTo({ pitch: 40, duration: 400 }));
      await kiem('nghiêng 40° (hoạt ảnh)');
      await p.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 60 }));
      await kiem('nghiêng 60° (tức thì)');
    }
    // 8. Đổi cỡ màn (xoay máy) rồi trả lại
    await p.setViewportSize({ width: h, height: w });
    await kiem(`xoay máy → ${h}×${w}`);
    await p.setViewportSize({ width: w, height: h });
    await kiem(`trả về ${w}×${h}`);
    if (w === 812 && cheDo === '2d') await p.screenshot({ path: 'docs/anh/tich-hop-812-ngang.png' });
    if (w === 1280 && cheDo === '3d') await p.screenshot({ path: 'docs/anh/tich-hop-1280-nghieng.png' });
    if (w === 800 && cheDo === '2d') await p.screenshot({ path: 'docs/anh/tich-hop-800x1280.png' });
    await ctx.close();
  }

await b.close();
tat();
console.log(`\nĐẠT ${dem.dat} · GIỚI HẠN CHỖ ${dem.gioiHan} · LỖI ${dem.loi} · (3D: zoom lệch nhỏ do địa hình ${dem.zoomDiaHinh ?? 0} lần)`);
for (const d of dongLoi) console.log(`- ${d}`);
process.exit(dem.loi ? 1 : 0);
