// Đo VÒNG VẼ KHI RẢNH (tích hợp GĐ2, vòng 3): bật la bàn + mặt cắt (A, B), để app yên rồi đếm số lần MapLibre vẽ lại / idle
// trong 10 s – phải về 0 (bộ điều phối không được tự gây move → render → idle → giải lại mãi). Chạy: `node scripts/kiem-ve-ranh.mjs`.
import { batMayChu, moTrinhDuyet, GOC } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
for (const [w, h, cheDo] of [[375, 812, '2d'], [375, 812, '3d'], [812, 375, '2d'], [1280, 800, '3d']]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.addInitScript(() => localStorage.clear());
  await p.goto(GOC + '#14/22.3025/103.7765/0/0');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
  if (cheDo === '3d') {
    await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
    await p.waitForTimeout(800);
    await p.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 60 }));
  }
  await p.click('[data-id=la-ban]');
  const g = p.locator('[data-id="cong-cu"]');
  if ((await g.isVisible()) && (await g.getAttribute('aria-expanded')) !== 'true') await g.click();
  await p.click('[data-id=mat-cat]');
  const k = await p.evaluate(() => { const r = document.getElementById('ban-do').getBoundingClientRect(); return [r.width, r.height]; });
  await p.mouse.click(k[0] * 0.75, k[1] * 0.8);
  await p.waitForTimeout(500);
  await p.mouse.click(k[0] * 0.85, k[1] * 0.9);
  await p.waitForFunction(() => !document.querySelector('.mc-nut-gon').hidden, null, { timeout: 60000 }).catch(() => {});
  // Chờ app yên hẳn (ô địa hình nạp xong, bộ điều phối đo lại xong).
  await p.waitForTimeout(8000);
  const dem = await p.evaluate(() => new Promise((xong) => {
    const m = window.__tianliyan.map, d = { render: 0, idle: 0, move: 0 };
    const f = { render: () => d.render++, idle: () => d.idle++, move: () => d.move++ };
    for (const [su, h] of Object.entries(f)) m.on(su, h);
    setTimeout(() => { for (const [su, h] of Object.entries(f)) m.off(su, h); xong(d); }, 10000);
  }));
  const dat = dem.render === 0 && dem.move === 0;
  if (!dat) loi++;
  console.log(`${dat ? 'ĐẠT' : 'LỖI'}  ${w}×${h} ${cheDo.toUpperCase()} rảnh 10 s: vẽ ${dem.render}, move ${dem.move}, idle ${dem.idle}`);
  await p.context().close();
}
await b.close();
tat();
console.log(loi ? `${loi} LỖI` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
