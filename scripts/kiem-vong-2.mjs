// Kiểm vòng sửa lỗi 2 của P4 (chứng minh từng mục GM nêu). Chạy: npm run build && node scripts/kiem-vong-2.mjs
// Mục 1 vòng sai số lớn · 3,4 chạm trời/chân trời/viền núi · 5 không có định vị · 6 Esc + kết quả về muộn (trễ giả)
// · 7 bấm "Vị trí của tôi" khi danh sách mở · 8 định dạng. (Mục 2, 9: test đơn vị toa-do.test.ts.)
import { chromium } from 'playwright';
import { GOC, batMayChu, choBanDoXong } from './chung.mjs';

const FANSIPAN = { latitude: 22.30306, longitude: 103.77528 };
const tat = await batMayChu();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let loi = 0;
const kiem = (ten, dat, ct = '') => {
  if (!dat) loi++;
  console.log(dat ? 'ĐẠT' : 'LỖI', ten, ct);
};
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const DA_LAT = { lat: '11.9402416', lon: '108.4375758', type: 'city', display_name: 'Đà Lạt, Lâm Đồng, Việt Nam', boundingbox: ['11.78', '12.10', '108.27', '108.59'] };

async function mo({ hash = '#8/16/106/0/0', ctx = {}, khoiTao, vw = { width: 1280, height: 800 }, nominatim = 'mot', tre = 0, treDem = 0 } = {}) {
  const c = await b.newContext({ viewport: vw, hasTouch: false, ...ctx });
  const p = await c.newPage();
  if (khoiTao) await p.addInitScript(khoiTao);
  const tt = { che: nominatim };
  await p.route('https://nominatim.openstreetmap.org/**', async (rt) => {
    if (tt.che === 'cham') await ngu(2500);
    const kq = tt.che === 'hai' ? [DA_LAT, { ...DA_LAT, lat: '11.9', display_name: 'Thành phố Đà Lạt' }] : [DA_LAT];
    rt.fulfill({ contentType: 'application/json', body: JSON.stringify(kq) });
  });
  const do_ = { ms: treDem };
  await p.route('https://tiles.mapterhorn.com/**', async (rt) => {
    if (do_.ms) await ngu(do_.ms);
    rt.continue().catch(() => {});
  });
  void tre;
  await p.goto(GOC + hash);
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 90_000 });
  return { c, p, tt, do_ };
}
const the = (p) => p.locator('.tk-cao-do');
const chu = async (p) => (await the(p).innerText()).replace(/\s+/g, ' ');
const coSo = (p) => p.evaluate(() => !!document.querySelector('.tk-cao-do')?.dataset.lng);

// ───── 1. Vòng sai số lớn không nuốt cú chạm ─────
{
  const { c, p } = await mo({ hash: '#13/22.3031/103.7753/0/0', ctx: { geolocation: { ...FANSIPAN, accuracy: 6000 }, permissions: ['geolocation'] } });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 60_000 });
  await p.waitForFunction(() => !window.__tianliyan.map.isMoving(), null, { timeout: 20_000 });
  const dot = await p.locator('.maplibregl-user-location-dot').boundingBox();
  const circ = await p.locator('.maplibregl-user-location-accuracy-circle').boundingBox();
  kiem('vòng sai số 6 km phủ cả màn hình', circ.width > 1280 || circ.height > 800, JSON.stringify([circ.width, circ.height]));
  const x = dot.x + dot.width / 2 + 250, y = dot.y + dot.height / 2 + 120;
  await p.mouse.click(x, y);
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 60_000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const lat = Number(await the(p).getAttribute('data-lat')), lng = Number(await the(p).getAttribute('data-lng'));
  const dLech = Math.hypot((lng - FANSIPAN.longitude) * 102.5, (lat - FANSIPAN.latitude) * 111);
  kiem('chạm xa chấm vị trí → đo điểm KHÁC (nhãn điểm đã chọn, cách vị trí > 0,5 km)', dLech > 0.5 && /điểm đã chọn/.test(await p.locator('.tk-nhan').innerText()), `${dLech.toFixed(2)} km`);
  await p.locator('.maplibregl-user-location-dot').click({ force: true });
  await p.waitForTimeout(1200);
  const lat2 = Number(await the(p).getAttribute('data-lat'));
  kiem('chạm đúng chấm → đo vị trí của tôi', Math.abs(lat2 - FANSIPAN.latitude) < 1e-6 && /vị trí của tôi/.test(await p.locator('.tk-nhan').innerText()));
  await c.close();
}

// ───── 3 + 4. Bầu trời, chân trời, đường viền núi (3D) ─────
{
  const { c, p } = await mo({ hash: '#10/10.0/105.5/0/60' });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 1.5 }));
  await p.waitForTimeout(2000);
  const pt = [];
  for (const pitch of [80, 85]) {
    await p.evaluate((pitch) => window.__tianliyan.map.jumpTo({ zoom: 10, center: [105.5, 10.0], bearing: 0, pitch }), pitch);
    await choBanDoXong(p);
    await p.waitForTimeout(1500);
    const kq = { troi: 0, xien: 0, chinhXac: 0, sai: [] };
    for (const y of [10, 60, 120, 180, 230, 280, 330, 380, 450, 550, 650]) {
      await p.evaluate(() => { const o = document.querySelector('.tk-cao-do'); if (o) { delete o.dataset.lng; } });
      await p.mouse.click(640, y);
      await p.waitForFunction(() => { const o = document.querySelector('.tk-cao-do'); return o && !o.hidden && !/Đang đọc/.test(o.innerText); }, null, { timeout: 30_000 }).catch(() => {});
      await p.waitForTimeout(300);
      const r = await p.evaluate(async ([x, y]) => {
        const o = document.querySelector('.tk-cao-do');
        const m = window.__tianliyan.map;
        const t = o?.innerText.replace(/\s+/g, ' ') ?? '';
        const out = { t, lng: o?.dataset.lng ? Number(o.dataset.lng) : null, lat: o?.dataset.lat ? Number(o.dataset.lat) : null };
        if (out.lng !== null) { const q = m.project([out.lng, out.lat]); out.rep = Math.hypot(q.x - x, q.y - y); }
        return out;
      }, [640, y]);
      if (/Chạm vào mặt đất để đo/.test(r.t)) { kq.troi++; if (r.lng !== null || (await p.locator('.tk-dau').count())) kq.sai.push(`trời y=${y} vẫn có số/dấu`); }
      else if (/quá xa để đo chính xác/.test(r.t)) { kq.xien++; if (r.lng !== null || (await p.locator('.tk-dau').count())) kq.sai.push(`quá xa y=${y} vẫn có số/dấu`); }
      else if (r.lng !== null && r.rep <= 25) kq.chinhXac++;
      else kq.sai.push(`y=${y}: ${JSON.stringify({ rep: r.rep, t: r.t.slice(0, 90) })}`);
    }
    kiem(`nghiêng ${pitch}°: mỗi cú chạm hoặc báo trời, hoặc báo "quá xa để đo chính xác" (không số/dấu), hoặc đọc đúng chỗ chạm`, kq.sai.length === 0 && kq.troi > 0, JSON.stringify(kq));
    pt.push(kq);
  }
  await c.close();
}
{
  // Đỉnh Fansipan ở 3D ×3 nghiêng 60°: ra đúng số + dòng nhắc 2D, không còn cảnh báo "viền núi"
  const { c, p } = await mo({ hash: '#13/22.3031/103.7753/0/60' });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 3 }));
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.__tianliyan.map.jumpTo({ zoom: 13, center: [103.7753, 22.3031], bearing: 0, pitch: 60 }));
  await choBanDoXong(p);
  await p.waitForTimeout(1500);
  const pr = await p.evaluate(() => window.__tianliyan.map.project([103.77528, 22.30306]));
  await p.mouse.click(pr.x, pr.y);
  await p.waitForFunction(() => { const o = document.querySelector('.tk-cao-do'); return o && !o.hidden && !/Đang đọc/.test(o.innerText); }, null, { timeout: 30_000 });
  const t0 = await chu(p);
  kiem('chạm đỉnh 3D ×3: ≈ 3 107 m + dòng nhắc "Đo chính xác nhất ở chế độ 2D", không cảnh báo viền núi', /3\s10\d m/.test(t0) && /Đo chính xác nhất ở chế độ 2D/.test(t0) && !/viền núi|chân núi|Nghiêng quá nhiều/.test(t0), t0);
  // Dòng nhắc cập nhật NGAY khi đổi phóng đại / chế độ (không chờ lần đọc sau)
  await p.evaluate(() => window.__tianliyan.datTrangThai({ phongDai: 1 }));
  await p.evaluate(() => window.__tianliyan.map.setPitch(30));
  await p.waitForTimeout(600);
  kiem('hạ nghiêng 30° + phóng đại 1 → dòng nhắc 2D tự biến mất', !/Đo chính xác nhất ở chế độ 2D/.test(await chu(p)), await chu(p));
  await p.evaluate(() => window.__tianliyan.datTrangThai({ phongDai: 3 }));
  await p.waitForTimeout(600);
  kiem('phóng đại ×3 → dòng nhắc 2D tự hiện lại', /Đo chính xác nhất ở chế độ 2D/.test(await chu(p)), await chu(p));
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  await p.waitForTimeout(600);
  kiem('đổi sang 2D → dòng nhắc 2D tự biến mất', !/Đo chính xác nhất ở chế độ 2D/.test(await chu(p)), await chu(p));
  await p.waitForTimeout(900);
  await p.mouse.click(640, 400);
  await p.waitForFunction(() => { const o = document.querySelector('.tk-cao-do'); return o && !o.hidden && !/Đang đọc/.test(o.innerText); }, null, { timeout: 30_000 });
  kiem('chạm ở 2D: không có dòng nhắc', !/Đo chính xác nhất ở chế độ 2D/.test(await chu(p)), await chu(p));
  await c.close();
}

// ───── 5. Trình duyệt không có định vị ─────
{
  const { c, p } = await mo({ khoiTao: `Object.defineProperty(Navigator.prototype, 'geolocation', { get() { return undefined; }, configurable: true });` });
  const nut = p.locator('.maplibregl-ctrl-geolocate');
  await nut.click({ timeout: 10_000 });
  await p.waitForSelector('.tk-cao-do .chu-loi', { timeout: 10_000 });
  const t = await chu(p);
  kiem('không có navigator.geolocation: bấm nút → báo "không hỗ trợ định vị"', /không hỗ trợ định vị/.test(t), t);
  await c.close();
}

// ───── 6. Esc không cần focus + kết quả về muộn (trễ giả) ─────
{
  const { c, p, tt, do_ } = await mo({ hash: '#9/16/106/0/0', nominatim: 'cham' });
  const o = p.locator('.tk-o');
  const lat0 = await p.evaluate(() => window.__tianliyan.map.getCenter().lat);
  await o.fill('da lat'); await o.press('Enter');
  await p.waitForSelector('.tk-tin');
  await o.evaluate((e) => e.blur()); // ô nhập mất focus
  kiem('ô nhập không còn focus', await p.evaluate(() => document.activeElement?.tagName !== 'INPUT'));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(4500);
  const lat1 = await p.evaluate(() => window.__tianliyan.map.getCenter().lat);
  kiem('Esc (không focus) huỷ yêu cầu đang chạy: bản đồ không bị kéo, không bật lại thông báo', Math.abs(lat1 - lat0) < 0.01 && !(await p.locator('.tk-tin').isVisible()), `${lat0}→${lat1}`);
  tt.che = 'hai';
  await o.fill('da lat'); await o.press('Enter');
  await p.waitForSelector('.tk-muc');
  await o.evaluate((e) => e.blur());
  await p.keyboard.press('Escape');
  kiem('Esc (không focus) đóng danh sách kết quả và dòng nguồn', !(await p.locator('.tk-muc').count()) && !(await p.locator('.tk-nguon').isVisible()));

  // Kết quả đọc cao độ về muộn không ghi đè: nhảy tới vùng chưa tải rồi trễ ô DEM 3 giây
  do_.ms = 3000;
  const vung = (k) => ({ lng: 106.2 + k * 0.4, lat: 12.3 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  await p.evaluate(([v]) => window.__tianliyan.map.jumpTo({ center: [v.lng, v.lat], zoom: 12 }), [vung(0)]);
  await p.waitForTimeout(500);
  // (a) chọn điểm rồi bấm ✕ trước khi số về → sau khi số về, ô vẫn đóng
  await p.mouse.click(500, 400);
  await p.waitForSelector('.tk-cao-do:not([hidden])', { timeout: 5000 });
  await p.locator('.tk-dong').click();
  await p.waitForTimeout(5000);
  kiem('(a) đóng ô khi số chưa về → số về muộn KHÔNG mở lại ô', !(await the(p).isVisible()));
  // (b) chọn P1 rồi chọn P2 trước khi P1 về → ô cuối cùng là P2
  await p.evaluate(([v]) => window.__tianliyan.map.jumpTo({ center: [v.lng, v.lat], zoom: 12 }), [vung(1)]);
  await p.waitForTimeout(500);
  await p.mouse.click(400, 300);
  const p1 = await p.evaluate(() => window.__tianliyan.map.unproject([400, 300]).lng);
  await p.waitForTimeout(300);
  await p.mouse.click(800, 500);
  const p2 = await p.evaluate(() => window.__tianliyan.map.unproject([800, 500]).lng);
  await p.waitForTimeout(6000);
  const got = Number(await the(p).getAttribute('data-lng'));
  kiem('(b) chọn P1 rồi P2 khi P1 chưa về → ô cuối cùng là P2, không bị P1 ghi đè', Math.abs(got - p2) < 1e-4 && Math.abs(got - p1) > 1e-3, `${got} (P1 ${p1}, P2 ${p2})`);
  // (c) tìm tọa độ mới (xoá ô) khi P2... rồi chọn điểm khác: số cũ không hiện
  await p.evaluate(([v]) => window.__tianliyan.map.jumpTo({ center: [v.lng, v.lat], zoom: 12 }), [vung(2)]);
  await p.waitForTimeout(500);
  await p.mouse.click(500, 400);
  await p.waitForTimeout(300);
  await o.fill('21.0285, 105.8542'); await o.press('Enter'); // xoá ô rồi chọn điểm mới (Hà Nội)
  await p.waitForTimeout(8000);
  const lngHN = Number(await the(p).getAttribute('data-lng'));
  kiem('(c) tìm tọa độ khi số của điểm chạm chưa về → chỉ hiện số của điểm mới (Hà Nội)', Math.abs(lngHN - 105.8542) < 1e-4, `${lngHN}`);
  // (d) thông báo lỗi định vị không bị rê chuột ghi đè
  do_.ms = 0;
  await p.evaluate(() => { navigator.geolocation.getCurrentPosition = (ok, err) => setTimeout(() => err({ code: 2, message: 'x' }), 50); });
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForSelector('.tk-cao-do .chu-loi', { timeout: 10_000 });
  await p.mouse.move(300, 300); await p.mouse.move(320, 330); await p.mouse.move(340, 360);
  await p.waitForTimeout(2500);
  kiem('(d) thông báo lỗi định vị KHÔNG bị rê chuột ghi đè', /Không xác định được vị trí/.test(await chu(p)), (await chu(p)).slice(0, 100));
  await c.close();
}

// ───── 7. Bấm "Vị trí của tôi" khi danh sách đang mở; "Đang định vị…"; lỗi xoá dấu ─────
{
  const { c, p, tt } = await mo({
    hash: '#9/16/106/0/0', nominatim: 'hai', ctx: { geolocation: FANSIPAN, permissions: ['geolocation'] },
    khoiTao: `(() => { const g = navigator.geolocation; const goc = g.getCurrentPosition.bind(g); window.__loiDV = 0; g.getCurrentPosition = (ok, err, opt) => { if (window.__loiDV) setTimeout(() => err({ code: 2, message: 'x' }), 1500); else setTimeout(() => goc(ok, err, opt), 1500); }; })()`,
  });
  const o = p.locator('.tk-o');
  await o.fill('da lat'); await o.press('Enter');
  await p.waitForSelector('.tk-muc');
  kiem('danh sách kết quả đang mở + ghi nguồn hiện', (await p.locator('.tk-nguon').isVisible()) && (await p.locator('.tk-muc').count()) === 2);
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForTimeout(300);
  kiem('bấm "Vị trí của tôi": danh sách và dòng nguồn đóng ngay', !(await p.locator('.tk-muc').count()) && !(await p.locator('.tk-nguon').isVisible()));
  kiem('trong lúc chờ hiện "Đang định vị…"', /Đang định vị/.test(await chu(p)), await chu(p));
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 60_000 });
  kiem('định vị xong: hiện cao độ + sai số', /m · 22\.3031°N 103\.7753°E/.test(await chu(p)) && /Sai số/.test(await chu(p)), await chu(p));
  // lỗi định vị xoá dấu điểm tìm trước
  await o.fill('21.0285, 105.8542'); await o.press('Enter');
  await p.waitForSelector('.tk-dau');
  await p.evaluate(() => (window.__loiDV = 1));
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForSelector('.tk-cao-do .chu-loi', { timeout: 15_000 });
  kiem('định vị lỗi: dấu điểm tìm trước bị xoá', (await p.locator('.tk-dau').count()) === 0);
  void tt;
  await c.close();
}

// ───── 7b. Vòng 4: định vị về muộn, chạm chấm vị trí, ô tìm ─────
{
  const { c, p } = await mo({
    hash: '#11/16/106/0/0', ctx: { geolocation: { ...FANSIPAN, accuracy: 20 }, permissions: ['geolocation'] },
    khoiTao: `(() => { const g = navigator.geolocation; const goc = g.getCurrentPosition.bind(g); g.getCurrentPosition = (ok, err, opt) => setTimeout(() => goc(ok, err, opt), 2000); })()`,
  });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  const nut = p.locator('.maplibregl-ctrl-geolocate');
  const o = p.locator('.tk-o');
  // (a) chọn điểm khác trong lúc chờ định vị → kết quả định vị về muộn không ghi đè
  await nut.click();
  await p.waitForTimeout(300);
  await p.mouse.click(300, 250);
  const lngDiem = await p.evaluate(() => window.__tianliyan.map.unproject([300, 250]).lng);
  await p.waitForTimeout(5000);
  const got = Number(await the(p).getAttribute('data-lng'));
  const tamA = await p.evaluate(() => window.__tianliyan.map.getCenter());
  kiem('(a) định vị về muộn: bản đồ KHÔNG bay tới vị trí GPS và KHÔNG hiện chấm/vòng sai số muộn', Math.abs(tamA.lat - 16) < 0.5 && (await p.locator('.maplibregl-user-location-dot').count()) === 0, JSON.stringify(tamA));
  kiem('(a) định vị về muộn KHÔNG ghi đè điểm đã chọn sau khi bấm nút', Math.abs(got - lngDiem) < 1e-4 && !/vị trí của tôi/i.test(await p.locator('.tk-nhan').innerText()), `${got} vs ${lngDiem}`);
  // (b) đóng ô trong lúc chờ → định vị về muộn không mở lại
  await nut.click();
  await p.waitForTimeout(300);
  await p.locator('.tk-dong').click();
  await p.waitForTimeout(5000);
  kiem('(b) đóng ô khi đang chờ định vị → định vị về muộn KHÔNG mở lại ô, không bay, không chấm', !(await the(p).isVisible()) && (await p.locator('.maplibregl-user-location-dot').count()) === 0 && Math.abs((await p.evaluate(() => window.__tianliyan.map.getCenter().lat)) - 16) < 0.6);
  // (c) ô tìm giữ chữ cũ sau khi định vị → phải được xoá; đo điểm khác rồi chạm chấm vị trí → xoá dấu điểm cũ
  await o.fill('22.3, 103.7');
  await p.evaluate(() => { const c = document.querySelector('.tk-cao-do'); delete c.dataset.lng; });
  await nut.click();
  await p.waitForFunction(() => Math.abs(Number(document.querySelector('.tk-cao-do')?.dataset.lat) - 22.30306) < 1e-5, null, { timeout: 30_000 });
  kiem('(c) định vị xong: ô tìm được xoá chữ cũ', (await o.inputValue()) === '');
  await p.waitForFunction(() => !window.__tianliyan.map.isMoving(), null, { timeout: 30_000 }); // chờ bản đồ bay tới vị trí xong
  await p.mouse.click(300, 250);
  await p.waitForFunction(() => /điểm đã chọn/.test(document.querySelector('.tk-nhan')?.textContent ?? '') && document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 30_000 });
  kiem('đã có dấu điểm đo khác', (await p.locator('.tk-dau').count()) === 1);
  await p.locator('.maplibregl-user-location-dot').click({ force: true });
  await p.waitForTimeout(1500);
  kiem('chạm chấm vị trí sau khi đo điểm khác → dấu điểm cũ bị xoá', (await p.locator('.tk-dau').count()) === 0 && /vị trí của tôi/i.test(await p.locator('.tk-nhan').innerText()));
  await c.close();
}

// ───── 8. Định dạng ─────
{
  const { c, p } = await mo({ hash: '#13/22.3031/103.7753/0/0' });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  await p.locator('.tk-o').fill('22.30306, 103.77528');
  await p.locator('.tk-o').press('Enter');
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 60_000 });
  const t = await chu(p);
  kiem('định dạng: "3 107 m · 22.3031°N 103.7753°E" (mét nguyên, khoảng trắng hẹp, tọa độ 4 số thập phân)', /3\s10\d m · 22\.3031°N 103\.7753°E/.test(t) && (await the(p).textContent()).includes('3\u202f10'), JSON.stringify(t));
  await p.locator('.tk-o').fill('86.5, 100'); await p.locator('.tk-o').press('Enter');
  const e1 = await p.locator('.tk-tin').innerText();
  kiem('lỗi tọa độ: số dùng dấu chấm thập phân', /86\.5°/.test(e1) && /85\.05°/.test(e1) && !/\d,\d/.test(e1), e1);
  await p.locator('.tk-o').fill('22.3031-103.7753'); await p.locator('.tk-o').press('Enter');
  const e2 = await p.locator('.tk-tin').innerText();
  kiem('"22.3031-103.7753" báo lỗi, không bay tới Tây bán cầu', /Dấu "-"/.test(e2) && (await p.evaluate(() => window.__tianliyan.map.getCenter().lng)) > 0, e2.slice(0, 80));
  await c.close();
}
await b.close();
console.log('TONG LOI', loi);
tat();
process.exit(loi ? 1 : 0);
