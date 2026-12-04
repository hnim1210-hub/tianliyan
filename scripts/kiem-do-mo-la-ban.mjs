// Kiểm ĐỘ MỜ LA BÀN trên app thật (Q1, việc nhỏ 04/12): thanh trượt trong thẻ la bàn 20–100 % bước 5; chỉ mặt la bàn (nền quạt, viền,
// chữ sơn, vạch) mờ; ô sơn tô sáng, tia, tâm, tay nắm giữ rõ; số đọc không đổi; nhớ sau khi tải lại; vùng chạm ≥ 44 px.
// Chụp ảnh la bàn 30 % trên ảnh vệ tinh (2D 1280 và 375). Chạy: `node scripts/kiem-do-mo-la-ban.mjs`.
import { batMayChu, moTrinhDuyet, GOC, choBanDoXong } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (dk, ten) => { if (!dk) loi++; console.log(`${dk ? 'ĐẠT' : 'LỖI'}  ${ten}`); };

for (const [w, h] of [[1280, 800], [375, 812]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => kiem(false, `lỗi trang: ${e.message}`));
  await p.addInitScript(() => { if (!sessionStorage.getItem('da-xoa')) { localStorage.clear(); sessionStorage.setItem('da-xoa', '1'); } });
  await p.goto(GOC + '#15/22.3025/103.7765/0/0');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '2d', veTinh: true }));
  await p.click('[data-id=la-ban]');
  // Mở chi tiết thẻ la bàn nếu đang gọn (màn nhỏ mặc định gọn).
  if (await p.evaluate(() => document.querySelector('.lb-the').dataset.gon !== undefined)) await p.click('[data-id=la-ban-chi-tiet]');
  const truot = p.locator('[data-id=la-ban-do-mo]');
  const thongSo = await truot.evaluate((e) => ({ min: e.min, max: e.max, step: e.step, value: e.value }));
  kiem(thongSo.min === '20' && thongSo.max === '100' && thongSo.step === '5' && thongSo.value === '100', `${w}: thanh trượt 20–100 bước 5, mặc định 100 (${JSON.stringify(thongSo)})`);
  const hop = await p.locator('.lb-do-mo').boundingBox();
  const hopO = await truot.boundingBox();
  kiem(hop.height >= 44 && hopO.height >= 44, `${w}: vùng chạm thanh trượt ≥ 44 px (khung ${hop.height}, ô ${hopO.height})`);
  const soTruoc = await p.evaluate(() => JSON.stringify(window.__tianliyan.laBan.layKetQuaDoHuong?.() ?? null));
  await truot.fill('30');
  await p.waitForTimeout(300);
  const doMo = await p.evaluate(() => {
    const op = (s) => Number(getComputedStyle(document.querySelector(s)).opacity);
    return {
      quat: op('.lb-quat:not(.huong):not(.toa)'), chu: op('.lb-chu:not(.huong):not(.toa)'), vien: op('.lb-vien'), bac: op('.lb-bac'),
      quatSang: op('.lb-quat.huong'), chuSang: op('.lb-chu.huong'), tia: op('.lb-tia-huong'), tam: op('.lb-tam'), tay: op('.lb-tay-nam-hinh'),
      tiaToa: op('.lb-tia-toa'), vienToa: op('.lb-tia-toa-vien'),
      vienToaNet: getComputedStyle(document.querySelector('.lb-tia-toa-vien')).stroke,
      quangChu: getComputedStyle(document.querySelector('.lb-chu:not(.huong):not(.toa)')).stroke,
      so: document.querySelector('.lb-do-mo output').textContent,
      hangTruot: document.querySelector('.lb-do-mo').getBoundingClientRect().right,
      hangNut: Math.max(...[...document.querySelectorAll('.lb-dieu-khien > .nhom:not(.lb-do-mo)')].map((e) => e.getBoundingClientRect().right)),
      phaiThe: (() => { const t = document.querySelector('.lb-the'); const r = t.getBoundingClientRect(); return r.right - parseFloat(getComputedStyle(t).paddingRight); })(),
    };
  });
  kiem([doMo.quat, doMo.vien, doMo.bac].every((x) => Math.abs(x - 0.3) < 1e-6), `${w}: nền ô, viền, vạch bắc mờ đúng 30 % (${JSON.stringify(doMo)})`);
  kiem(Math.abs(doMo.chu - 0.6) < 1e-6 && doMo.quangChu !== 'none', `${w}: chữ sơn mờ chậm hơn nền (0,6 = max(√0,3, 0,6)) + có quầng sáng (${doMo.chu}, ${doMo.quangChu})`);
  kiem([doMo.quatSang, doMo.chuSang, doMo.tia, doMo.tam, doMo.tay, doMo.tiaToa, doMo.vienToa].every((x) => x === 1), `${w}: ô sơn tô sáng, tia hướng, tia tọa (+ viền sáng), tâm, tay nắm giữ rõ`);
  kiem(doMo.vienToaNet !== 'none', `${w}: tia tọa có viền sáng (${doMo.vienToaNet})`);
  kiem(Math.abs(doMo.hangTruot - doMo.phaiThe) <= 1, `${w}: hàng thanh trượt kéo tới mép phải thẻ (${doMo.hangTruot} / ${doMo.phaiThe})`);
  kiem(doMo.so === '30 %', `${w}: hiện số % (${doMo.so})`);
  const soSau = await p.evaluate(() => JSON.stringify(window.__tianliyan.laBan.layKetQuaDoHuong?.() ?? null));
  kiem(soTruoc === soSau, `${w}: số đọc không đổi khi đổi độ mờ`);
  await choBanDoXong(p).catch(() => {});
  await p.waitForTimeout(1500);
  if (w === 1280) await p.screenshot({ path: 'docs/anh/la-ban-do-mo-30-ve-tinh.png' });
  else await p.screenshot({ path: 'docs/anh/la-ban-do-mo-30-375.png' });
  // 3D cũng áp dụng.
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d' }));
  await p.waitForTimeout(1200);
  kiem(await p.evaluate(() => Math.abs(Number(getComputedStyle(document.querySelector('.lb-vien')).opacity) - 0.3) < 1e-6), `${w}: 3D vẫn mờ 30 %`);
  // Giới hạn: bàn phím kéo quá thấp/quá cao vẫn trong 20–100.
  await truot.focus();
  for (let i = 0; i < 30; i++) await p.keyboard.press('ArrowLeft');
  kiem(await p.evaluate(() => window.__tianliyan.layTrangThai().doMoLaBan) === 20, `${w}: không xuống dưới 20 %`);
  await truot.fill('30');
  // Tải lại trang: nhớ 30 %.
  await p.waitForTimeout(800);
  await p.reload();
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 120000 });
  kiem(await p.evaluate(() => window.__tianliyan.layTrangThai().doMoLaBan) === 30, `${w}: tải lại trang vẫn nhớ 30 %`);
  await ctx.close();
}
await b.close();
tat();
console.log(loi ? `${loi} LỖI` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
