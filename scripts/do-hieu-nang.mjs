// Đo hiệu năng theo GOAL G0.3 trên Chromium, giả lập CPU chậm 4× (CDP Emulation.setCPUThrottlingRate).
// Chạy: npm run build && npm run do-hieu-nang   (tuỳ chọn: SO_LAN=10 GIAY_KEO=30)
//  1) Tải trang 10 lần (mỗi lần một ngữ cảnh mới, không bộ đệm), đo từ lúc điều hướng tới:
//     - "dùng được" (TIÊU CHÍ): địa hình 3D đã bật và mọi ô DEM khung nhìn đầu tiên đã tải, vẽ xong;
//     - "load": sự kiện load của MapLibre (tham khảo);
//     - "xong": mọi ô đang cần, kể cả đồng mức và ô xa, đã tải và vẽ xong (map idle, tham khảo).
//  2) 3D, bật mọi lớp (đổ bóng, đồng mức, nước, vệ tinh): 30 giây kéo + xoay liên tục, đo thời gian
//     từng khung hình bằng requestAnimationFrame → p50, p95, max.
//  3) Đếm số lần mất ngữ cảnh WebGL.
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const SO_LAN = Number(process.env.SO_LAN ?? 10);
const GIAY_KEO = Number(process.env.GIAY_KEO ?? 30);
const BO_KEO = process.env.BO_KEO === '1';
const CPU = Number(process.env.CPU ?? 4);
const [RONG, CAO] = (process.env.KHUNG ?? '1280x800').split('x').map(Number);
const VI_TRI = process.env.VI_TRI ?? '#12.5/22.3031/103.7753/0/45'; // Fansipan, 3D, góc mở mặc định

const trungVi = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const phanVi = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};

async function trangMoi(b) {
  const ctx = await b.newContext({ viewport: { width: RONG, height: CAO } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  // Ghi mốc thời gian ngay khi trang bắt đầu chạy script.
  await p.addInitScript(() => {
    const ghi = (ten) => (window.__moc = { ...window.__moc, [ten]: performance.now() });
    const doi = setInterval(() => {
      const t = window.__tianliyan;
      if (!t) return;
      clearInterval(doi);
      ghi('khoiDong');
      const map = t.map;
      if (map.loaded()) ghi('load');
      else map.once('load', () => ghi('load'));
      map.once('idle', () => ghi('xong'));
      // "Dùng được": đã bật địa hình 3D VÀ mọi ô DEM của khung nhìn đầu tiên (địa hình + đổ bóng)
      // đã tải xong. Lưu ý: ngay sau setTerrain, isSourceLoaded() trả true khi nguồn CHƯA có ô nào
      // (chưa xin ô) → phải chờ mỗi nguồn có ít nhất một ô tải về (sourcedata có tile) rồi mới tin
      // isSourceLoaded. Hỏi mỗi 20 ms (không dựa vào sự kiện render: bản đồ đứng yên thì không vẽ).
      const coO = {};
      map.on('sourcedata', (e) => {
        if (e.tile) coO[e.sourceId] = true;
      });
      const NGUON = ['dem-dia-hinh', 'dem-do-bong'];
      const kiem = setInterval(() => {
        if (map.getTerrain() && NGUON.every((id) => coO[id] && map.isSourceLoaded(id))) {
          ghi('dungDuoc');
          clearInterval(kiem);
        }
      }, 20);
    }, 5);
  });
  return { ctx, p };
}

const tat = await batMayChu();
const b = await moTrinhDuyet();
const gl = await (async () => {
  const p = await b.newPage();
  await p.goto(GOC);
  const r = await p.evaluate(() => {
    const c = document.createElement('canvas').getContext('webgl2');
    const ext = c?.getExtension('WEBGL_debug_renderer_info');
    return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : c ? 'webgl2 (không rõ renderer)' : 'không có WebGL2';
  });
  await p.close();
  return r;
})();

// 1) Tải trang
const load = [];
const khoiDong = [];
const dungDuoc = [];
const xong = [];
for (let i = 0; i < SO_LAN; i++) {
  const { ctx, p } = await trangMoi(b);
  await p.goto(GOC + VI_TRI);
  await p.waitForFunction(() => window.__moc?.xong && window.__moc?.dungDuoc, null, { timeout: 180_000, polling: 100 });
  const m = await p.evaluate(() => window.__moc);
  load.push(m.load);
  khoiDong.push(m.khoiDong);
  dungDuoc.push(m.dungDuoc);
  xong.push(m.xong);
  console.error(`lần ${i + 1}: khởi động ${m.khoiDong.toFixed(0)} ms, dùng được ${m.dungDuoc.toFixed(0)} ms, load ${m.load.toFixed(0)} ms, xong ${m.xong.toFixed(0)} ms`);
  await ctx.close();
}

// 2) Kéo/xoay 30 giây ở 3D, mọi lớp
if (BO_KEO) {
  console.log(JSON.stringify({ khoiDong: trungVi(khoiDong), dungDuoc: trungVi(dungDuoc), load: trungVi(load), xong: trungVi(xong) }));
  await b.close();
  tat(); // tắt vite preview do script bật (nếu có) trước khi thoát
  process.exit(0);
}
const { ctx, p } = await trangMoi(b);
await p.goto(GOC + VI_TRI);
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120_000 });
await p.evaluate(() =>
  window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 1.5, doBong: true, dongMuc: true, nuoc: true, veTinh: true }),
);
await choBanDoXong(p, 180_000);
const khung = await p.evaluate(
  (giay) =>
    new Promise((xongDo) => {
      const map = window.__tianliyan.map;
      const c0 = map.getCenter();
      const ds = [];
      let truoc = performance.now();
      const batDau = truoc;
      const buoc = (t) => {
        ds.push(t - truoc);
        truoc = t;
        const s = (t - batDau) / 1000;
        // Kéo theo vòng tròn bán kính ~3 km quanh Fansipan và xoay 12°/giây.
        map.jumpTo({
          center: [c0.lng + 0.03 * Math.sin(s * 0.6), c0.lat + 0.03 * Math.cos(s * 0.6) - 0.03],
          bearing: (s * 12) % 360,
          pitch: 60 + 10 * Math.sin(s * 0.3),
        });
        if (s < giay) requestAnimationFrame(buoc);
        else xongDo(ds.slice(1));
      };
      requestAnimationFrame(buoc);
    }),
  GIAY_KEO,
);
const matNguCanh = await p.evaluate(() => window.__tianliyan.soLanMatNguCanh());
const nguonVeTinh = await p.evaluate(() => window.__tianliyan.layTrangThai().nguonVeTinh);
await ctx.close();
await b.close();
tat();

const kq = {
  ngay: new Date().toISOString(),
  trinhDuyet: `Chromium ${b.version()}`,
  webgl: gl,
  cpu: `giả lập chậm ${CPU}× (CDP)`,
  soLanTai: SO_LAN,
  khoiDongTrungViMs: Math.round(trungVi(khoiDong)),
  dungDuocTrungViMs: Math.round(trungVi(dungDuoc)),
  dungDuocMs: dungDuoc.map(Math.round),
  loadTrungViMs: Math.round(trungVi(load)),
  xongTrungViMs: Math.round(trungVi(xong)),
  loadMs: load.map(Math.round),
  xongMs: xong.map(Math.round),
  giayKeo: GIAY_KEO,
  soKhung: khung.length,
  fpsTrungBinh: Math.round((khung.length / GIAY_KEO) * 10) / 10,
  khungP50Ms: Math.round(phanVi(khung, 50) * 10) / 10,
  khungP95Ms: Math.round(phanVi(khung, 95) * 10) / 10,
  khungMaxMs: Math.round(Math.max(...khung)),
  nguonVeTinh,
  matNguCanhWebGL: matNguCanh,
};
console.log(JSON.stringify(kq, null, 2));
