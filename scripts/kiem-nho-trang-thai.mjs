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

// 3. Ở 3D, mở link thiếu góc nghiêng (link 2D người khác gửi) → không được phẳng.
await p.click('[data-id="3d"]'); await p.waitForTimeout(1500);
await p.goto('about:blank'); await p.goto(GOC + '#12.5/22.3031/103.7753'); await choMo(); await p.waitForTimeout(500);
const s3 = await doc();
kiem(`3D + link thiếu góc nghiêng: pitch=${s3.pitch} (phải > 0), đúng vị trí link`, s3.cheDo === '3d' && s3.pitch > 0 && s3.lat === 22.3031);

// 4. Link có đủ góc nghiêng thì giữ nguyên.
await p.goto('about:blank'); await p.goto(GOC + '#12.5/22.3031/103.7753/0/70'); await choMo(); await p.waitForTimeout(500);
kiem('3D + link có góc nghiêng 70: giữ 70', (await doc()).pitch === 70);

// 5. Máy nhớ 2D, mở link có góc nghiêng (người khác gửi cảnh 3D) → mở 3D, đúng vị trí + góc nghiêng của link.
await p.click('[data-id="2d"]'); await p.waitForTimeout(1500);
await p.goto('about:blank'); await p.goto(GOC + '#12/22.3/103.77/20/60'); await choMo(); await p.waitForTimeout(500);
const s5 = await doc();
kiem(`nhớ 2D + link có nghiêng 60: cheDo=${s5.cheDo} pitch=${s5.pitch} lat=${s5.lat} bearing=${s5.bearing}`,
  s5.cheDo === '3d' && s5.pitch === 60 && s5.lat === 22.3 && s5.bearing === 20);

// 6. Đang 3D, đổi hash ngay trong trang sang link thiếu góc nghiêng → vẫn 3D, không phẳng.
await p.evaluate(() => { location.hash = '#11/11.9404/108.4583'; });
await p.waitForTimeout(1500);
const s6 = await doc();
kiem(`đang 3D, đổi hash thiếu nghiêng trong trang: cheDo=${s6.cheDo} pitch=${s6.pitch} lat=${s6.lat}`, s6.cheDo === '3d' && s6.pitch > 0 && s6.lat === 11.9404);

// 7. Đang 2D, đổi hash trong trang sang link có góc nghiêng → chuyển 3D đúng góc.
await p.click('[data-id="2d"]'); await p.waitForTimeout(1500);
await p.evaluate(() => { location.hash = '#12/22.3/103.77/10/50'; });
await p.waitForTimeout(1500);
const s7 = await doc();
kiem(`đang 2D, đổi hash có nghiêng 50 trong trang: cheDo=${s7.cheDo} pitch=${s7.pitch}`, s7.cheDo === '3d' && s7.pitch === 50);

// 8. Dữ liệu lưu hỏng → app vẫn mở với mặc định, dữ liệu hỏng bị thay. Ghi dữ liệu hỏng bằng initScript TRƯỚC khi app chạy
//    (nếu ghi rồi tải lại, sự kiện pagehide của trang cũ sẽ ghi đè dữ liệu hỏng → không kiểm được gì).
for (const hong of ['{hong', '{"trangThai":5,"viTri":123}', '{"viTri":{"a":1}}', 'null', '[]']) {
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
