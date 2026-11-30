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

// 5. Dữ liệu lưu hỏng → app vẫn chạy với mặc định.
await p.evaluate(() => localStorage.setItem('tianliyan:trang-thai:v1', '{hong'));
await p.goto('about:blank'); await p.goto(GOC); await choMo();
kiem('dữ liệu lưu hỏng: app vẫn mở', (await doc()).cheDo === '3d');

await b.close(); tat();
console.log(loi ? `TỔNG LỖI ${loi}` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
