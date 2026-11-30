// Chụp ảnh Fansipan 2D và 3D (nghiêng tối đa, phóng đại 3×), bật đủ lớp → docs/anh/.
// Chạy: npm run build && node scripts/chup-anh.mjs
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
const LOP = { doBong: true, dongMuc: true, nuoc: true, veTinh: true };
const CANH = [
  { ten: 'fansipan-2d', hash: '#13.5/22.3031/103.7753/0/0', tt: { cheDo: '2d', ...LOP } },
  { ten: 'fansipan-3d-nghieng-toi-da-x3', hash: '#13.2/22.2950/103.7753/20/85', tt: { cheDo: '3d', phongDai: 3, ...LOP } },
];
for (const c of CANH) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.goto(GOC + c.hash);
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  await p.evaluate((tt) => window.__tianliyan.datTrangThai(tt), c.tt);
  await p.waitForTimeout(1500);
  // Đặt lại góc nhìn sau khi đổi chế độ (đổi 2D/3D có hiệu ứng chuyển cảnh).
  await p.evaluate((h) => {
    const [z, lat, lng, br, pt] = h.slice(1).split('/').map(Number);
    window.__tianliyan.map.jumpTo({ zoom: z, center: [lng, lat], bearing: br, pitch: pt });
  }, c.hash);
  await choBanDoXong(p);
  await p.waitForTimeout(1500);
  const info = await p.evaluate(() => ({
    pitch: window.__tianliyan.map.getPitch(),
    terrain: window.__tianliyan.map.getTerrain(),
    nguonVeTinh: window.__tianliyan.layTrangThai().nguonVeTinh,
  }));
  await p.screenshot({ path: `docs/anh/${c.ten}.png` });
  console.log(c.ten, JSON.stringify(info));
  await p.close();
}
await b.close();
tat();
