// Chụp giao diện sáng + tối ở 800×1280 (tablet dọc) và 1280×800 (tablet ngang), 3D, bật đủ lớp → docs/anh/.
// Chạy: npm run build && node scripts/chup-giao-dien.mjs [thu-muc-ra]
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const ra = process.argv[2] ?? 'docs/anh';
const tat = await batMayChu();
const b = await moTrinhDuyet();
for (const [w, h] of [[800, 1280], [1280, 800]])
  for (const mau of ['sang', 'toi']) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.goto(GOC + '#12.6/22.2950/103.7753/20/60');
    await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
    await p.evaluate((m) => window.__tianliyan.datTrangThai({ cheDo: '3d', cheDoMau: m, doBong: true, dongMuc: true, nuoc: true, veTinh: false }), mau);
    await choBanDoXong(p);
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${ra}/giao-dien-${w}x${h}-${mau}.png` });
    console.log(`${ra}/giao-dien-${w}x${h}-${mau}.png`);
    await p.close();
  }
await b.close();
tat();
