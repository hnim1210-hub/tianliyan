// Kiểm PWA (N3). Dùng máy chủ thử riêng (phục vụ dist/ ở cổng 4173) để giả lập: bình thường, lỗi 500, trang chính bản
// mới (trỏ tới JS chưa có trong bộ đệm), nội dung treo giữa chừng.
// Chạy: npm run build && node scripts/kiem-pwa.mjs   (tắt vite preview đang chạy ở cổng 4173 trước)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { GOC, moTrinhDuyet } from './chung.mjs';

const KIEU = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
let cheDo = 'binh-thuong'; // binh-thuong | loi-500 | html-moi | treo-body
const mayChu = createServer(async (yc, tl) => {
  const duong = decodeURIComponent(new URL(yc.url, 'http://x').pathname);
  if (!duong.startsWith('/tianliyan/')) { tl.statusCode = 404; return tl.end(); }
  if (cheDo === 'loi-500') { tl.statusCode = 500; return tl.end('loi may chu'); }
  let tep = duong.slice('/tianliyan/'.length) || 'index.html';
  if (cheDo === 'html-moi' && tep.startsWith('assets/ban-moi-')) tep = 'assets/' + tep.slice('assets/ban-moi-'.length);
  let noiDung;
  try { noiDung = await readFile(join('dist', tep)); } catch { tl.statusCode = 404; return tl.end(); }
  tl.setHeader('content-type', KIEU[extname(tep)] ?? 'application/octet-stream');
  if (tep === 'index.html' && cheDo === 'html-moi')
    // "Bản mới" trên máy chủ: trang chính trỏ tới JS/CSS tên khác (service worker cũ chưa từng lưu).
    noiDung = Buffer.from(noiDung.toString().replaceAll('/tianliyan/assets/', '/tianliyan/assets/ban-moi-'));
  if (tep === 'index.html' && cheDo === 'treo-body') { tl.write(noiDung.subarray(0, 50)); return; } // treo mãi
  tl.end(noiDung);
});
await new Promise((r, loi) => { mayChu.once('error', loi); mayChu.listen(4173, r); });

const b = await moTrinhDuyet();
const ctx = await b.newContext();
const p = await ctx.newPage();
let loi = 0;
const kiem = (ten, dat) => { console.log(`${dat ? 'ĐẠT' : 'LỖI'} ${ten}`); if (!dat) loi++; };
// Có hạn chờ: trang treo (service worker lỗi) thì đếm 0 nút → LỖI, không làm script treo theo.
const soNut = () => Promise.race([
  p.evaluate(() => document.querySelectorAll('#thanh-cong-cu .nut').length).catch(() => 0),
  new Promise((r) => setTimeout(() => r(0), 5000)),
]);
// Qua about:blank trước: goto chỉ đổi #hash sẽ không tải lại trang (phép thử sẽ vô nghĩa).
const moLai = async (url = GOC + '#11/11.9404/108.4583', cho = 2500) => {
  await p.goto('about:blank');
  await p.goto(url, { timeout: 20_000 }).catch(() => {});
  await p.waitForTimeout(cho);
};
const tepDaLuu = () => Promise.race([new Promise((r) => setTimeout(() => r({ ks: [], tep: [], trangLaHtml: false }), 5000)), p.evaluate(async () => {
  const ks = await caches.keys();
  const cua = ks.filter((k) => k.startsWith('tianliyan-'));
  const tep = cua.length ? (await (await caches.open(cua[0])).keys()).map((r) => new URL(r.url).pathname) : [];
  const trang = cua.length ? await (await (await caches.open(cua[0])).match(location.origin + '/tianliyan/'))?.text() : null;
  return { ks, tep, trangLaHtml: !!trang && trang.trimStart().startsWith('<!') };
}).catch(() => ({ ks: [], tep: [], trangLaHtml: false }))]);

// Giả lập: dự án khác cùng tên miền *.github.io có bộ đệm riêng; app có một bộ đệm bản cũ.
await p.goto(GOC + 'manifest.webmanifest');
await p.evaluate(async () => {
  await (await caches.open('du-an-khac-v1')).put('/du-an-khac/a.txt', new Response('x'));
  await (await caches.open('tianliyan-ban-cu')).put('/tianliyan/cu.txt', new Response('x'));
});

// 1. Lần mở đầu tiên: chờ service worker cài xong và nắm quyền.
await p.goto(GOC + '#12.5/22.3031/103.7753/0/45');
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
await p.evaluate(() => navigator.serviceWorker.ready);
await p.waitForTimeout(1500);
const bd = await tepDaLuu();
console.log('bộ đệm:', JSON.stringify(bd.ks));
console.log('tệp đã lưu:', JSON.stringify(bd.tep));
kiem('không xoá bộ đệm của dự án khác (du-an-khac-v1 còn)', bd.ks.includes('du-an-khac-v1'));
kiem('xoá bộ đệm cũ của chính app (tianliyan-ban-cu mất)', !bd.ks.includes('tianliyan-ban-cu'));
kiem('chỉ còn 1 bộ đệm tianliyan-, tên chỉ ký tự an toàn', bd.ks.filter((k) => /^tianliyan-/.test(k)).length === 1 && bd.ks.filter((k) => k.startsWith('tianliyan-')).every((k) => /^tianliyan-[0-9a-z-]+$/.test(k)));
kiem('lưu sẵn trang chính + JS + CSS + manifest ngay lần cài đầu',
  bd.tep.includes('/tianliyan/') && bd.tep.some((t) => t.endsWith('.js')) && bd.tep.some((t) => t.endsWith('.css')) && bd.tep.includes('/tianliyan/manifest.webmanifest'));
kiem('không lưu ô bản đồ / tệp ngoài danh sách', bd.tep.every((t) => t.startsWith('/tianliyan/')) && !bd.tep.some((t) => /tiles|\.pbf|\.webp|\.jpg/.test(t)));

// 2. Mất mạng ngay sau lần cài đầu (chưa tải lại lần nào) → vẫn mở được khung giao diện.
await ctx.setOffline(true);
await moLai();
kiem(`mất mạng ngay sau lần cài đầu: giao diện vẫn mở (số nút = ${await soNut()})`, (await soNut()) > 0);
await ctx.setOffline(false);

// 3. Mở thẳng manifest / biểu tượng dạng điều hướng, rồi mất mạng → trang chính vẫn là HTML của app (không bị ghi đè).
await moLai(GOC + 'manifest.webmanifest', 500);
await moLai(GOC + 'bieu-tuong.svg', 500);
await ctx.setOffline(true);
await moLai();
const bd3 = await tepDaLuu();
kiem(`mở thẳng manifest/svg rồi mất mạng: trang chính vẫn là app (số nút = ${await soNut()}, bộ đệm trang chính là HTML = ${bd3.trangLaHtml})`, (await soNut()) > 0 && bd3.trangLaHtml);
await ctx.setOffline(false);

// 4. Máy chủ đã lên "bản mới" (trang chính trỏ JS/CSS chưa có trong bộ đệm). Mở khi có mạng, rồi mất mạng
//    → vẫn mở được (bộ đệm giữ trang chính khớp JS/CSS cũ, không bị thay bằng HTML mới).
cheDo = 'html-moi';
await moLai();
kiem(`có mạng, máy chủ bản mới: app mở bằng bản mới (số nút = ${await soNut()})`, (await soNut()) > 0);
await ctx.setOffline(true);
await moLai();
kiem(`rồi mất mạng: vẫn mở được bằng bản đã lưu đồng bộ (số nút = ${await soNut()})`, (await soNut()) > 0);
await ctx.setOffline(false);

// 5. Máy chủ trả lỗi HTTP 500 cho mọi tệp → dùng bản đã lưu.
cheDo = 'loi-500';
await moLai();
kiem(`máy chủ trả 500: giao diện vẫn mở từ bản đã lưu (số nút = ${await soNut()})`, (await soNut()) > 0);

// 6. Trang chính gửi phần đầu rồi treo nội dung → hết hạn chờ (4 s, áp cho cả nội dung) thì dùng bản đã lưu.
cheDo = 'treo-body';
const t0 = Date.now();
await moLai(undefined, 0);
await p.waitForFunction(() => document.querySelectorAll('#thanh-cong-cu .nut').length > 0, null, { timeout: 15_000 }).catch(() => {});
const giay = ((Date.now() - t0) / 1000).toFixed(1);
kiem(`nội dung trang chính treo: sau ${giay} s giao diện mở từ bản đã lưu (số nút = ${await soNut()})`, (await soNut()) > 0);
cheDo = 'binh-thuong';

await b.close();
mayChu.closeAllConnections?.();
mayChu.close();
console.log(loi ? `TỔNG LỖI ${loi}` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
