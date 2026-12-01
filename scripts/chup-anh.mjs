// Chụp ảnh 5 điểm đối chiếu (GOAL), mỗi điểm 2D và 3D, bật đủ lớp (đổ bóng, đồng mức, nước, đường,
// khối nhà, vệ tinh) → docs/anh/. Fansipan 3D: nghiêng tối đa, phóng đại 3× (B5).
// Chạy: npm run build && node scripts/chup-anh.mjs   (CHI=ha-noi để chỉ chụp ảnh có tên chứa chuỗi này)
// Lưu ý: bản build không có khóa Esri (container) thì ảnh vệ tinh là EOX (tối đa z15, mờ hơn Esri).
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
const LOP = { doBong: true, dongMuc: true, nuoc: true, duong: true, khoiNha: true, veTinh: true };
const DIEM = [
  // [tên, 2D: zoom/lat/lng, 3D: zoom/lat/lng/hướng/nghiêng, phóng đại 3D]
  ['fansipan', '13.5/22.3031/103.7753', '13.2/22.2950/103.7753/20/85', 3],
  ['da-lat', '14/11.9404/108.4430', '14/11.9300/108.4430/0/60', 1.5],
  ['ha-noi', '16/21.0285/105.8522', '16/21.0255/105.8522/20/60', 1.5],
  ['dbscl-cai-rang', '14/10.0050/105.7600', '14/9.9980/105.7600/0/60', 1.5],
  ['ven-bien-quy-nhon', '13.5/13.7600/109.2200', '13.5/13.7400/109.2100/30/65', 1.5],
];
const CANH = DIEM.flatMap(([ten, h2, h3, pd]) => [
  { ten: `${ten}-2d`, hash: `#${h2}/0/0`, tt: { cheDo: '2d', ...LOP } },
  {
    ten: ten === 'fansipan' ? 'fansipan-3d-nghieng-toi-da-x3' : `${ten}-3d`,
    hash: `#${h3}`,
    tt: { cheDo: '3d', phongDai: pd, ...LOP },
  },
]).filter((c) => !process.env.CHI || c.ten.includes(process.env.CHI));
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
