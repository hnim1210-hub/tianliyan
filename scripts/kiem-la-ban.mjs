// Kiểm la bàn 24 sơn (Q1, GOAL C1/C1b) trên app thật: đặt bằng nút và chạm giữ, kéo tâm, kéo tia (chuột + cảm ứng),
// góc đọc không đổi khi xoay/nghiêng bản đồ, kéo tia tới cùng một điểm mặt đất khi bản đồ xoay/nghiêng cho cùng số đọc,
// bắc từ/bắc thật, bật/tắt vòng, nút ≥ 44 px. Chụp ảnh vào docs/anh/ (la-ban-2d, la-ban-3d, la-ban-375).
// Chạy: npm run build && node scripts/kiem-la-ban.mjs
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (dk, mo) => {
  console.log(`${dk ? 'ĐẠT ' : 'LỖI '} ${mo}`);
  if (!dk) loi++;
};
const gan = (a, c, sai) => Math.abs(((a - c + 540) % 360) - 180) <= sai;

const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
p.on('pageerror', (e) => kiem(false, `lỗi trang: ${e.message}`));
await p.goto(GOC + '#15/21.0285/105.8542/0/0');
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
const lb = () => p.evaluate(() => ({ ...window.__tianliyan.laBan.layLaBan(), kq: window.__tianliyan.laBan.layKetQuaDoHuong() }));
const tamPhanTu = (s) => p.evaluate((s) => {
  const r = document.querySelector(s).getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}, s);
async function keo(tu, toi) {
  await p.mouse.move(tu.x, tu.y);
  await p.mouse.down();
  for (let i = 1; i <= 8; i++) await p.mouse.move(tu.x + ((toi.x - tu.x) * i) / 8, tu.y + ((toi.y - tu.y) * i) / 8);
  await p.mouse.up();
}

// 1. Nút "La bàn" đặt ở giữa khung nhìn.
await p.click('[data-id=la-ban]');
let t = await lb();
kiem(t.bat && Math.abs(t.tam.lng - 105.8542) < 1e-6, 'nút "La bàn" đặt la bàn ở giữa bản đồ');
kiem(await p.isVisible('.lb-dau .lb-svg'), 'mặt la bàn hiện trên bản đồ (2D)');
kiem((await p.getAttribute('[data-id=la-ban]', 'aria-pressed')) === 'true', 'nút "La bàn" ở trạng thái bật');

// 2. Kéo tay nắm tới một điểm → góc = phương vị tới điểm mặt đất đó.
const tamMH = await p.evaluate(() => window.__tianliyan.map.project(window.__tianliyan.laBan.layLaBan().tam));
const dich = { x: tamMH.x + 120, y: tamMH.y + 160 }; // đông nam
await keo(await tamPhanTu('.lb-tay-nam'), dich);
t = await lb();
const G = await p.evaluate(({ x, y }) => window.__tianliyan.map.unproject([x, y]), dich);
const gocMongDoi = (Math.atan2(120, -160) * 180) / Math.PI + 360; // 2D, bản đồ không xoay: phương vị = góc màn hình
kiem(gan(t.gocBacThat, gocMongDoi % 360, 0.3), `kéo tia (chuột): ${t.gocBacThat.toFixed(2)}° ≈ ${(gocMongDoi % 360).toFixed(2)}°`);
const docDau = t.kq.goc, chuDau = await p.textContent('.lb-goc');

// 3. Xoay + nghiêng bản đồ (3D): số đọc không đổi.
await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
await p.waitForTimeout(500);
await p.evaluate(() => window.__tianliyan.map.jumpTo({ bearing: 70, pitch: 60 }));
await p.waitForTimeout(800);
t = await lb();
kiem(t.kq.goc === docDau && (await p.textContent('.lb-goc')) === chuDau, `xoay 70° + nghiêng 60°: số đọc giữ nguyên (${chuDau})`);
await p.evaluate(() => window.__tianliyan.map.jumpTo({ bearing: -130, pitch: 30 }));
await p.waitForTimeout(500);
kiem((await lb()).kq.goc === docDau, 'xoay −130° + nghiêng 30°: số đọc giữ nguyên');
// Hình tia trên màn hình chỉ đúng hướng điểm G (tay nắm nằm trên đường từ tâm tới G).
const lech = await p.evaluate((G) => {
  const m = window.__tianliyan.map, c = m.project(window.__tianliyan.laBan.layLaBan().tam), g = m.project(G);
  const r = document.querySelector('.lb-tay-nam').getBoundingClientRect();
  const h = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  const goc = (a, b) => Math.atan2(b.x - a.x, -(b.y - a.y)) * 180 / Math.PI;
  return goc(c, g) - goc(c, h);
}, G);
kiem(gan(lech, 0, 1.5), `tia vẽ trên màn hình (bản đồ xoay/nghiêng) chỉ về đúng điểm đã kéo: lệch ${lech.toFixed(2)}°`);

// 4. Ở khung nhìn xoay/nghiêng, kéo tia tới đúng điểm mặt đất G → cùng số đọc (sai ≤ 0,5° do địa hình 3D).
const gMH = await p.evaluate((G) => window.__tianliyan.map.project(G), G);
await keo(await tamPhanTu('.lb-tay-nam'), gMH);
t = await lb();
kiem(gan(t.kq.goc, docDau, 0.5), `kéo lại tới cùng điểm khi bản đồ xoay −130°/nghiêng 30°: ${t.kq.goc.toFixed(2)}° ≈ ${docDau.toFixed(2)}°`);

// 5. Bắc từ / bắc thật: bắc thật = bắc từ + độ lệch.
await p.click('[data-id=bac-that]');
t = await lb();
kiem(t.loaiBac === 'that' && t.kq.goc === t.gocBacThat && (await p.textContent('.lb-goc')).includes('bắc thật'), 'nút Bắc thật: đọc theo bắc thật');
await p.click('[data-id=bac-tu]');
t = await lb();
kiem(gan(t.kq.goc + t.kq.doLech, t.gocBacThat, 1e-9), `bắc từ: ${t.kq.goc.toFixed(2)}° + (${t.kq.doLech.toFixed(2)}°) = bắc thật`);
kiem((await p.textContent('.lb-lech')).includes('WMM2025'), 'hiện số độ lệch + phiên bản WMM');
kiem(await p.isVisible('.lb-canh-bao'), 'hiện cảnh báo nhiễu từ');

// 6. Bật/tắt vòng.
await p.click('[data-id=vong-nhan]');
kiem(await p.evaluate(() => getComputedStyle(document.querySelector('.lb-vong-nhan')).display === 'none'), 'tắt vòng Nhân: ẩn trên mặt la bàn');
kiem(await p.evaluate(() => [...document.querySelectorAll('.lb-bang tr > :nth-child(3)')].every((o) => o.hidden)), 'tắt vòng Nhân: ẩn cột Nhân trong bảng');
await p.click('[data-id=vong-nhan]');
kiem(await p.evaluate(() => getComputedStyle(document.querySelector('.lb-vong-nhan')).display !== 'none'), 'bật lại vòng Nhân');

// 7. Kéo tâm (3D nghiêng).
const tamCu = (await lb()).tam;
const tamMoi = await tamPhanTu('.lb-tam');
await keo(tamMoi, { x: tamMoi.x - 150, y: tamMoi.y + 40 });
t = await lb();
kiem(Math.hypot(t.tam.lng - tamCu.lng, t.tam.lat - tamCu.lat) > 1e-4, 'kéo tâm dời la bàn (3D nghiêng)');
const tamSau = await p.evaluate(() => window.__tianliyan.map.project(window.__tianliyan.laBan.layLaBan().tam));
kiem(Math.hypot(tamSau.x - (tamMoi.x - 150), tamSau.y - (tamMoi.y + 40)) < 6, 'tâm nằm đúng chỗ thả tay');

// 8. Chạm giữ (chuột) đặt la bàn tại chỗ đó, không chọn điểm đo cao độ.
await p.evaluate(() => window.__tianliyan.map.jumpTo({ bearing: 0, pitch: 0 }));
await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
await p.waitForTimeout(500);
await p.mouse.move(900, 600);
await p.mouse.down();
await p.waitForTimeout(900);
await p.mouse.up();
t = await lb();
const ll = await p.evaluate(() => window.__tianliyan.map.unproject([900, 600]));
kiem(Math.hypot(t.tam.lng - ll.lng, t.tam.lat - ll.lat) < 1e-5, 'chạm giữ (chuột) đặt la bàn tại chỗ giữ');
kiem(!(await p.textContent('#khe-cao-do')).includes('đã chọn'), 'chạm giữ không chọn điểm đo cao độ');
await p.mouse.click(700, 500);
await p.waitForTimeout(300);
kiem((await p.textContent('#khe-cao-do')).includes('đã chọn'), 'nhấp thường sau đó vẫn chọn điểm đo cao độ như cũ');

// 9. Nút trong thẻ ≥ 44 px.
const nho = await p.evaluate(() => [...document.querySelectorAll('.lb-the .nut, [data-id=la-ban]')]
  .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length);
kiem(nho === 0, 'mọi nút la bàn ≥ 44 × 44 px');
// Ảnh chụp: tải lại trang cho sạch (không còn ô cao độ của các bước trên).
await p.goto(GOC + '#15/21.0285/105.8542/0/0');
await p.reload();
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
await p.evaluate(() => {
  const t = window.__tianliyan;
  t.datTrangThai({ cheDo: '2d' });
  t.laBan.bat();
  t.laBan.datLaBan({ gocBacThat: 130 });
});
await choBanDoXong(p).catch(() => {});
await p.screenshot({ path: 'docs/anh/la-ban-2d.png' });

// 10. 3D nghiêng (Fansipan) – ảnh chụp.
await p.evaluate(() => {
  const t = window.__tianliyan;
  t.datTrangThai({ cheDo: '3d' });
  t.map.jumpTo({ center: [103.775, 22.3033], zoom: 14, bearing: 30, pitch: 60 });
  t.laBan.datLaBan({ tam: { lng: 103.775, lat: 22.3033 }, gocBacThat: 200 });
});
await choBanDoXong(p).catch(() => {});
await p.waitForTimeout(1000);
await p.screenshot({ path: 'docs/anh/la-ban-3d.png' });
await p.close();

// 11. Điện thoại 375 px, cảm ứng: chạm giữ để đặt, kéo tia bằng ngón tay.
const ctx = await b.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const q = await ctx.newPage();
await q.goto(GOC + '#15/11.9404/108.4583/0/0');
await q.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
const cdp = await ctx.newCDPSession(q);
const cham = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
await cham('touchStart', [[190, 450]]);
await q.waitForTimeout(900);
await cham('touchEnd', []);
const ll2 = await q.evaluate(() => window.__tianliyan.map.unproject([190, 450]));
let t2 = await q.evaluate(() => window.__tianliyan.laBan.layLaBan());
kiem(t2.bat && Math.hypot(t2.tam.lng - ll2.lng, t2.tam.lat - ll2.lat) < 1e-5, 'chạm giữ (cảm ứng) đặt la bàn tại chỗ chạm');
kiem((await q.getAttribute('.lb-the', 'data-gon')) !== null, 'màn nhỏ: thẻ đọc số mở dạng gọn');
kiem(/Địa .+ · Nhân .+ · Thiên .+ — Tọa/.test(await q.textContent('.lb-tom-tat')), 'dạng gọn vẫn hiện sơn đủ 3 vòng + tọa');
const h = await q.evaluate(() => { const r = document.querySelector('.lb-tay-nam').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
const c = await q.evaluate(() => window.__tianliyan.map.project(window.__tianliyan.laBan.layLaBan().tam));
const dich2 = [c.x - 100, c.y + 20]; // tây, hơi nam
const tamBdTruoc = await q.evaluate(() => window.__tianliyan.map.getCenter().toArray());
await cham('touchStart', [h]);
for (let i = 1; i <= 8; i++) await cham('touchMove', [[h[0] + ((dich2[0] - h[0]) * i) / 8, h[1] + ((dich2[1] - h[1]) * i) / 8]]);
await cham('touchEnd', []);
t2 = await q.evaluate(() => window.__tianliyan.laBan.layLaBan());
const mong2 = ((Math.atan2(-100, -20) * 180) / Math.PI + 360) % 360;
kiem(gan(t2.gocBacThat, mong2, 0.5), `kéo tia (cảm ứng): ${t2.gocBacThat.toFixed(2)}° ≈ ${mong2.toFixed(2)}°`);
const tamBdSau = await q.evaluate(() => window.__tianliyan.map.getCenter().toArray());
kiem(tamBdSau[0] === tamBdTruoc[0] && tamBdSau[1] === tamBdTruoc[1], 'kéo tia không kéo theo bản đồ');
await q.evaluate(() => window.__tianliyan.laBan.datLaBan({ gocBacThat: 130 }));
await q.evaluate(() => window.__tianliyan.map.jumpTo({ center: window.__tianliyan.laBan.layLaBan().tam }));
await choBanDoXong(q).catch(() => {});
await q.screenshot({ path: 'docs/anh/la-ban-375.png' });
const tran = await q.evaluate(() => document.documentElement.scrollWidth > innerWidth);
kiem(!tran, '375 px: không tràn ngang');

await b.close();
tat();
console.log(loi ? `\n${loi} LỖI` : '\nĐẠT HẾT');
process.exit(loi ? 1 : 0);
