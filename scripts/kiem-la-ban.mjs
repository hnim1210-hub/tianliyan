// Kiểm la bàn 24 sơn (Q1, GOAL C1/C1b) trên app thật: đặt bằng nút và chạm giữ, kéo tâm, kéo tia (chuột + cảm ứng),
// góc đọc không đổi khi xoay/nghiêng bản đồ, kéo tia tới cùng một điểm mặt đất khi bản đồ xoay/nghiêng cho cùng số đọc,
// bắc từ/bắc thật, bật/tắt vòng, nút và vùng kéo (tâm, tay nắm) ≥ 44 px kể cả 3D nghiêng 60°, chạm giữ chỉ chặn đúng click của nó,
// thẻ không che la bàn ở 375 px, chữ không lộn ngược khi bản đồ xoay, gợi ý giảm nghiêng ≥ 75°. Chụp ảnh vào docs/anh/ (la-ban-2d, la-ban-3d, la-ban-375).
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
/** Vùng kéo (tâm, tay nắm) trên màn hình phải ≥ 44 × 44 px. */
async function kiemVungKeo(trang, nhan) {
  const kt = await trang.evaluate(() => ['.lb-tam-vung', '.lb-tay-nam'].map((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return [s, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10];
  }));
  for (const [s, w, h] of kt) kiem(w >= 44 && h >= 44, `${nhan}: vùng kéo ${s} ${w} × ${h} px ≥ 44`);
}
/** Chữ trên mặt la bàn đọc xuôi theo màn hình (không lộn ngược) ở góc xoay bản đồ hiện tại. */
async function kiemChuXuoi(trang, nhan) {
  const nguoc = await trang.evaluate(() => {
    const t = window.__tianliyan, mat = document.querySelector('.lb-mat').getAttribute('transform');
    const xoayMat = Number(/rotate\(([-\d.e]+)/.exec(mat)?.[1] ?? 0);
    return [...document.querySelectorAll('.lb-chu')].filter((c) => {
      const xoay = Number(/rotate\(([-\d.]+)/.exec(c.getAttribute('transform'))[1]);
      const manHinh = ((((xoay + xoayMat - t.map.getBearing()) % 360) + 540) % 360) - 180; // (−180, 180]
      return Math.abs(manHinh) > 90;
    }).length;
  });
  kiem(nguoc === 0, `${nhan}: chữ lộn ngược = ${nguoc}`);
}
/** Chữ ô cao độ đang HIỆN (ô đóng thì rỗng, dù chữ cũ vẫn nằm trong DOM). */
const oCaoDo = (trang) => trang.evaluate(() => {
  const o = [...document.querySelectorAll('#khe-cao-do > *')].find((e) => e.offsetParent && !e.hidden);
  return o?.textContent ?? '';
});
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
await kiemVungKeo(p, '1280 px, 2D');
await kiemChuXuoi(p, '1280 px, bản đồ không xoay');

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
await kiemVungKeo(p, '1280 px, 3D nghiêng 60°');
await kiemChuXuoi(p, 'bản đồ xoay 70°');
kiem(await p.isHidden('[data-id=la-ban-goi-y-nghieng]'), 'nghiêng 60°: chưa hiện gợi ý giảm nghiêng');
await p.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 80 }));
await p.waitForTimeout(300);
kiem(await p.isVisible('[data-id=la-ban-goi-y-nghieng]'), 'nghiêng 80°: hiện gợi ý giảm nghiêng');
await p.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 60 }));
await p.waitForTimeout(300);
t = await lb();
kiem(t.kq.goc === docDau && (await p.textContent('.lb-goc')) === chuDau, `xoay 70° + nghiêng 60°: số đọc giữ nguyên (${chuDau})`);
await p.evaluate(() => window.__tianliyan.map.jumpTo({ bearing: -130, pitch: 30 }));
await p.waitForTimeout(500);
kiem((await lb()).kq.goc === docDau, 'xoay −130° + nghiêng 30°: số đọc giữ nguyên');
await kiemChuXuoi(p, 'bản đồ xoay −130°');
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
const tamMoi = await tamPhanTu('.lb-tam-vung');
await keo(tamMoi, { x: tamMoi.x - 150, y: tamMoi.y + 40 });
t = await lb();
kiem(Math.hypot(t.tam.lng - tamCu.lng, t.tam.lat - tamCu.lat) > 1e-4, 'kéo tâm dời la bàn (3D nghiêng)');
const tamSau = await p.evaluate(() => window.__tianliyan.map.project(window.__tianliyan.laBan.layLaBan().tam));
kiem(Math.hypot(tamSau.x - (tamMoi.x - 150), tamSau.y - (tamMoi.y + 40)) < 6, 'tâm nằm đúng chỗ thả tay');

// 8. Chạm giữ (chuột) đặt la bàn tại chỗ đó, không chọn điểm đo cao độ.
await p.evaluate(() => window.__tianliyan.map.jumpTo({ bearing: 0, pitch: 0 }));
await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d' }));
await p.waitForTimeout(500);
const ll = await p.evaluate(() => window.__tianliyan.map.unproject([900, 600])); // trước khi bản đồ tự dịch tránh che
await p.mouse.move(900, 600);
await p.mouse.down();
await p.waitForTimeout(900);
await p.mouse.up();
t = await lb();
kiem(Math.hypot(t.tam.lng - ll.lng, t.tam.lat - ll.lat) < 1e-5, 'chạm giữ (chuột) đặt la bàn tại chỗ giữ');
kiem(!(await oCaoDo(p)).includes('đã chọn'), 'chạm giữ không chọn điểm đo cao độ');
await p.mouse.click(700, 500);
await p.waitForTimeout(300);
kiem((await oCaoDo(p)).includes('đã chọn'), 'nhấp thường ngay sau đó (< 1 s) vẫn chọn điểm đo cao độ');
// Giữ rất lâu (2,5 s) rồi nhả: click khi nhả vẫn bị chặn.
await p.click('#khe-cao-do .tk-dong'); // đóng ô cao độ
kiem(!(await oCaoDo(p)).includes('đã chọn'), 'đóng ô cao độ trước khi thử giữ lâu');
await p.mouse.move(500, 650);
await p.mouse.down();
await p.waitForTimeout(2500);
await p.mouse.up();
await p.waitForTimeout(200);
{ const kc = await oCaoDo(p); kiem(!kc.includes('đã chọn'), `giữ 2,5 s rồi nhả: không chọn điểm đo cao độ (ô cao độ: "${kc.slice(0, 60)}")`); }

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
const ll2 = await q.evaluate(() => window.__tianliyan.map.unproject([190, 450])); // trước khi bản đồ tự dịch
await cham('touchStart', [[190, 450]]);
await q.waitForTimeout(900);
await cham('touchEnd', []);
let t2 = await q.evaluate(() => window.__tianliyan.laBan.layLaBan());
kiem(t2.bat && Math.hypot(t2.tam.lng - ll2.lng, t2.tam.lat - ll2.lat) < 1e-5, 'chạm giữ (cảm ứng) đặt la bàn tại chỗ chạm');
kiem((await q.getAttribute('.lb-the', 'data-gon')) !== null, 'màn nhỏ: thẻ đọc số mở dạng gọn');
// Chạm giữ trên cảm ứng không sinh click: chạm thật ngay sau đó (< 1 s) phải chọn được điểm đo cao độ.
await cham('touchStart', [[30, 560]]);
await cham('touchEnd', []);
await q.waitForTimeout(400);
kiem((await oCaoDo(q)).includes('đã chọn'), 'cảm ứng: chạm thường ngay sau chạm giữ vẫn chọn điểm đo cao độ');
await q.click('#khe-cao-do .tk-dong');
// Thẻ không che la bàn (bản đồ tự dịch).
await q.waitForTimeout(600);
const che = await q.evaluate(() => window.__tianliyan.laBan.lanGiuCuoi()?.kq?.muc);
kiem(che === 0, '375 px: thẻ / khu trên không che vòng ngoài + tay nắm (chi tiết: kiem-la-ban-tranh-che.mjs)');
await kiemVungKeo(q, '375 px, 2D');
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
await choBanDoXong(q).catch(() => {});
await q.screenshot({ path: 'docs/anh/la-ban-375.png' });
const tran = await q.evaluate(() => document.documentElement.scrollWidth > innerWidth);
kiem(!tran, '375 px: không tràn ngang');

// 12. Phím bấm ngay sau chạm giữ (cảm ứng không sinh click): Enter trên nút phóng to vẫn chạy (không bị nuốt).
await cham('touchStart', [[60, 600]]);
await q.waitForTimeout(900);
await cham('touchEnd', []);
const zTruoc = await q.evaluate(() => window.__tianliyan.map.getZoom());
await q.focus('.maplibregl-ctrl-zoom-in');
await q.keyboard.press('Enter');
await q.waitForTimeout(700);
kiem((await q.evaluate(() => window.__tianliyan.map.getZoom())) > zTruoc + 0.5, 'phím Enter trên nút phóng to ngay sau chạm giữ vẫn chạy');
await ctx.close();

// 13. Vùng kéo ≥ 44 px ở màn ngang thấp và màn rất thấp, kể cả 3D nghiêng 60°.
for (const [w, h] of [[812, 375], [375, 260]]) {
  const r = await b.newPage({ viewport: { width: w, height: h } });
  await r.goto(GOC + '#15/21.0285/105.8542/0/0');
  await r.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
  await r.evaluate(() => window.__tianliyan.laBan.bat());
  await r.waitForTimeout(600);
  await kiemVungKeo(r, `${w}×${h}, 2D`);
  await r.evaluate(() => { window.__tianliyan.datTrangThai({ cheDo: '3d' }); });
  await r.waitForTimeout(400);
  await r.evaluate(() => window.__tianliyan.map.jumpTo({ pitch: 60 }));
  await r.waitForTimeout(900);
  await kiemVungKeo(r, `${w}×${h}, 3D nghiêng 60°`);
  await r.close();
}

// 14. Sơn tọa nhất quán (một hàm): góc sát ranh 7,499999999999999° Địa → hướng Tý, tọa Ngọ ở MỌI nơi hiển thị.
{
  const r = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await r.goto(GOC + '#15/21.0285/105.8542/0/0');
  await r.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
  const kq = await r.evaluate(() => {
    const t = window.__tianliyan.laBan;
    t.bat();
    t.datLaBan({ loaiBac: 'that', gocBacThat: 7.499999999999999 });
    const bang = [...document.querySelectorAll('.lb-bang tbody tr:nth-child(2) td')].map((e) => e.textContent);
    const toDia = document.querySelector('.lb-vong-dia .lb-chu.toa')?.textContent;
    return { kq: t.layKetQuaDoHuong().sonToa.dia, bang: bang[0], toDia, tomTat: document.querySelector('.lb-tom-tat').textContent };
  });
  kiem(kq.kq === 'Ngọ' && kq.bang === 'Ngọ' && kq.toDia === 'Ngọ' && kq.tomTat.includes('Tọa Ngọ/'),
    `sơn tọa Địa ở 7,499999999999999°: dữ liệu ${kq.kq}, bảng ${kq.bang}, mặt la bàn ${kq.toDia}, tóm tắt "${kq.tomTat}"`);

  // 15. Chuột phải: la bàn KHÔNG đổi hành vi menu ngữ cảnh (bật hay tắt la bàn như nhau). Lưu ý: chính MapLibre luôn chặn menu
  //     chuột phải trên bản đồ (giữ chuột phải để xoay bản đồ) – đã kiểm trên bản main, không thuộc la bàn.
  await r.evaluate(() => {
    window.__menu = [];
    document.addEventListener('contextmenu', (e) => window.__menu.push(e.defaultPrevented));
  });
  await r.mouse.click(900, 600, { button: 'right' });
  await r.evaluate(() => window.__tianliyan.laBan.tat());
  await r.mouse.click(900, 600, { button: 'right' });
  const menu = await r.evaluate(() => window.__menu);
  kiem(menu.length === 2 && menu[0] === menu[1], `chuột phải: la bàn bật/tắt cho cùng hành vi menu (MapLibre tự chặn): ${JSON.stringify(menu)}`);
  await r.close();
}

await b.close();
tat();
console.log(loi ? `\n${loi} LỖI` : '\nĐẠT HẾT');
process.exit(loi ? 1 : 0);
