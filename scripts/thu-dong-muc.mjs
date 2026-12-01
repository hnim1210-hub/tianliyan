// Kiểm tự động các lỗi đồng mức đã sửa (P3 vòng 2). Chạy: npm run build && node scripts/thu-dong-muc.mjs
//  1. Đo độ dốc không bị kết quả cũ về muộn ghi đè: ô DEM vùng Fansipan trễ 7 s; nhảy Hà Nội → Fansipan → Hà Nội
//     → cuối cùng phải là ngưỡng của Hà Nội (z13 = 10 m), không phải của núi (50 m).
//  2. Không vẽ đồng mức ≤ 0 m (Hội An) và vùng nước nằm trên đường đồng mức (thứ tự lớp).
//  3. Bật/tắt vệ tinh không làm đổi khoảng cao đều (Fansipan 3D ×3).
//  5. Nhãn đồng mức ở 3D nằm ngang theo màn hình (không lộn ngược); ở 2D chạy theo đường.
//  6. Tắt đồng mức thì không đọc ô DEM để đo độ dốc; kéo nhẹ không làm tải lại đồng mức (ngưỡng trễ).
//  7–9 (vòng 4): nét đang vẽ khớp nút qua chuỗi 5 nơi; không còn tim sông giữa sông rộng; chữ nút + 1 dòng ở 800 px.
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

const NGUON_DEM = /^https:\/\/(tiles\.mapterhorn\.com|pub-[0-9a-f]+\.r2\.dev)\//;
const laODem = (url) => /\/\d+\/\d+\/\d+\.webp(\?|$)/.test(url);

async function moTrang(hash, tt, chan) {
  const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } });
  // Ô DEM đến từ 2 nguồn: FABDEM trên R2 (Việt Nam, P5) và Mapterhorn (còn lại); cùng dạng /{z}/{x}/{y}.webp.
  if (chan) await ctx.route(NGUON_DEM, chan);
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

// --- 2. Không vẽ đồng mức ≤ 0 m; thứ tự nước trên đồng mức.
//     Hội An z13 (mặt đất trần FABDEM): vùng phẳng, cao nhất ~6,5 m < khoảng 10 m → đúng thực tế là không có nét nào;
//     chỉ kiểm không có nét ≤ 0 m. Ngũ Hành Sơn z13,5 (đồi sát biển, có sông): phải có nét và không có nét ≤ 0 m.
for (const [ten, hash, canCoNet] of [
  ['2a. Hội An z13', '#13/15.8800/108.3700/0/0', false],
  ['2b. Ngũ Hành Sơn z13,5', '#13.5/16.0040/108.2630/0/0', true],
]) {
  const { ctx, p } = await moTrang(hash, { cheDo: '2d' });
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
  ghi((!canCoNet || kq.tong > 0) && kq.amHoac0 === 0 && kq.thuTu, ten, `${kq.tong} nét/nhãn đồng mức, ${kq.amHoac0} cái ≤ 0 m; nước trên đồng mức và tim sông: ${kq.thuTu}`);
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
    if (laODem(r.request().url())) soODem++;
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

// --- 7. (vòng 4) Nét ĐANG VẼ khớp nút qua chuỗi Fansipan → Hội An → Fansipan → Hà Nội → Đà Lạt.
//     Đo bước thực tế: khoảng nhỏ nhất giữa các mức `ele` đang hiện (queryRenderedFeatures), không đọc URL.
{
  const { ctx, p } = await moTrang('#13.5/22.3031/103.7753/0/0', { cheDo: '2d' });
  const buocThuc = () =>
    p.evaluate(() => {
      const ele = [...new Set(window.__tianliyan.map.queryRenderedFeatures({ layers: ['dong-muc-duong'] }).map((f) => f.properties.ele))].sort((a, b) => a - b);
      let buoc = Infinity;
      for (let i = 1; i < ele.length; i++) buoc = Math.min(buoc, ele[i] - ele[i - 1]);
      return { so: ele.length, buoc };
    });
  const CHUOI = [
    ['Fansipan', 13.5, 22.3031, 103.7753],
    ['Hội An', 14, 15.88, 108.37],
    ['Fansipan', 13.5, 22.3031, 103.7753],
    ['Hà Nội', 14, 21.0285, 105.8542],
    ['Đà Lạt', 14, 11.9404, 108.443],
  ];
  for (const [ten, z, lat, lng] of CHUOI) {
    await nhay(p, z, lat, lng);
    await p.waitForTimeout(2500);
    await choBanDoXong(p, 180_000);
    await p.waitForTimeout(1500);
    const { so, buoc } = await buocThuc();
    const chu = await nut(p);
    const tuNut = Number(chu.match(/(\d+) m/)[1]);
    // Ít hơn 3 mức (vùng phẳng) thì không đủ để đo bước: chỉ yêu cầu bước là bội của số trên nút.
    const ok = so >= 3 ? buoc === tuNut : so < 2 || buoc % tuNut === 0;
    ghi(ok, `7. Nét đang vẽ khớp nút – ${ten} z${z}`, `nút "${chu}", ${so} mức, bước thực ${so >= 2 ? buoc : '–'} m`);
  }
  await ctx.close();
}

// --- 8. (vòng 4) Không còn tim sông giữa sông rộng (cả vệ tinh); sông/suối chỉ có dạng đường vẫn hiện.
{
  const { ctx, p } = await moTrang('#15/21.0430/105.8600/0/0', { cheDo: '2d' });
  const kiem = () =>
    p.evaluate(() => {
      const m = window.__tianliyan.map;
      const ids = m.getStyle().layers.map((l) => l.id);
      return {
        doMo: m.getPaintProperty('nuoc-vung', 'fill-opacity'),
        timDuoiVung: ids.indexOf('nuoc-duong') < ids.indexOf('nuoc-vung'),
      };
    });
  const thuong = await kiem();
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true }));
  await p.waitForTimeout(2000);
  const veTinh = await kiem();
  ghi(
    thuong.doMo === 1 && veTinh.doMo === 1 && thuong.timDuoiVung,
    '8a. Vùng nước đặc, tim sông nằm dưới (Long Biên z15)',
    `độ đặc vùng nước: bản đồ ${thuong.doMo}, vệ tinh ${veTinh.doMo}; tim sông dưới vùng nước: ${thuong.timDuoiVung}`,
  );
  await nhay(p, 14, 11.9404, 108.443); // Đà Lạt: nhiều suối chỉ có dạng đường
  await p.waitForTimeout(2000);
  await choBanDoXong(p, 180_000);
  const suoi = await p.evaluate(() => window.__tianliyan.map.queryRenderedFeatures({ layers: ['nuoc-duong'] }).length);
  ghi(suoi > 0, '8b. Sông suối chỉ có dạng đường vẫn hiện (Đà Lạt z14, vệ tinh bật)', `${suoi} nét nước dạng đường đang hiện`);
  await ctx.close();
}

// --- 9. (vòng 4) Chữ nút đồng mức; thanh công cụ 1 dòng ở 800 px.
{
  const ctx = await b.newContext({ viewport: { width: 800, height: 1280 } });
  const p = await ctx.newPage();
  await p.goto(GOC + '#13.5/22.3031/103.7753/0/45');
  await p.waitForFunction(() => window.__tianliyan?.map.getSource('dong-muc'), null, { timeout: 120_000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', khoangDongMuc: 5 }));
  await p.waitForTimeout(3000);
  await p.click('[data-id=lop]');
  const docNut = () =>
    p.evaluate(() => {
      const n = document.querySelector('[data-id=khoangDongMuc]');
      const k = document.getElementById('thanh-cong-cu');
      const hang = new Set([...k.querySelectorAll('.nut, input')].filter((e) => e.offsetParent !== null).map((e) => e.offsetTop)).size;
      return { chu: n.textContent, aria: n.getAttribute('aria-label'), hang };
    });
  const bat = await docNut();
  await p.evaluate(() => window.__tianliyan.datTrangThai({ dongMuc: false }));
  await p.waitForTimeout(500);
  const tat_ = await docNut();
  const ok =
    bat.hang === 1 &&
    !/Cao đều|→/.test(bat.chu + tat_.chu) &&
    /50 m/.test(bat.chu) && /núi dốc/.test(bat.chu) &&
    /5 m/.test(bat.aria) && /50 m/.test(bat.aria) && /núi dốc/.test(bat.aria) &&
    !/đang vẽ/.test(tat_.chu + tat_.aria) && /tắt/.test(tat_.chu);
  ghi(ok, '9. Chữ nút + thanh công cụ ở 800 px', `số dòng ${bat.hang}; bật: "${bat.chu}" | aria: "${bat.aria}"; tắt: "${tat_.chu}"`);
  await ctx.close();
}

// --- 10. (dọn sau nghiệm thu) Nút nói cả khoảng phần gần camera khi nghiêng; bảng "Lớp ▾"; nhà trong hơn khi
//     bật vệ tinh; chữ ghi chú.
{
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  const p = await ctx.newPage();
  await p.goto(GOC + '#13.5/22.3031/103.7753/0/60');
  await p.waitForFunction(() => window.__tianliyan?.map.getSource('dong-muc'), null, { timeout: 120_000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
  await p.waitForTimeout(1500);
  // z12,9 nghiêng 70°: tâm dùng ô z12 (100 m ở núi dốc), phần gần camera dùng ô z13 (50 m).
  await p.evaluate(() => window.__tianliyan.map.jumpTo({ zoom: 12.9, center: [103.7753, 22.3031], pitch: 70 }));
  await choBanDoXong(p, 180_000);
  await p.waitForTimeout(2500);
  const gan = await p.evaluate(() => {
    const m = window.__tianliyan.map;
    const { clientWidth: w, clientHeight: h } = m.getContainer();
    const ele = [...new Set(m.queryRenderedFeatures([[0, (h * 2) / 3], [w, h]], { layers: ['dong-muc-duong'] }).map((f) => f.properties.ele))].sort((a, b) => a - b);
    let buoc = Infinity;
    for (let i = 1; i < ele.length; i++) buoc = Math.min(buoc, ele[i] - ele[i - 1]);
    return { buoc, so: ele.length, chu: document.querySelector('[data-id=khoangDongMuc]').textContent };
  });
  const giua = Number(gan.chu.match(/Đồng mức (\d+) m/)[1]);
  const okGan = gan.buoc < giua && gan.chu.includes(`gần hơn: ${gan.buoc} m`);
  ghi(okGan, '10a. Nút nói đúng phần gần camera (Fansipan 3D z12,9 nghiêng 70°, 1920 px)', `nút "${gan.chu}"; bước thực ở 1/3 dưới màn hình ${gan.buoc} m (${gan.so} mức)`);

  const nutMo = '[data-id=lop]';
  const trang = () =>
    p.evaluate(() => {
      const n = document.querySelector('[data-id=lop]');
      return { mo: !document.getElementById('bang-lop').hidden, aria: n.getAttribute('aria-expanded'), nen: getComputedStyle(n).backgroundColor, focus: document.activeElement === n };
    });
  const dau = await trang();
  await p.click(nutMo);
  await p.waitForTimeout(300); // nút đổi màu có hiệu ứng chuyển 150 ms (--thoi-gian-chuyen)
  const sauMo = await trang();
  await p.mouse.click(800, 600); // chạm vào bản đồ
  const sauCham = await trang();
  await p.click(nutMo);
  await p.keyboard.press('Escape');
  const sauEsc = await trang();
  ghi(
    sauMo.mo && sauMo.aria === 'true' && sauMo.nen !== dau.nen && !sauCham.mo && !sauEsc.mo && sauEsc.focus,
    '10b. Bảng "Lớp ▾"',
    `mở: ${sauMo.mo}, màu nút đổi: ${sauMo.nen !== dau.nen}; chạm ngoài → đóng: ${!sauCham.mo}; Esc → đóng: ${!sauEsc.mo}, focus về nút: ${sauEsc.focus}`,
  );

  await p.evaluate(() => window.__tianliyan.map.jumpTo({ zoom: 16, center: [105.8522, 21.0285], pitch: 60 }));
  await p.waitForTimeout(1000);
  const doMo = () => p.evaluate(() => window.__tianliyan.map.getPaintProperty('khoi-nha', 'fill-extrusion-opacity'));
  const thuong = await doMo();
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true }));
  await p.waitForTimeout(1500);
  const anh = await doMo();
  ghi(anh < thuong, '10c. Khối nhà trong hơn khi bật vệ tinh', `độ đặc ${thuong} → ${anh}`);
  const ghiChu = await p.evaluate(() => document.querySelector('.ghi-chu-du-lieu').textContent);
  ghi(ghiChu.includes('không có nghĩa là không có suối') && !ghiChu.includes('≠'), '10d. Ghi chú suối viết bằng chữ', ghiChu);
  await ctx.close();
}

await b.close();
tat();
process.exit(dat ? 0 : 1);
