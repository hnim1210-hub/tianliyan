// Kiểm nút "vị trí của tôi" bằng Playwright (giả lập geolocation). Chạy: npm run build && node scripts/kiem-dinh-vi.mjs
import { chromium } from 'playwright';
import { GOC, batMayChu } from './chung.mjs';

const FANSIPAN = { latitude: 22.30306, longitude: 103.77528 };
const tat = await batMayChu();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let loi = 0;
const kiem = (ten, dat, ct = '') => {
  if (!dat) loi++;
  console.log(dat ? 'ĐẠT' : 'LỖI', ten, ct);
};
async function mo(tuyChon, khoiTao, vw = { width: 1280, height: 800 }) {
  const c = await b.newContext({ viewport: vw, hasTouch: true, ...tuyChon });
  const p = await c.newPage();
  if (khoiTao) await p.addInitScript(khoiTao);
  await p.goto(GOC + '#8/16/106/0/0');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  return { c, p };
}
const the = (p) => p.locator('.tk-cao-do');

// 1. Có GPS tốt (sai số 30 m): bay tới, chấm + vòng sai số, ô cao độ có số + ±30 m
{
  const { c, p } = await mo({ geolocation: { ...FANSIPAN, accuracy: 30 }, permissions: ['geolocation'] });
  const nut = p.locator('.maplibregl-ctrl-geolocate');
  const hop = await nut.boundingBox();
  kiem('nút định vị ≥ 44 px và có nhãn tiếng Việt', hop.width >= 44 && hop.height >= 44 && (await nut.getAttribute('title')) === 'Vị trí của tôi', JSON.stringify(hop));
  await nut.click();
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 40_000 });
  const t = await the(p).innerText();
  kiem('GPS tốt: hiện cao độ + tọa độ + sai số ±30 m, không cảnh báo WiFi', /3\u202f10\d m · 22\.3031°N 103\.7753°E/.test(t) && /±30 m/.test(t) && !/WiFi/.test(t), t.replace(/\s+/g, ' '));
  kiem('có chấm vị trí và vòng sai số', (await p.locator('.maplibregl-user-location-dot').count()) === 1 && (await p.locator('.maplibregl-user-location-accuracy-circle').count()) === 1);
  await p.waitForFunction(() => !window.__tianliyan.map.isMoving(), null, { timeout: 15_000 });
  const tam = await p.evaluate(() => window.__tianliyan.map.getCenter());
  kiem('bản đồ bay về vị trí', Math.abs(tam.lat - FANSIPAN.latitude) < 0.01 && Math.abs(tam.lng - FANSIPAN.longitude) < 0.01, JSON.stringify(tam));
  // Chạm vào chấm: ô cao độ hiện đúng vị trí của tôi (không lệch theo điểm chạm), nhãn "vị trí của tôi"
  await the(p).locator('.tk-dong').click();
  await p.waitForTimeout(300);
  await p.locator('.maplibregl-user-location-dot').click({ force: true });
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 30_000 });
  const lat = Number(await the(p).getAttribute('data-lat'));
  const lng = Number(await the(p).getAttribute('data-lng'));
  kiem('chạm chấm vị trí: hiện cao độ đúng tọa độ vị trí, nhãn "vị trí của tôi"', Math.abs(lat - FANSIPAN.latitude) < 1e-6 && Math.abs(lng - FANSIPAN.longitude) < 1e-6 && /vị trí của tôi/.test(await p.locator('.tk-nhan').innerText()), `${lat},${lng}`);
  kiem('chạm chấm: không đặt dấu điểm thứ hai', (await p.locator('.tk-dau').count()) === 0);
  await c.close();
}

// 2. Sai số lớn (chỉ WiFi): hiện ±1.850 m + cảnh báo
{
  const { c, p } = await mo({ geolocation: { latitude: 21.0285, longitude: 105.8542, accuracy: 1850 }, permissions: ['geolocation'] });
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 40_000 });
  const t = await the(p).innerText();
  kiem('sai số lớn: hiện ±1 850 m và cảnh báo WiFi/tham khảo', /±1\u202f850 m/.test(t) && /WiFi/.test(t) && /tham khảo/.test(t), t.replace(/\s+/g, ' '));
  await c.close();
}

// 3. Từ chối quyền: (a) quyền đang bị chặn sẵn → nút vẫn bấm được và giải thích; (b) bấm "Chặn" ở hộp thoại (mã 1)
{
  const { c, p } = await mo({ geolocation: FANSIPAN, permissions: [] });
  const nut = p.locator('.maplibregl-ctrl-geolocate');
  await p.waitForFunction(() => document.querySelector('.maplibregl-ctrl-geolocate')?.title.includes('bị chặn'), null, { timeout: 10_000 });
  kiem('quyền bị chặn: nút không bị khoá và có nhãn giải thích', !(await nut.isDisabled()), await nut.getAttribute('title'));
  await nut.click();
  await p.waitForSelector('.tk-cao-do .chu-loi', { timeout: 15_000 });
  const t = await the(p).innerText();
  kiem('quyền bị chặn: bấm nút → báo rõ + hướng dẫn bật lại', /từ chối quyền/.test(t), t.replace(/\s+/g, ' '));
  await c.close();
}
{
  const { c, p } = await mo({ geolocation: FANSIPAN, permissions: ['geolocation'] }, `(() => { navigator.geolocation.getCurrentPosition = (ok, err) => setTimeout(() => err({ code: 1, message: 'denied' }), 50); })()`);
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForSelector('.tk-cao-do .chu-loi', { timeout: 15_000 });
  const t = await the(p).innerText();
  kiem('bấm "Chặn" ở hộp thoại (mã 1): báo rõ', /từ chối quyền/.test(t), t.replace(/\s+/g, ' '));
  await c.close();
}

// 4. Không có tín hiệu (mã 2) và hết giờ (mã 3)
for (const [ma, mau, ten] of [[2, /GPS|mạng định vị/, 'không có vị trí'], [3, /Hết thời gian chờ/, 'hết giờ']]) {
  const { c, p } = await mo({ geolocation: FANSIPAN, permissions: ['geolocation'] }, `(() => { navigator.geolocation.getCurrentPosition = (ok, err) => setTimeout(() => err({ code: ${ma}, message: 'x' }), 50); })()`);
  await p.locator('.maplibregl-ctrl-geolocate').click();
  await p.waitForSelector('.tk-cao-do .chu-loi', { timeout: 15_000 });
  const t = await the(p).innerText();
  kiem(`${ten} (mã ${ma}): báo lỗi đúng loại`, mau.test(t), t.replace(/\s+/g, ' '));
  await c.close();
}

// 5. Bố cục 375–1280 px: nút định vị không chồng lên nút khác, không tràn
for (const w of [375, 768, 1280]) {
  const { c, p } = await mo({ geolocation: FANSIPAN, permissions: ['geolocation'] }, null, { width: w, height: 700 });
  const hinh = await p.evaluate(() => {
    const hcn = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const nutDv = hcn(document.querySelector('.maplibregl-ctrl-geolocate'));
    const cacNut = [...document.querySelectorAll('.maplibregl-ctrl-top-right button, #khu-tren button, #khu-tren input, .tk-hop')].filter((e) => !e.classList.contains('maplibregl-ctrl-geolocate')).map(hcn);
    const chong = cacNut.some((x) => x.l < nutDv.r && x.r > nutDv.l && x.t < nutDv.b && x.b > nutDv.t);
    return { chong, tran: document.documentElement.scrollWidth > innerWidth, trongManHinh: nutDv.r <= innerWidth && nutDv.l >= 0 && nutDv.b <= innerHeight };
  });
  kiem(`${w} px: nút định vị không chồng lấn, không tràn, nằm trong màn`, !hinh.chong && !hinh.tran && hinh.trongManHinh, JSON.stringify(hinh));
  await c.close();
}
await b.close();
console.log('TONG LOI', loi);
tat();
process.exit(loi ? 1 : 0);
