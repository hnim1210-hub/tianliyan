// Kiểm la bàn KHÔNG bị lớp phủ che sau mọi sự kiện (Q1 vòng 3, GOAL C1/C6) ở 375×700, 375×812, 812×375.
// Luồng: đặt bằng nút → chạm bản đồ (ô cao độ hiện, đẩy thẻ la bàn xuống) → mở chi tiết → thông báo hiện → bật/tắt lớp (ghi chú)
// → kéo tâm thả dưới thẻ → xoay bản đồ. Sau mỗi bước: phần cần thấy không chồng lớp phủ nào.
// Yêu cầu: vòng ngoài + tay nắm trống (la bàn được co tới 50 %); nếu lớp phủ chiếm quá nhiều chỗ thì app phải tự nhận
// "không đủ chỗ" và vẫn giữ tâm + tay nắm trống (script in khe trống dọc để đối chiếu – giới hạn hình học, báo GM).
// Chạy: npm run build && node scripts/kiem-la-ban-tranh-che.mjs
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (dk, mo) => {
  console.log(`${dk ? 'ĐẠT ' : 'LỖI '} ${mo}`);
  if (!dk) loi++;
};

/** Mức che: 0 = vòng ngoài + tay nắm đều trống; 1 = chỉ tâm + tay nắm trống; 2 = tâm hoặc tay nắm bị che. Kèm tên lớp phủ che. */
const doChe = (p) => p.evaluate(() => {
  const LOP = ['#khu-tren > *', '.maplibregl-ctrl-top-right > *', '.maplibregl-ctrl-bottom-right > *',
    '.maplibregl-ctrl-bottom-left > *', '#phien-ban'];
  const khuTren = document.getElementById('khu-tren').getBoundingClientRect();
  const vc = LOP.flatMap((s) => [...document.querySelectorAll(s)]).filter((e) => e.offsetParent && !e.hidden && e.offsetWidth)
    .map((e) => {
      const r = e.getBoundingClientRect();
      const trong = e.parentElement?.id === 'khu-tren';
      return { ten: e.id || e.className.toString().slice(0, 40), left: r.left, right: r.right,
        top: trong ? Math.max(r.top, khuTren.top) : r.top, bottom: trong ? Math.min(r.bottom, khuTren.bottom) : r.bottom };
    }).filter((r) => r.bottom > r.top);
  const khung = document.getElementById('ban-do').getBoundingClientRect();
  const r = (s) => document.querySelector(s).getBoundingClientRect();
  const che = (a) => vc.filter((o) => a.left < o.right && o.left < a.right && a.top < o.bottom && o.top < a.bottom).map((o) => o.ten);
  const ngoai = (a) => a.left < khung.left || a.right > khung.right || a.top < khung.top || a.bottom > khung.bottom;
  // Elip thật trên màn hình (mặt la bàn nằm trên mặt đất): rộng r, cao r·cos(nghiêng); không dùng hình bao (xoay làm phình).
  const tiLe = document.querySelector('.lb-dau').offsetWidth / 520, det = Math.cos(window.__tianliyan.map.getPitch() * Math.PI / 180);
  const giua = (s) => { const a = r(s); return [(a.left + a.right) / 2, (a.top + a.bottom) / 2]; };
  const elip = ([x, y], rr) => ({ left: x - rr * tiLe, right: x + rr * tiLe, top: y - rr * tiLe * det, bottom: y + rr * tiLe * det });
  const vong = elip(giua('.lb-tam'), 198), tay = elip(giua('.lb-tay-nam-hinh'), 12), tam = elip(giua('.lb-tam'), 26);
  const c0 = [...che(vong), ...che(tay)], c1 = [...che(tam), ...che(tay)];
  if (!c0.length && !ngoai(vong) && !ngoai(tay)) return { muc: 0 };
  if (!c1.length && !ngoai(tam) && !ngoai(tay)) return { muc: 1, che: c0 };
  return { muc: 2, che: c1 };
});

for (const [w, h] of [[375, 700], [375, 812], [812, 375]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => kiem(false, `lỗi trang: ${e.message}`));
  await p.goto(GOC + '#15/21.0285/105.8542/0/0');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
  const buoc = async (ten) => {
    await p.waitForTimeout(900); // chờ ResizeObserver + panBy 300 ms
    await p.waitForFunction(() => !window.__tianliyan.map.isMoving(), null, { timeout: 5000 }).catch(() => {});
    const kq = await doChe(p);
    const tinh = await p.evaluate(() => window.__tianliyan.vungTrong());
    const khe = await p.evaluate(() => {
      // Khe trống dọc giữa đáy khu trên và đỉnh lớp phủ phía dưới (chỉ để báo cáo).
      const kt = document.getElementById('khu-tren').getBoundingClientRect();
      const tren = Math.max(...[...document.querySelectorAll('#khu-tren > *')].filter((e) => e.offsetParent && !e.hidden)
        .map((e) => Math.min(e.getBoundingClientRect().bottom, kt.bottom)));
      const duoi = Math.min(...[...document.querySelectorAll('.maplibregl-ctrl-bottom-right > *, .maplibregl-ctrl-bottom-left > *')]
        .filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().top));
      const heSo = Number(document.querySelector('.lb-dau').style.getPropertyValue('--la-ban-thu-nho') || 1);
      const vong = 2 * 198 * document.querySelector('.lb-dau').offsetWidth / 520;
      return { khe: Math.round(duoi - tren), vong50: Math.round((vong * 0.5) / heSo) };
    });
    const moTa = `${w}×${h} ${ten}: mức ${kq.muc}${kq.che?.length ? ` (che: ${[...new Set(kq.che)].join(', ')})` : ''}` +
      ` · cỡ ×${tinh?.heSo ?? 1}, khe dọc ${khe.khe} px, vòng ở cỡ 50 % cao ${khe.vong50} px`;
    if (kq.muc === 0) return kiem(true, moTa);
    if (process.env.GO_LOI) console.log(JSON.stringify({ doChe: kq, tinh, tam: await p.evaluate(() => { const r = document.querySelector('.lb-tam').getBoundingClientRect(); const t = document.querySelector('.lb-tay-nam-hinh').getBoundingClientRect(); return [r.x, r.y, t.x, t.y]; }) }));
    // Vòng ngoài bị che: chỉ chấp nhận khi app tự xác định không đủ chỗ (mức tính > 0) và tâm + tay nắm vẫn trống.
    kiem((!tinh || tinh.muc > 0) && kq.muc <= 1, `${moTa} → GIỚI HẠN CHỖ: giữ tâm + tay nắm`);
  };
  await p.click('[data-id=la-ban]');
  await buoc('đặt bằng nút');
  // Chạm bản đồ ở chỗ trống phía dưới bên trái → ô cao độ hiện → thẻ la bàn bị đẩy xuống.
  await p.mouse.click(20, h - 200);
  await p.waitForFunction(() => [...document.querySelectorAll('#khe-cao-do > *')].some((e) => e.offsetParent && !e.hidden), null, { timeout: 5000 }).catch(() => {});
  await buoc('ô cao độ hiện');
  if (w === 375 && h === 700) await p.screenshot({ path: 'docs/anh/la-ban-375-cao-do.png' });
  if ((await p.getAttribute('[data-id=la-ban-chi-tiet]', 'aria-expanded')) === 'false') await p.click('[data-id=la-ban-chi-tiet]');
  await buoc('mở chi tiết thẻ');
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true, thongBao: 'Ảnh Esri lỗi hoặc hết hạn mức – đã tự chuyển sang ảnh EOX.' }));
  await buoc('thông báo hiện');
  await p.evaluate(() => window.__tianliyan.datTrangThai({ nuoc: false }));
  await p.evaluate(() => window.__tianliyan.datTrangThai({ nuoc: true }));
  await buoc('bật/tắt lớp nước (ghi chú)');
  // Kéo tâm thả ngay dưới thẻ la bàn.
  const the = await p.evaluate(() => { const r = document.querySelector('.lb-the').getBoundingClientRect(); return { x: r.left + 40, y: r.bottom - 10 }; });
  const tam = await p.evaluate(() => { const r = document.querySelector('.lb-tam-vung').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.mouse.move(tam.x, tam.y);
  await p.mouse.down();
  for (let i = 1; i <= 10; i++) await p.mouse.move(tam.x + ((the.x - tam.x) * i) / 10, tam.y + ((the.y - tam.y) * i) / 10);
  await p.mouse.up();
  await buoc('thả tâm dưới thẻ');
  await p.evaluate(() => window.__tianliyan.map.rotateTo(120, { duration: 200 }));
  await buoc('xoay bản đồ 120°');
  await p.evaluate(() => window.__tianliyan.map.rotateTo(0, { duration: 0 }));
  await p.waitForTimeout(300);
  if (w === 375 && h === 700) {
    await choBanDoXong(p).catch(() => {});
    await p.screenshot({ path: 'docs/anh/la-ban-375-chi-tiet.png' });
  }
  await ctx.close();
}
await b.close();
tat();
console.log(loi ? `\n${loi} LỖI` : '\nĐẠT HẾT');
process.exit(loi ? 1 : 0);
