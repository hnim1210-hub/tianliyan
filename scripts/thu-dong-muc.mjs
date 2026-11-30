// Kiểm tự động các lỗi đồng mức đã sửa (P3 vòng 2). Chạy: npm run build && node scripts/thu-dong-muc.mjs
//  1. Đo độ dốc không bị kết quả cũ về muộn ghi đè: ô DEM vùng Fansipan trễ 7 s; nhảy Hà Nội → Fansipan → Hà Nội
//     → cuối cùng phải là ngưỡng của Hà Nội (z13 = 10 m), không phải của núi (50 m).
//  2. Không vẽ đồng mức ≤ 0 m (Hội An) và vùng nước nằm trên đường đồng mức (thứ tự lớp).
//  3. Bật/tắt vệ tinh không làm đổi khoảng cao đều (Fansipan 3D ×3).
//  5. Nhãn đồng mức ở 3D nằm ngang theo màn hình (không lộn ngược); ở 2D chạy theo đường.
//  6. Tắt đồng mức thì không đọc ô DEM để đo độ dốc; kéo nhẹ không làm tải lại đồng mức (ngưỡng trễ).
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let dat = true;
const ghi = (ok, ten, chiTiet) => {
  dat &&= ok;
  console.log(`${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'} – ${ten}: ${chiTiet}`);
};
const nguong = (p) =>
  p.evaluate(() => {
    const t = window.__tianliyan.map.getSource('dong-muc')?.tiles?.[0];
    return t ? decodeURIComponent(t).match(/thresholds=([^&]*)/)[1] : null;
  });
const khoangZ13 = (s) => Number(s?.match(/13\*(\d+)/)?.[1]);
const nut = (p) => p.evaluate(() => document.querySelector('[data-id=khoangDongMuc]')?.textContent);

async function moTrang(hash, tt, chan) {
  const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } });
  if (chan) await ctx.route('https://tiles.mapterhorn.com/**', chan);
  const p = await ctx.newPage();
  await p.goto(GOC + hash);
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  if (tt) await p.evaluate((t) => window.__tianliyan.datTrangThai(t), tt);
  await p.waitForFunction(() => window.__tianliyan.map.getSource('dong-muc'), null, { timeout: 120_000 });
  await choBanDoXong(p, 180_000);
  return { ctx, p };
}
const nhay = (p, z, lat, lng, extra = {}) =>
  p.evaluate((a) => window.__tianliyan.map.jumpTo(a), { zoom: z, center: [lng, lat], ...extra });

// --- 1. Kết quả đo cũ về muộn
{
  // Ô DEM z12 vùng Fansipan: x ≈ 3228, y ≈ 1787 (tính từ lng/lat), lấy rộng ±4 ô. Trễ 7 s.
  const trePhamVi = (url) => {
    const m = url.match(/\/12\/(\d+)\/(\d+)\./);
    return m && +m[1] >= 3224 && +m[1] <= 3232 && +m[2] >= 1783 && +m[2] <= 1791;
  };
  let batTre = false;
  const { ctx, p } = await moTrang('#13.3/21.0285/105.8542/0/0', { cheDo: '2d' }, async (r) => {
    if (batTre && trePhamVi(r.request().url())) await new Promise((x) => setTimeout(x, 7000));
    await r.continue().catch(() => {});
  });
  const dau = await nguong(p);
  batTre = true;
  await nhay(p, 13.3, 22.3031, 103.7753); // Fansipan (ô DEM trễ)
  await p.waitForTimeout(1200); // đủ để bắt đầu một phiên đo ở Fansipan
  await nhay(p, 13.3, 21.0285, 105.8542); // quay lại Hà Nội
  await p.waitForTimeout(12_000); // chờ kết quả Fansipan về muộn
  const cuoi = await nguong(p);
  ghi(
    khoangZ13(cuoi) === khoangZ13(dau) && khoangZ13(cuoi) <= 20,
    '1. Hà Nội → Fansipan (ô trễ 7 s) → Hà Nội',
    `z13 lúc đầu ${khoangZ13(dau)} m, cuối ${khoangZ13(cuoi)} m; nút: "${await nut(p)}"`,
  );
  await ctx.close();
}

// --- 2. Không vẽ đồng mức ≤ 0 m; thứ tự nước trên đồng mức
{
  const { ctx, p } = await moTrang('#13/15.8800/108.3700/0/0', { cheDo: '2d' });
  const kq = await p.evaluate(() => {
    const m = window.__tianliyan.map;
    const ds = m.queryRenderedFeatures({ layers: ['dong-muc-duong', 'dong-muc-nhan'] });
    const ids = m.getStyle().layers.map((l) => l.id);
    return {
      tong: ds.length,
      amHoac0: ds.filter((f) => f.properties.ele <= 0).length,
      thuTu: ids.indexOf('dong-muc-duong') < ids.indexOf('nuoc-vung') && ids.indexOf('nuoc-duong') < ids.indexOf('nuoc-vung'),
    };
  });
  ghi(kq.tong > 0 && kq.amHoac0 === 0 && kq.thuTu, '2. Hội An z13', `${kq.tong} nét/nhãn đồng mức, ${kq.amHoac0} cái ≤ 0 m; nước trên đồng mức và tim sông: ${kq.thuTu}`);
  await ctx.close();
}

// --- 3 + 5. Vệ tinh không đổi khoảng; nhãn 3D nằm ngang
{
  const { ctx, p } = await moTrang('#13.2/22.2950/103.7753/20/70', { cheDo: '3d', phongDai: 3 });
  await nhay(p, 13.2, 22.295, 103.7753, { bearing: 20, pitch: 70 });
  await choBanDoXong(p, 180_000);
  await p.waitForTimeout(1500);
  const truoc = await nguong(p);
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true }));
  await p.waitForTimeout(3000);
  await choBanDoXong(p, 180_000);
  await p.waitForTimeout(1500);
  const sau = await nguong(p);
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: false }));
  await p.waitForTimeout(1500);
  const tatLai = await nguong(p);
  ghi(truoc === sau && sau === tatLai && khoangZ13(truoc) >= 50, '3. Fansipan 3D ×3 bật/tắt vệ tinh', `z13: ${khoangZ13(truoc)} → ${khoangZ13(sau)} → ${khoangZ13(tatLai)} m`);
  const xoay3d = await p.evaluate(() => window.__tianliyan.map.getLayoutProperty('dong-muc-nhan', 'text-rotation-alignment'));
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
  await p.waitForTimeout(800);
  const xoay2d = await p.evaluate(() => window.__tianliyan.map.getLayoutProperty('dong-muc-nhan', 'text-rotation-alignment'));
  ghi(xoay3d === 'viewport' && xoay2d === 'map', '5. Hướng nhãn đồng mức', `3D: ${xoay3d}, 2D: ${xoay2d}`);
  await ctx.close();
}

// --- 6. Tắt đồng mức thì không đọc ô DEM; kéo nhẹ không tải lại
{
  let soODem = 0;
  const { ctx, p } = await moTrang('#13/22.3031/103.7753/0/0', { cheDo: '2d' }, (r) => {
    soODem++;
    return r.continue().catch(() => {});
  });
  // Kéo nhẹ 3 lần quanh Fansipan: ngưỡng không đổi → không setTiles.
  const dau = await nguong(p);
  let soLanDoi = 0;
  for (const [dx, dy] of [[0.004, 0], [0, 0.004], [-0.004, -0.004]]) {
    await p.evaluate(([x, y]) => window.__tianliyan.map.panBy([x * 20000, y * 20000], { duration: 0 }), [dx, dy]);
    await p.waitForTimeout(1500);
    if ((await nguong(p)) !== dau) soLanDoi++;
  }
  ghi(soLanDoi === 0, '6a. Kéo nhẹ 3 lần ở Fansipan', `ngưỡng đổi ${soLanDoi} lần`);
  // Tắt đồng mức + đổ bóng (2D: không lớp nào cần ô DEM), nhảy sang Đà Lạt: không được tải ô DEM nào.
  await p.evaluate(() => window.__tianliyan.datTrangThai({ dongMuc: false, doBong: false }));
  await p.waitForTimeout(500);
  soODem = 0;
  await nhay(p, 13, 11.94, 108.44);
  await p.waitForTimeout(3000);
  const khiTat = soODem;
  const nguongKhiTat = await nguong(p);
  await p.evaluate(() => window.__tianliyan.datTrangThai({ dongMuc: true }));
  await p.waitForTimeout(4000);
  await choBanDoXong(p, 180_000);
  ghi(
    khiTat === 0 && nguongKhiTat === dau && soODem > 0,
    '6b. Tắt đồng mức rồi nhảy Đà Lạt',
    `ô DEM tải khi tắt: ${khiTat}; ngưỡng giữ nguyên: ${nguongKhiTat === dau}; bật lại thì đo (ô DEM: ${soODem}), z13 = ${khoangZ13(await nguong(p))} m`,
  );
  await ctx.close();
}

await b.close();
tat();
process.exit(dat ? 0 : 1);
