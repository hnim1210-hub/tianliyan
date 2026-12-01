// Kiểm chạm 3D (P4 – vòng 4, cách đơn giản hoá): đo ĐÚNG điểm MapLibre chiếu ra tại chỗ chạm (không đoán "viền núi", không dời điểm).
//  1. Chạm lên đỉnh Fansipan (mặt đỉnh nhìn thấy, 6–10 điểm ảnh dưới chóp) ở 3D ×3, nghiêng 60/70/80°, 4 hướng nhìn: ra đúng số
//     (≈ 3 100 m) + dòng nhắc "Đo chính xác nhất ở chế độ 2D". Chạm đúng điểm ảnh của CHÓP (nằm trên đường viền) chỉ in thông tin:
//     tia nhìn qua điểm ảnh đó có thể lướt qua đỉnh nên MapLibre trả mặt đất phía sau – đó là lý do có dòng nhắc 2D.
//  2. Chân trời ở đồng bằng (ĐBSCL), nghiêng 80/85°: quét từ trời xuống đất — mỗi cú chạm hoặc báo trời, hoặc báo "quá xa để đo chính xác"
//     (KHÔNG số, KHÔNG dấu), hoặc đọc đúng chỗ chạm (chiếu ngược ≤ 25 px).
//  3. Danh sách kết quả ở 375 px: có đệm, không tràn, ghi nguồn hiện.
// Chạy: npm run build && node scripts/kiem-cham-3d.mjs   (cần mạng để tải ô DEM)
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (ten, dat, ct = '') => {
  if (!dat) loi++;
  console.log(dat ? 'ĐẠT' : 'LỖI', ten, ct);
};
const doiSo = (p) =>
  p
    .waitForFunction(() => { const o = document.querySelector('.tk-cao-do'); return o && !o.hidden && !/Đang đọc/.test(o.innerText); }, null, { timeout: 30_000 })
    .catch(() => {})
    .then(() => p.waitForTimeout(250));
const xoaCu = (p) => p.evaluate(() => { const o = document.querySelector('.tk-cao-do'); if (o) { delete o.dataset.lng; delete o.dataset.lat; o.hidden = true; } });
// Chỗ chạm bị ô giao diện (ghi nguồn, nút…) che thì cú chạm không tới bản đồ: bỏ qua (không phải lỗi chọn điểm).
const biChe = (p, x, y) => p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName !== 'CANVAS', [x, y]);

// ── 1. Đỉnh Fansipan ──
{
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.goto(GOC + '#13/22.3031/103.7753/0/60');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 3 }));
  await p.waitForTimeout(2500);
  for (const pitch of [60, 70, 80]) {
    for (const br of [0, 90, 180, 270]) {
      await p.evaluate(([pitch, br]) => window.__tianliyan.map.jumpTo({ zoom: 13, center: [103.7753, 22.3031], bearing: br, pitch }), [pitch, br]);
      await choBanDoXong(p);
      await p.waitForTimeout(1200);
      const pr = await p.evaluate(() => window.__tianliyan.map.project([103.77528, 22.30306]));
      for (const dy of [0, 3, 6, 10]) {
        await xoaCu(p);
        await p.mouse.click(pr.x, pr.y + dy);
        await doiSo(p);
        const t = (await p.locator('.tk-cao-do').innerText()).replace(/\s+/g, ' ');
        const so = Number((t.match(/(\d[\d ]*) m/)?.[1] ?? '').replace(/\s/g, ''));
        const dat = so >= 3070 && so <= 3110 && /Đo chính xác nhất ở chế độ 2D/.test(t) && !/viền núi|chân núi|Nghiêng quá nhiều/.test(t);
        if (dy < 6) console.log(`(thông tin) đỉnh ×3 nghiêng ${pitch}° hướng ${br}° chạm đúng chóp (0,+${dy}) → ${so || t.slice(0, 60)}`);
        else kiem(`đỉnh ×3 nghiêng ${pitch}° hướng ${br}° chạm (0,+${dy}) → ${so} m + dòng nhắc 2D`, dat, dat ? '' : t.slice(0, 160));
      }
    }
  }
  // Vùng nhìn thấy rõ núi ở nửa trên màn hình, ×3 nghiêng 70°: PHẢI cho số (+ dòng nhắc), không bị chặn "quá xa"
  await p.evaluate(() => window.__tianliyan.map.jumpTo({ zoom: 13, center: [103.7753, 22.3031], bearing: 0, pitch: 70 }));
  await choBanDoXong(p);
  await p.waitForTimeout(1200);
  for (const f of [0.25, 0.3, 0.4, 0.5, 0.65]) {
    await xoaCu(p);
    await p.mouse.click(640, Math.round(800 * f));
    await doiSo(p);
    const t = (await p.locator('.tk-cao-do').innerText()).replace(/\s+/g, ' ');
    kiem(`×3 nghiêng 70°: chạm ở ${Math.round(f * 100)}% chiều cao màn hình vẫn ra số + dòng nhắc 2D (không bị "quá xa")`, /\d m/.test(t) && !/quá xa/.test(t) && /Đo chính xác nhất ở chế độ 2D/.test(t), t.slice(0, 120));
  }
  await p.close();
}

// ── 2. Chân trời ở đồng bằng ──
{
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.goto(GOC + '#10/10.0/105.5/0/60');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ cheDo: '3d', phongDai: 1.5 }));
  await p.waitForTimeout(2000);
  for (const pitch of [80, 85]) {
    await p.evaluate((pitch) => window.__tianliyan.map.jumpTo({ zoom: 10, center: [105.5, 10.0], bearing: 0, pitch }), pitch);
    await choBanDoXong(p);
    await p.waitForTimeout(1500);
    const kq = { troi: 0, quaXa: 0, doc: 0, sai: [] };
    for (const y of [10, 60, 120, 180, 230, 260, 280, 300, 330, 380, 450, 550, 650, 750]) {
      if (await biChe(p, 640, y)) { kq.che = (kq.che ?? 0) + 1; continue; }
      await xoaCu(p);
      await p.mouse.click(640, y);
      await doiSo(p);
      const r = await p.evaluate(([x, y]) => {
        const o = document.querySelector('.tk-cao-do');
        const m = window.__tianliyan.map;
        const t = o?.innerText.replace(/\s+/g, ' ') ?? '';
        const out = { t, coSo: !!o?.dataset.lng, dau: document.querySelectorAll('.tk-dau').length };
        if (o?.dataset.lng) { const q = m.project([Number(o.dataset.lng), Number(o.dataset.lat)]); out.rep = Math.hypot(q.x - x, q.y - y); }
        return out;
      }, [640, y]);
      if (/bầu trời/.test(r.t)) { kq.troi++; if (r.coSo || r.dau) kq.sai.push(`trời y=${y} vẫn có số/dấu`); }
      else if (/quá xa để đo chính xác/.test(r.t)) { kq.quaXa++; if (r.coSo || r.dau) kq.sai.push(`quá xa y=${y} vẫn có số/dấu`); }
      else if (r.coSo && r.rep <= 25) kq.doc++;
      else kq.sai.push(`y=${y}: ${JSON.stringify({ rep: r.rep, t: r.t.slice(0, 100) })}`);
    }
    kiem(`đồng bằng nghiêng ${pitch}°: mỗi cú chạm hoặc báo trời, hoặc "quá xa để đo chính xác" (không số, không dấu), hoặc đọc đúng chỗ chạm`, kq.sai.length === 0 && kq.troi > 0 && kq.quaXa > 0, JSON.stringify(kq));
  }
  await p.close();
}
await b.close();

// ── 3. 375 px: tên dài trong danh sách có đệm, không tràn; ghi nguồn hiện sau khi tìm ──
const dt = await (await import('playwright')).chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const m = await dt.newPage({ viewport: { width: 375, height: 700 } });
await m.route('https://nominatim.openstreetmap.org/**', (rt) =>
  rt.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([
      { lat: '11.94', lon: '108.43', type: 'city', display_name: 'Thành phố Đà Lạt, Phường Xuân Trường - Đà Lạt, Tỉnh Lâm Đồng, Việt Nam xa xôi đến mức dài hơn cả bề rộng màn hình' },
      { lat: '11.9', lon: '108.4', type: 'x', display_name: 'Đà Lạt, Lâm Đồng' },
    ]),
  }),
);
await m.goto(GOC + '#10/16/106/0/0');
await m.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
await m.locator('.tk-o').fill('da lat');
await m.locator('.tk-o').press('Enter');
await m.waitForSelector('.tk-muc');
const kt = await m.evaluate(() => {
  const muc = document.querySelector('.tk-muc');
  const cs = getComputedStyle(muc);
  const r = muc.getBoundingClientRect();
  return { padTrai: cs.paddingLeft, padPhai: cs.paddingRight, phai: Math.round(r.right), rong: innerWidth, tran: document.documentElement.scrollWidth > innerWidth, scrollNgang: muc.scrollWidth > muc.clientWidth, nguon: !document.querySelector('.tk-nguon').hidden };
});
kiem('375 px danh sách', kt.padTrai !== '0px' && kt.padPhai !== '0px' && !kt.tran && !kt.scrollNgang && kt.nguon, JSON.stringify(kt));
await dt.close();
console.log('TONG LOI', loi);
tat();
process.exit(loi ? 1 : 0);
