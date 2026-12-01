// Kiểm N2 (nhớ trạng thái) và link thiếu góc nghiêng ở 3D. Chạy: npm run build && node scripts/kiem-nho-trang-thai.mjs
import { GOC, batMayChu, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 } });
const p = await ctx.newPage();
const choMo = () => p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
const doc = () => p.evaluate(() => {
  const t = window.__tianliyan; const m = t.map; const s = t.layTrangThai();
  return { cheDo: s.cheDo, phongDai: s.phongDai, doBong: s.doBong, dongMuc: s.dongMuc, nuoc: s.nuoc, veTinh: s.veTinh, cheDoMau: s.cheDoMau,
    giaoDien: document.documentElement.dataset.giaoDien, zoom: +m.getZoom().toFixed(2), lat: +m.getCenter().lat.toFixed(4),
    lng: +m.getCenter().lng.toFixed(4), bearing: Math.round(m.getBearing()), pitch: Math.round(m.getPitch()) };
});
let loi = 0;
const kiem = (ten, dat) => { console.log(`${dat ? 'ĐẠT' : 'LỖI'} ${ten}`); if (!dat) loi++; };

// 1. Đặt trạng thái rồi mở lại trang KHÔNG có hash → phải về đúng chỗ, đúng chế độ, đúng lớp.
await p.goto(GOC + '#11/11.9404/108.4583/30/60'); // Đà Lạt
await choMo();
await p.click('[data-id=lop]'); // công tắc lớp nằm trong bảng "Lớp ▾"
await p.click('[data-id=doBong]'); await p.click('[data-id=nuoc]'); await p.click('[data-id=giao-dien]'); // Sáng
await p.evaluate(() => window.__tianliyan.datTrangThai({ phongDai: 2.5 }));
await p.waitForTimeout(1200);
const truoc = await doc();
await p.goto('about:blank');
await p.goto(GOC);
await choMo(); await p.waitForTimeout(500);
const sau = await doc();
console.log('trước', JSON.stringify(truoc)); console.log('sau  ', JSON.stringify(sau));
kiem('mở lại không hash: giữ chế độ, phóng đại, lớp, sáng/tối, vị trí, góc xoay, góc nghiêng',
  JSON.stringify(truoc) === JSON.stringify(sau));

// 2. Chuyển 2D, mở lại → 2D, phẳng.
await p.click('[data-id="2d"]'); await p.waitForTimeout(1500);
await p.goto('about:blank'); await p.goto(GOC); await choMo(); await p.waitForTimeout(500);
const s2 = await doc();
kiem(`mở lại sau khi chọn 2D: cheDo=${s2.cheDo} pitch=${s2.pitch}`, s2.cheDo === '2d' && s2.pitch === 0);

// So khớp ĐỦ cảnh: chế độ, zoom, tâm, hướng, góc nghiêng (không chỉ chế độ + góc nghiêng).
const dungCanh = (s, mong) => Object.entries(mong).every(([k, v]) => s[k] === v);
const moi = async (url) => { await p.goto('about:blank'); await p.goto(url); await choMo(); await p.waitForTimeout(500); };
const doiHash = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(1500); };
const datCheDo = async (c) => { await p.click(`[data-id="${c}"]`); await p.waitForTimeout(1500); };
const canh = (ten, s, mong) => kiem(`${ten}: ${JSON.stringify({ cheDo: s.cheDo, zoom: s.zoom, lat: s.lat, lng: s.lng, bearing: s.bearing, pitch: s.pitch })}`, dungCanh(s, mong));

// 3. Ở 3D, mở link thiếu góc nghiêng (link 2D người khác gửi) → 3D nghiêng 45, đúng vị trí link.
await datCheDo('3d');
await moi(GOC + '#12.5/22.3031/103.7753');
canh('3D + mở link thiếu nghiêng', await doc(), { cheDo: '3d', zoom: 12.5, lat: 22.3031, lng: 103.7753, bearing: 0, pitch: 45 });

// 4. Link có đủ góc nghiêng thì giữ nguyên.
await moi(GOC + '#12.5/22.3031/103.7753/15/70');
canh('3D + mở link nghiêng 70', await doc(), { cheDo: '3d', zoom: 12.5, lat: 22.3031, lng: 103.7753, bearing: 15, pitch: 70 });

// 5. Máy nhớ 2D, mở link có góc nghiêng (cảnh 3D người khác gửi) → 3D, đúng cảnh của link.
await datCheDo('2d');
await moi(GOC + '#12/22.3/103.77/20/60');
canh('nhớ 2D + mở link nghiêng 60', await doc(), { cheDo: '3d', zoom: 12, lat: 22.3, lng: 103.77, bearing: 20, pitch: 60 });

// 6. Link ghi rõ nghiêng 0 ("…/0/0") khi đang 3D → 2D (GM quyết vòng 2).
await moi(GOC + '#10/16.0544/108.2022/0/0');
canh('3D + mở link …/0/0', await doc(), { cheDo: '2d', zoom: 10, lat: 16.0544, lng: 108.2022, bearing: 0, pitch: 0 });

// 7. Đổi hash NGAY TRONG TRANG (đủ 4 hướng chuyển).
await datCheDo('2d');
await doiHash('#9/21.5/105.1/30/60');
canh('đang 2D, đổi hash nghiêng 60 trong trang', await doc(), { cheDo: '3d', zoom: 9, lat: 21.5, lng: 105.1, bearing: 30, pitch: 60 });
await doiHash('#11/11.9404/108.4583');
canh('đang 3D, đổi hash thiếu nghiêng trong trang', await doc(), { cheDo: '3d', zoom: 11, lat: 11.9404, lng: 108.4583, bearing: 0, pitch: 45 });
await doiHash('#10/10.0452/105.7469/0/0');
canh('đang 3D, đổi hash …/0/0 trong trang', await doc(), { cheDo: '2d', zoom: 10, lat: 10.0452, lng: 105.7469, bearing: 0, pitch: 0 });
await doiHash('#12/21.0278/105.8342/45');
canh('đang 2D, đổi hash thiếu nghiêng (có hướng) trong trang', await doc(), { cheDo: '2d', zoom: 12, lat: 21.0278, lng: 105.8342, bearing: 45, pitch: 0 });

// 8. Hash hỏng: trong trang → giữ nguyên vị trí cũ; lúc mở → bỏ link hỏng, về vị trí đã nhớ.
const truocHong = await doc();
for (const h of ['#12//103', '#99/21/105', '#12/21/105/0/200']) {
  await doiHash(h);
  const s8 = await doc();
  canh(`đổi hash hỏng ${h} trong trang → giữ vị trí cũ`, s8, { cheDo: truocHong.cheDo, zoom: truocHong.zoom, lat: truocHong.lat, lng: truocHong.lng, bearing: truocHong.bearing, pitch: truocHong.pitch });
}
await p.waitForTimeout(800); // chờ lưu
await moi(GOC + '#12//103');
const s8b = await doc();
canh('mở link hỏng #12//103 → về vị trí đã nhớ', s8b, { cheDo: truocHong.cheDo, zoom: truocHong.zoom, lat: truocHong.lat, lng: truocHong.lng, bearing: truocHong.bearing });

// 9. Dữ liệu lưu hỏng → app vẫn mở với mặc định, dữ liệu hỏng bị thay. Ghi dữ liệu hỏng bằng initScript TRƯỚC khi app chạy
//    (nếu ghi rồi tải lại, sự kiện pagehide của trang cũ sẽ ghi đè dữ liệu hỏng → không kiểm được gì).
for (const hong of ['', '{hong', '{"trangThai":5,"viTri":123}', '{"viTri":{"a":1}}', 'null', '[]']) {
  const ctx2 = await b.newContext({ viewport: { width: 1024, height: 768 } });
  await ctx2.addInitScript((v) => {
    if (!sessionStorage.getItem('da-ghi-hong')) {
      localStorage.setItem('tianliyan:trang-thai:v1', v);
      sessionStorage.setItem('da-ghi-hong', '1');
    }
  }, hong);
  const p2 = await ctx2.newPage();
  const loiTrang = [];
  p2.on('pageerror', (e) => loiTrang.push(e.message));
  await p2.goto(GOC);
  let mo = true;
  try {
    await p2.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  } catch {
    mo = false;
  }
  const luu = await p2.evaluate(() => localStorage.getItem('tianliyan:trang-thai:v1'));
  kiem(`dữ liệu lưu hỏng ${hong}: app mở=${mo}, lỗi trang=${loiTrang.length}, còn lưu bản hỏng=${luu === hong}`,
    mo && loiTrang.length === 0 && luu !== hong);
  await ctx2.close();
}

await b.close(); tat();
console.log(loi ? `TỔNG LỖI ${loi}` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
