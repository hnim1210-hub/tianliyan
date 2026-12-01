// Kiểm bố cục (B9): ở 7 bề rộng 375–1280 px, bật vệ tinh, ghi nguồn đóng và mở → không phần tử nào chồng nhau,
// không ra ngoài màn, không tràn ngang, link ghi nguồn cao ≥ 44 px. Chạy: npm run build && node scripts/kiem-bo-cuc.mjs
import { GOC, batMayChu, moTrinhDuyet } from './chung.mjs';
const tat = await batMayChu(); const b = await moTrinhDuyet();
let loiTong = 0;
for (const [w, h] of [[375, 700], [641, 800], [800, 1280], [920, 1280], [1024, 768], [1100, 800], [1280, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(GOC + '#12.5/22.3031/103.7753/0/45');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
  await p.click('[data-id=veTinh]'); await p.waitForTimeout(2000);
  for (const trangThai of ['dong', 'mo']) {
    await p.evaluate((mo) => { const a = document.querySelector('.maplibregl-ctrl-attrib'); a.classList.toggle('maplibregl-compact-show', mo); if (mo) a.setAttribute('open', ''); else a.removeAttribute('open'); }, trangThai === 'mo');
    await p.waitForTimeout(200);
    const kq = await p.evaluate(() => {
      const chon = { 'ghi-nguon': '.maplibregl-ctrl-attrib', 'thuoc': '.maplibregl-ctrl-scale', 'ma-commit': '#phien-ban', 'thong-bao': '#thong-bao', 'thanh-cong-cu': '#thanh-cong-cu', 'nut-zoom': '.maplibregl-ctrl-group', 'ghi-chu': '.ghi-chu-du-lieu' };
      const r = {}; for (const [k, s] of Object.entries(chon)) { const e = document.querySelector(s); if (e && e.offsetParent !== null && !e.hidden) r[k] = e.getBoundingClientRect(); }
      const cham = []; const ks = Object.keys(r);
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = r[ks[i]], c = r[ks[j]];
        const x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
        if (x > 0 && y > 0) cham.push(`${ks[i]}×${ks[j]} ${Math.round(x)}x${Math.round(y)}`); }
      const link = [...document.querySelectorAll('.maplibregl-ctrl-attrib-inner a')].filter(a => a.offsetParent).map(a => Math.round(a.getBoundingClientRect().height));
      const ngoai = Object.entries(r).filter(([, v]) => v.left < 0 || v.right > innerWidth + 0.5 || v.bottom > innerHeight + 0.5).map(([k]) => k);
      return { cham, link, ngoai, tran: document.documentElement.scrollWidth > innerWidth, thongBao: !!r['thong-bao'] };
    });
    const loi = kq.cham.length + kq.ngoai.length + (kq.tran ? 1 : 0) + kq.link.filter(x => x < 44).length;
    loiTong += loi;
    console.log(`${w}x${h} ghi nguồn ${trangThai}: ${loi ? 'LỖI' : 'ok'} chồng=[${kq.cham}] ngoài màn=[${kq.ngoai}] tràn=${kq.tran} link cao=[${kq.link}] thông báo hiện=${kq.thongBao}`);

  }
  await p.close();
}
console.log('TONG LOI', loiTong);
await b.close(); tat();
process.exit(loiTong ? 1 : 0);
