// Kiểm LÔ ĐẤT (GOAL C7) trên app thật: 1280 và 375 × 2D/3D. Vẽ lô chữ L bằng chạm (6 góc), xoá góc vừa đặt, chạm giữ vẫn
// là la bàn (không thêm góc), cao độ/mặt cắt không nhận chạm, "Xong", kéo chỉnh góc, tâm lô = trọng tâm diện tích (so với
// hinh-lo.ts), "Đặt la bàn vào tâm lô" (sai < 0,5 m), lớp nền + ranh có vẽ, vùng chạm góc ≥ 44 px, tâm không bị che, nhớ sau
// tải lại, "Xoá lô" có hỏi lại. Chụp docs/anh/lo-dat-*.png. Chạy: `node scripts/kiem-lo-dat.mjs`.
import { batMayChu, moTrinhDuyet, GOC, choBanDoXong } from './chung.mjs';
import { khoangCachM, tamLo } from '../src/lo-dat/hinh-lo.ts';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (dk, ten) => { if (!dk) loi++; console.log(`${dk ? 'ĐẠT' : 'LỖI'}  ${ten}`); };

/** Lô chữ L (mét, trục x đông, y bắc) quanh tâm khung nhìn: 60×20 + 20×40. */
const L_MET = [[0, 0], [60, 0], [60, 20], [20, 20], [20, 60], [0, 60]];

for (const [w, h] of [[1280, 800], [800, 1280], [375, 812]])
  for (const cheDo of ['2d', '3d']) {
    const ten = `${w}×${h} ${cheDo.toUpperCase()}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => kiem(false, `${ten}: lỗi trang ${e.message}`));
    await p.addInitScript(() => { if (!sessionStorage.getItem('da-xoa')) { localStorage.clear(); sessionStorage.setItem('da-xoa', '1'); } });
    await p.goto(GOC + '#17/22.3025/103.7765/0/0');
    await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
    await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true }));
    if (cheDo === '3d') {
      await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
      await p.waitForTimeout(900);
      await p.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 50 }));
    }
    await choBanDoXong(p).catch(() => {});
    const g = p.locator('[data-id="cong-cu"]');
    if ((await g.isVisible()) && (await g.getAttribute('aria-expanded')) !== 'true') await g.click();
    await p.click('[data-id=lo-dat]');
    await p.waitForTimeout(300);
    kiem(await p.isVisible('.lo-the'), `${ten}: bật công cụ → thẻ lô đất hiện`);

    // Toạ độ màn hình của 6 góc chữ L, đặt ở nửa dưới vùng bản đồ (khu trên ở phía trên).
    const diemL = await p.evaluate((L) => {
      const m = window.__tianliyan.map, k = m.getContainer().getBoundingClientRect();
      const tam = m.unproject([k.width * 0.55, k.height * (m.getPitch() > 1 ? (k.height > k.width ? 0.64 : 0.5) : 0.62)]);
      const mLat = 111195.08, mLng = mLat * Math.cos((tam.lat * Math.PI) / 180);
      // Một đơn vị của chữ L = bao nhiêu mét để chữ L chiếm min(40 % bề ngang, 35 % chiều cao) – nằm trọn trong vùng trống.
      const mpp = (78271.517 * Math.cos((tam.lat * Math.PI) / 180)) / 2 ** m.getZoom();
      // 3D: phối cảnh kéo dài phần gần (mép dưới) – chữ L nhỏ hơn để không rơi vào hộp ghi nguồn.
      const tile = ((Math.min(k.width * 0.4, k.height * 0.35) * (m.getPitch() > 1 ? 0.6 : 1)) / 60) * mpp;
      return L.map(([x, y]) => [tam.lng + ((x - 30) * tile) / mLng, tam.lat + ((y - 30) * tile) / mLat]);
    }, L_MET);
    /** Chạm vào một điểm địa lý (chiếu ra màn hình NGAY lúc chạm – bộ giữ vùng trống có thể đã dịch bản đồ). */
    const chamDiem = async (ll) => {
      const [x, y] = await p.evaluate((ll) => { const m = window.__tianliyan.map, k = m.getContainer().getBoundingClientRect(), q = m.project(ll); return [k.left + q.x, k.top + q.y]; }, ll);
      await p.mouse.click(x, y);
      await p.waitForTimeout(350);
      if (process.env.GO_LOI) console.log('  chạm', Math.round(x), Math.round(y), await p.evaluate(([x, y]) => [document.elementFromPoint(x, y)?.className?.toString().slice(0, 40), window.__tianliyan.layTrangThai().loDat?.goc.length, window.__tianliyan.map.getZoom().toFixed(2)], [x, y]));
    };

    for (const ll of diemL.slice(0, 5)) await chamDiem(ll);
    let lo = await p.evaluate(() => window.__tianliyan.layTrangThai().loDat);
    kiem(lo?.goc.length === 5 && !lo.dong, `${ten}: chạm 5 góc → lô 5 góc (${lo?.goc.length})`);
    // Xoá góc vừa đặt.
    await p.click('[data-id=lo-xoa-goc]');
    lo = await p.evaluate(() => window.__tianliyan.layTrangThai().loDat);
    kiem(lo?.goc.length === 4, `${ten}: "Xoá góc vừa đặt" → còn 4 góc`);
    for (const ll of diemL.slice(4)) await chamDiem(ll);
    lo = await p.evaluate(() => window.__tianliyan.layTrangThai().loDat);
    kiem(lo?.goc.length === 6, `${ten}: đủ 6 góc chữ L`);
    kiem(!(await p.evaluate(() => document.querySelector('#khe-cao-do')?.textContent ?? '')).includes('điểm đã chọn'), `${ten}: chạm vẽ lô không chọn điểm đo cao độ`);
    kiem(await p.evaluate(() => window.__tianliyan.layTrangThai().congCuCham === 'lo-dat' && !document.querySelector('.mc-bang:not([hidden])')), `${ten}: mặt cắt không nhận chạm lúc vẽ lô`);

    // Chạm giữ (chuột) vẫn đặt la bàn, không thêm góc.
    const k = await p.evaluate(() => { const r = document.getElementById('ban-do').getBoundingClientRect(); return [r.left + r.width * 0.85, r.top + r.height * 0.5]; });
    await p.mouse.move(k[0], k[1]);
    await p.mouse.down();
    await p.waitForTimeout(900);
    await p.mouse.up();
    await p.waitForTimeout(400);
    const sauGiu = await p.evaluate(() => ({ goc: window.__tianliyan.layTrangThai().loDat.goc.length, laBan: window.__tianliyan.laBan.layLaBan().bat }));
    kiem(sauGiu.goc === 6 && sauGiu.laBan, `${ten}: chạm giữ đặt la bàn, không thêm góc (${JSON.stringify(sauGiu)})`);

    // Xong.
    await p.click('[data-id=lo-xong]');
    lo = await p.evaluate(() => window.__tianliyan.layTrangThai().loDat);
    kiem(lo?.dong === true, `${ten}: "Xong" khép lô`);
    await chamDiem([diemL[0][0] - (diemL[1][0] - diemL[0][0]) * 0.3, diemL[0][1] - (diemL[5][1] - diemL[0][1]) * 0.3]);
    await p.waitForTimeout(250);
    kiem((await p.evaluate(() => window.__tianliyan.layTrangThai().loDat.goc.length)) === 6, `${ten}: lô đã xong thì chạm không thêm góc`);

    // Lớp có vẽ (nền + ranh) tại điểm trong lô; dấu góc; vùng chạm góc ≥ 44 px.
    await choBanDoXong(p).catch(() => {});
    const trongLo = await p.evaluate(() => {
      const m = window.__tianliyan.map, lo = window.__tianliyan.layTrangThai().loDat;
      const q = m.project([(lo.goc[0][0] * 3 + lo.goc[1][0]) / 4 + (lo.goc[5][0] - lo.goc[0][0]) * 0.1, (lo.goc[0][1] * 3 + lo.goc[1][1]) / 4 + (lo.goc[5][1] - lo.goc[0][1]) * 0.1]);
      return m.queryRenderedFeatures([q.x, q.y], { layers: ['lo-dat-nen'] }).length;
    });
    kiem(trongLo > 0, `${ten}: nền lô có vẽ tại điểm trong lô (lớp MapLibre, bám mặt đất)`);
    const ranh = await p.evaluate(() => window.__tianliyan.map.queryRenderedFeatures({ layers: ['lo-dat-vien'] }).length);
    kiem(ranh > 0, `${ten}: đường ranh lô có vẽ`);
    const gocDom = await p.evaluate(() => [...document.querySelectorAll('.lo-goc')].map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
    kiem(gocDom.length === 6, `${ten}: 6 dấu góc`);
    // Thử với góc nằm sâu nhất trong vùng bản đồ (góc sát mép có thể bị đẩy một phần ra ngoài khi bộ giữ vùng trống ưu tiên la bàn).
    const khungBd = await p.evaluate(() => { const r = document.getElementById('ban-do').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
    const sau = (q) => Math.min(q[0] - khungBd[0], khungBd[2] - q[0], q[1] - khungBd[1], khungBd[3] - q[1]);
    let iThu = gocDom.map((q, i) => [sau(q), i]).sort((a, b2) => b2[0] - a[0])[0][1];
    const cham44 = await p.evaluate(([x, y]) => [[20, 0], [0, 20], [-20, 0], [0, -20]].every(([dx, dy]) => document.elementFromPoint(x + dx, y + dy)?.closest('.lo-goc')), gocDom[iThu]);
    kiem(cham44, `${ten}: vùng chạm góc ≥ 44 px (chạm cách tâm 20 px vẫn trúng góc)`);
    if (process.env.GO_LOI) console.log('  44', await p.evaluate(([x, y]) => [[20, 0], [0, 20], [-20, 0], [0, -20], [0, 0]].map(([dx, dy]) => document.elementFromPoint(x + dx, y + dy)?.className?.toString().slice(0, 30)), gocDom[iThu]));

    // Chạm GIỮ bằng ngón tay thật (sự kiện cảm ứng) trên một góc lô > 600 ms: là cầm góc, KHÔNG được dời la bàn tới đó.
    const cdp = await ctx.newCDPSession(p);
    const tamLbTruoc = await p.evaluate(() => JSON.stringify(window.__tianliyan.laBan.layLaBan().tam));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: gocDom[iThu][0], y: gocDom[iThu][1] }] });
    await p.waitForTimeout(1000);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(500);
    const sauCham = await p.evaluate(() => ({ tam: JSON.stringify(window.__tianliyan.laBan.layLaBan().tam), goc: window.__tianliyan.layTrangThai().loDat.goc.length }));
    kiem(sauCham.tam === tamLbTruoc && sauCham.goc === 6, `${ten}: chạm giữ ngón tay trên góc lô không dời la bàn, không thêm góc`);
    // Bản đồ có thể đã dịch (la bàn mới cần chỗ): đo lại và chọn lại góc sâu nhất trong màn.
    await p.waitForTimeout(800);
    gocDom.splice(0, gocDom.length, ...(await p.evaluate(() => [...document.querySelectorAll('.lo-goc')].map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }))));
    iThu = gocDom.map((q, i) => [sau(q), i]).sort((a, b2) => b2[0] - a[0])[0][1];

    // Kéo chỉnh góc 2 (chuột) 25 px.
    const truocKeo = lo.goc[iThu];
    const [gx, gy] = gocDom[iThu];
    const huong = gx > (khungBd[0] + khungBd[2]) / 2 ? -1 : 1; // kéo vào phía giữa màn
    if (process.env.GO_LOI) console.log('  kéo', ten, gx, gy, await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className?.toString().slice(0, 50), [gx, gy]));
    await p.mouse.move(gx, gy);
    await p.mouse.down();
    await p.mouse.move(gx + 12 * huong, gy - 12, { steps: 4 });
    await p.mouse.move(gx + 25 * huong, gy - 20, { steps: 4 });
    await p.mouse.up();
    await p.waitForTimeout(400);
    lo = await p.evaluate(() => window.__tianliyan.layTrangThai().loDat);
    kiem(khoangCachM(truocKeo, lo.goc[iThu]) > 1 && lo.goc.length === 6, `${ten}: kéo góc chỉnh được (dời ${khoangCachM(truocKeo, lo.goc[iThu]).toFixed(1)} m)`);

    // Đối chứng: chạm giữ ngón tay trên bản đồ trống vẫn đặt la bàn (cơ chế chung còn chạy).
    // Điểm thật sự trống: trúng canvas bản đồ (không trúng dấu, thẻ, nút), xa tâm la bàn và các góc lô.
    const trong = await p.evaluate(() => {
      const r = document.getElementById('ban-do').getBoundingClientRect();
      const dau = [...document.querySelectorAll('.lo-goc, .lb-tam')].map((e) => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
      for (let y = 0.2; y <= 0.8; y += 0.05)
        for (let x = 0.1; x <= 0.9; x += 0.05) {
          const px = r.left + r.width * x, py = r.top + r.height * y;
          if (!document.elementFromPoint(px, py)?.classList.contains('maplibregl-canvas')) continue;
          if (dau.some(([dx, dy]) => Math.hypot(px - dx, py - dy) < 120)) continue;
          return [px, py];
        }
      return null;
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: trong[0], y: trong[1] }] });
    await p.waitForTimeout(1000);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(500);
    kiem((await p.evaluate(() => JSON.stringify(window.__tianliyan.laBan.layLaBan().tam))) !== tamLbTruoc, `${ten}: chạm giữ ngón tay trên bản đồ trống vẫn dời la bàn`);
    // Tâm lô + đặt la bàn vào tâm.
    const tamDung = tamLo(lo.goc);
    const tamTb = [lo.goc.reduce((s, g) => s + g[0], 0) / 6, lo.goc.reduce((s, g) => s + g[1], 0) / 6];
    kiem(khoangCachM(tamDung, tamTb) > 1, `${ten}: tâm lô chữ L khác trung bình các góc (${khoangCachM(tamDung, tamTb).toFixed(1)} m) – đúng là trọng tâm diện tích`);
    await p.click('[data-id=lo-la-ban]');
    await p.waitForTimeout(500);
    const tamLaBan = await p.evaluate(() => window.__tianliyan.laBan.layLaBan().tam);
    const sai = khoangCachM(tamDung, [tamLaBan.lng, tamLaBan.lat]);
    kiem(sai < 0.5, `${ten}: "Đặt la bàn vào tâm lô" sai ${sai.toFixed(3)} m (< 0,5 m)`);
    // Dấu tâm hiện, không bị thẻ/nút che (bộ giữ vùng trống).
    await p.waitForTimeout(1200);
    const che = await p.evaluate(() => {
      const t = document.querySelector('.lo-tam')?.getBoundingClientRect();
      if (!t) return ['không có dấu tâm'];
      const k = document.getElementById('ban-do').getBoundingClientRect();
      if (t.left < k.left || t.right > k.right || t.top < k.top || t.bottom > k.bottom) return ['ngoài màn'];
      const ds = [...document.querySelectorAll('#khu-tren > * > *, .maplibregl-ctrl-top-right > *, .maplibregl-ctrl-bottom-right > *, .maplibregl-ctrl-bottom-left > *, #phien-ban')]
        .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      return ds.filter((e) => { const r = e.getBoundingClientRect(); return r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom; }).map((e) => e.id || e.className);
    });
    kiem(che.length === 0, `${ten}: dấu tâm lô hiện và không bị che (${che.join(', ')})`);

    // Hàng nút trong thẻ lô lộ trọn: trong khu trên, không nằm dưới dải mờ đáy (khi khu trên còn nội dung khuất bên dưới).
    const nutLo = await p.evaluate(() => {
      const khu = document.getElementById('khu-tren'), k = khu.getBoundingClientRect();
      const mo = khu.hasAttribute('data-con-duoi') ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cao-mo-cuon')) || 0 : 0;
      return [...document.querySelectorAll('.lo-the .lo-hang-nut:not([hidden]) .nut')].map((e) => { const r = e.getBoundingClientRect(); return { chu: e.textContent, tron: r.top >= k.top - 0.5 && r.bottom <= k.bottom - mo + 0.5 }; }).filter((x) => !x.tron).map((x) => x.chu);
    });
    kiem(nutLo.length === 0, `${ten}: nút trong thẻ lô lộ trọn, không dưới dải mờ (${nutLo.join(', ')})`);
    // Góc lô bị lớp phủ che: chỉ chấp nhận khi bộ giữ vùng trống tự báo không vừa (giữ tâm thay vì mọi góc).
    const gocChe = await p.evaluate(() => {
      const ds = [...document.querySelectorAll('#khu-tren > * > *, .maplibregl-ctrl-top-right > *, .maplibregl-ctrl-bottom-right > *, .maplibregl-ctrl-bottom-left > *')]
        .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect());
      return [...document.querySelectorAll('.lo-goc')].filter((g) => { const t = g.getBoundingClientRect(); return ds.some((r) => r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom); }).length;
    });
    const vt = await p.evaluate(() => window.__tianliyan.vungTrong());
    kiem(gocChe === 0 || (vt && (vt.muc > 0 || vt.rieng)), `${ten}: góc lô không bị che (${gocChe} góc bị che; bộ điều phối ${JSON.stringify(vt)})`);

    // Ảnh: mặt la bàn mờ 40 % để thấy lô chữ L bên dưới (tia, tâm la bàn vẫn rõ).
    await p.evaluate(() => window.__tianliyan.datTrangThai({ doMoLaBan: 40 }));
    await choBanDoXong(p).catch(() => {});
    await p.waitForTimeout(800);
    if (w === 1280) await p.screenshot({ path: `docs/anh/lo-dat-${cheDo}.png` });
    else if (cheDo === '2d') await p.screenshot({ path: 'docs/anh/lo-dat-375.png' });

    // Nhớ sau khi tải lại.
    const gocLuu = JSON.stringify(lo.goc);
    await p.waitForTimeout(600);
    await p.reload();
    await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
    await p.waitForTimeout(500);
    const sauTai = await p.evaluate(() => ({ lo: window.__tianliyan.layTrangThai().loDat, ve: window.__tianliyan.map.getSource('lo-dat') ? 1 : 0 }));
    kiem(JSON.stringify(sauTai.lo?.goc) === gocLuu && sauTai.lo?.dong === true && sauTai.ve, `${ten}: tải lại trang vẫn còn lô`);

    // Xoá lô có hỏi lại.
    if ((await g.isVisible()) && (await g.getAttribute('aria-expanded')) !== 'true') await g.click();
    await p.click('[data-id=lo-dat]');
    await p.click('[data-id=lo-xoa]');
    kiem(await p.isVisible('[data-id=lo-xoa-chac]'), `${ten}: "Xoá lô" hỏi lại trước khi xoá`);
    await p.click('[data-id=lo-xoa-khong]');
    kiem((await p.evaluate(() => window.__tianliyan.layTrangThai().loDat?.goc.length)) === 6, `${ten}: bấm "Không" → lô còn nguyên`);
    await p.click('[data-id=lo-xoa]');
    await p.click('[data-id=lo-xoa-chac]');
    kiem((await p.evaluate(() => window.__tianliyan.layTrangThai().loDat)) === null, `${ten}: xác nhận "Xoá" → lô bị xoá`);
    // Hình nơ (chạm góc sai thứ tự): không cho "Xong", không có tâm, báo "cắt chéo".
    const no = [diemL[0], [diemL[0][0] + (diemL[1][0] - diemL[0][0]) / 2, diemL[0][1] + (diemL[5][1] - diemL[0][1]) / 2], [diemL[0][0] + (diemL[1][0] - diemL[0][0]) / 2, diemL[0][1]], [diemL[0][0], diemL[0][1] + (diemL[5][1] - diemL[0][1]) / 2]];
    for (const ll of no) await chamDiem(ll);
    const noKq = await p.evaluate(() => ({
      goc: window.__tianliyan.layTrangThai().loDat?.goc.length, xong: document.querySelector('[data-id=lo-xong]').disabled,
      laBan: document.querySelector('[data-id=lo-la-ban]').disabled, tam: !!document.querySelector('.lo-tam'), tin: document.querySelector('.lo-tin').textContent,
    }));
    kiem(noKq.goc === 4 && noKq.xong && noKq.laBan && !noKq.tam && noKq.tin.includes('cắt chéo'), `${ten}: lô hình nơ – không Xong, không tâm, có báo (${JSON.stringify(noKq)})`);
    await p.click('[data-id=lo-xoa]');
    await p.click('[data-id=lo-xoa-chac]');
    // Mọi nút trong thẻ ≥ 44 px.
    const nho = await p.evaluate(() => [...document.querySelectorAll('.lo-the .nut')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44).length);
    kiem(nho === 0, `${ten}: nút trong thẻ lô ≥ 44 px`);
    await ctx.close();
  }

await b.close();
tat();
console.log(loi ? `${loi} LỖI` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
