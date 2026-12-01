// Kiểm FABDEM chạy thật trong app (cần `npm run build` trước):
//  - ô DEM trong vùng phủ tải từ R2, ngoài vùng tải Mapterhorn;
//  - cao độ khi chạm (docCaoDo) lấy theo FABDEM ở Việt Nam;
//  - ghi nguồn FABDEM chỉ hiện khi khung nhìn có ô FABDEM.
// Chạy:  node scripts/kiem-fabdem.mjs
//        DU_LIEU_FABDEM=<thư mục chứa fabdem-v1-2/> node scripts/kiem-fabdem.mjs   (giả R2 bằng ô trên máy)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { batMayChu, choBanDoXong, GOC, moTrinhDuyet } from './chung.mjs';

const R2 = 'https://pub-87543be5f7af48bcadf8eae3110bb974.r2.dev/';
const DIEM = [
  // [tên, lng, lat, zoom]
  ['Rừng Tam Đảo (sườn)', 105.62, 21.48, 12],
  ['Nội đô Hà Nội', 105.835, 21.025, 12],
  ['Ven biển Sơn Trà', 108.27, 16.11, 12],
  ['Biên giới Lào Cai', 103.97, 22.5, 12],
  ['Đảo Bạch Long Vĩ', 107.725, 20.135, 12],
  ['Đảo Thổ Chu', 103.47, 9.30, 12],
  ['Fansipan', 103.77528, 22.30306, 12],
  ['Bangkok (ngoài vùng)', 100.5, 13.75, 12],
];

const tatMayChu = await batMayChu();
const trinhDuyet = await moTrinhDuyet();
const ctx = await trinhDuyet.newContext({ viewport: { width: 1280, height: 800 } });
if (process.env.DU_LIEU_FABDEM) {
  await ctx.route(`${R2}**`, async (route) => {
    const p = path.join(process.env.DU_LIEU_FABDEM, new URL(route.request().url()).pathname);
    try {
      const body = await readFile(p);
      await route.fulfill({
        body,
        headers: { 'access-control-allow-origin': '*', 'content-type': p.endsWith('.json') ? 'application/json' : 'image/webp' },
      });
    } catch {
      await route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' });
    }
  });
}
const yeuCau = [];
ctx.on('request', (r) => {
  const u = r.url();
  if (u.startsWith(R2) || u.includes('tiles.mapterhorn.com')) yeuCau.push(u);
});

const page = await ctx.newPage();
let loi = 0;
const ket = (dat, mo_ta) => {
  console.log(`${dat ? 'ĐẠT ' : 'LỖI '} ${mo_ta}`);
  if (!dat) loi++;
};

for (const [ten, lng, lat, z] of DIEM) {
  yeuCau.length = 0;
  await page.goto(`${GOC}#${z}/${lat}/${lng}`);
  await choBanDoXong(page);
  await page.waitForTimeout(500); // moveend → cập nhật ghi nguồn
  const kq = await page.evaluate(
    async ([lng, lat]) => {
      const t = window.__tianliyan;
      const c = await t.docCaoDo(lng, lat);
      const ghiNguon = document.querySelector('.maplibregl-ctrl-attrib-inner')?.textContent ?? '';
      return { caoDo: c?.caoDo ?? null, coFabdem: ghiNguon.includes('FABDEM') };
    },
    [lng, lat],
  );
  const r2 = yeuCau.filter((u) => u.startsWith(R2) && u.endsWith('.webp')).length;
  const mt = yeuCau.filter((u) => u.includes('tiles.mapterhorn.com')).length;
  console.log(`\n${ten}: cao độ ${kq.caoDo} m · ô R2 ${r2} · ô Mapterhorn ${mt} · ghi nguồn FABDEM: ${kq.coFabdem ? 'có' : 'không'}`);
  const ngoai = ten.includes('ngoài vùng');
  ket(ngoai ? r2 === 0 : r2 > 0, ngoai ? 'không tải ô FABDEM ngoài vùng' : 'có tải ô FABDEM');
  ket(kq.coFabdem === !ngoai, ngoai ? 'không ghi nguồn FABDEM' : 'có ghi nguồn FABDEM');
  if (ten === 'Fansipan') ket(kq.caoDo !== null && Math.abs(3143 - kq.caoDo) <= 50, `B8 Fansipan lệch ${kq.caoDo === null ? '?' : (3143 - kq.caoDo).toFixed(1)} m ≤ 50 m`);
}

await trinhDuyet.close();
tatMayChu();
console.log(loi ? `\n${loi} mục LỖI` : '\nTất cả ĐẠT');
process.exit(loi ? 1 : 0);
