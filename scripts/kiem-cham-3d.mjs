// Kiểm chạm 3D (P4 – sửa lỗi vòng 1): chạm sát đỉnh Fansipan ở 3D nghiêng + phóng đại cao phải đọc đúng đỉnh,
// không đọc điểm cách xa phía sau. Cũng kiểm: danh sách kết quả ở 375 px, ghi nguồn sau tìm 1 kết quả.
// Chạy: npm run build && node scripts/kiem-cham-3d.mjs   (cần mạng để tải ô DEM)
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const DINH = [103.77528, 22.30306]; // Phan Xi Păng
const km = (a, b) => Math.hypot((a[0] - b[0]) * 102.5, (a[1] - b[1]) * 111);
const tat = await batMayChu();
const b = await moTrinhDuyet();
const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await p.goto(GOC + '#13/22.2900/103.7753/0/60');
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 3 }));
await p.waitForTimeout(2500);
let loi = 0;
const CANH = [
  { z: 13, pitch: 60, cy: 22.29 },
  { z: 12, pitch: 60, cy: 22.27 },
  { z: 12, pitch: 75, cy: 22.25 },
  { z: 11, pitch: 60, cy: 22.2 },
];
for (const c of CANH) {
  await p.evaluate((c) => window.__tianliyan.map.jumpTo({ zoom: c.z, center: [103.7753, c.cy], bearing: 0, pitch: c.pitch }), c);
  await choBanDoXong(p);
  await p.waitForTimeout(1500);
  const pr = await p.evaluate((d) => window.__tianliyan.map.project(d), DINH);
  for (const [dx, dy] of [[0, 0], [0, -6], [0, 6], [6, -4], [-6, 8]]) {
    // Ô giao diện phủ lên chỗ chạm thì bỏ qua ca này (không phải lỗi chọn điểm).
    const tren = await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [pr.x + dx, pr.y + dy]);
    if (tren !== 'CANVAS') {
      console.log(`BỎ QUA z${c.z} (${dx},${dy}): giao diện che chỗ chạm (${tren})`);
      continue;
    }
    await p.evaluate(() => { const o = document.querySelector('.tk-cao-do'); if (o) delete o.dataset.lng; }); // xoá số cũ để chờ số mới
    await p.mouse.click(pr.x + dx, pr.y + dy);
    await p
      .waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 30_000 })
      .catch(async () => {
        console.log('KẸT: ô cao độ không có số sau 30 s', await p.evaluate(() => document.querySelector('.tk-cao-do')?.outerHTML));
        loi++;
      });
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const o = document.querySelector('.tk-cao-do');
      return { lng: Number(o.dataset.lng), lat: Number(o.dataset.lat), chu: o.innerText.replace(/\s+/g, ' ') };
    });
    const d = km([r.lng, r.lat], DINH);
    const dat = d < 1.5;
    if (!dat) loi++;
    console.log(`${dat ? 'ĐẠT' : 'LỖI'} z${c.z} nghiêng ${c.pitch}° ×3 chạm lệch (${dx},${dy}) px → cách đỉnh ${d.toFixed(2)} km | ${r.chu}`);
  }
}
await b.close();

// 375 px: tên dài trong danh sách có đệm, không tràn; ghi nguồn hiện sau khi tìm.
const dt = await (await import('playwright')).chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const m = await dt.newPage({ viewport: { width: 375, height: 700 } });
await m.route('https://nominatim.openstreetmap.org/**', (rt) =>
  rt.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([
      { lat: '11.94', lon: '108.43', type: 'city', display_name: 'Thành phố Đà Lạt, Phường Xuân Trường - Đà Lạt, Tỉnh Lâm Đồng, Việt Nam xa xôi đến mức dài hơn cả bề rộng màn hình' },
      { lat: '11.9', lon: '108.4', type: 'x', display_name: 'Đà Lạt, Lâm Đồng' },
    ]),
  }),
);
await m.goto(GOC + '#10/16/106/0/0');
await m.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
await m.locator('.tk-o').fill('da lat');
await m.locator('.tk-o').press('Enter');
await m.waitForSelector('.tk-muc');
const kt = await m.evaluate(() => {
  const muc = document.querySelector('.tk-muc');
  const cs = getComputedStyle(muc);
  const r = muc.getBoundingClientRect();
  return { padTrai: cs.paddingLeft, padPhai: cs.paddingRight, phai: Math.round(r.right), rong: innerWidth, tran: document.documentElement.scrollWidth > innerWidth, scrollNgang: muc.scrollWidth > muc.clientWidth, nguon: !document.querySelector('.tk-nguon').hidden };
});
const datDs = kt.padTrai !== '0px' && kt.padPhai !== '0px' && !kt.tran && !kt.scrollNgang && kt.nguon;
if (!datDs) loi++;
console.log(datDs ? 'ĐẠT' : 'LỖI', '375 px danh sách:', JSON.stringify(kt));
await dt.close();
console.log('TONG LOI', loi);
tat();
process.exit(loi ? 1 : 0);
