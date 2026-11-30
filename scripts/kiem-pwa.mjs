// Kiểm PWA (N3): chỉ xoá bộ đệm của mình, lưu sẵn khung giao diện từ lần cài đầu, chỉ lưu đúng danh sách tệp giao diện.
// Chạy: npm run build && node scripts/kiem-pwa.mjs
import { GOC, batMayChu, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
const ctx = await b.newContext();
const p = await ctx.newPage();
let loi = 0;
const kiem = (ten, dat) => { console.log(`${dat ? 'ĐẠT' : 'LỖI'} ${ten}`); if (!dat) loi++; };

// Giả lập: dự án khác cùng tên miền *.github.io có bộ đệm riêng; app có một bộ đệm bản cũ.
await p.goto(GOC + 'manifest.webmanifest');
await p.evaluate(async () => {
  await (await caches.open('du-an-khac-v1')).put('/du-an-khac/a.txt', new Response('x'));
  await (await caches.open('tianliyan-ban-cu')).put('/tianliyan/cu.txt', new Response('x'));
});

// Lần mở đầu tiên: chờ service worker cài xong và nắm quyền.
await p.goto(GOC + '#12.5/22.3031/103.7753/0/45');
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
await p.evaluate(() => navigator.serviceWorker.ready);
await p.waitForTimeout(1500);
const boDem = await p.evaluate(async () => {
  const ks = await caches.keys();
  const cua = ks.filter((k) => k.startsWith('tianliyan-'));
  const tep = cua.length ? (await (await caches.open(cua[0])).keys()).map((r) => new URL(r.url).pathname) : [];
  return { ks, tep };
});
console.log('bộ đệm:', JSON.stringify(boDem.ks));
console.log('tệp đã lưu:', JSON.stringify(boDem.tep));
kiem('không xoá bộ đệm của dự án khác (du-an-khac-v1 còn)', boDem.ks.includes('du-an-khac-v1'));
kiem('xoá bộ đệm cũ của chính app (tianliyan-ban-cu mất)', !boDem.ks.includes('tianliyan-ban-cu'));
kiem('chỉ còn 1 bộ đệm tianliyan-', boDem.ks.filter((k) => k.startsWith('tianliyan-')).length === 1);
kiem('lưu sẵn trang chính + JS + CSS + manifest ngay lần cài đầu',
  boDem.tep.includes('/tianliyan/') && boDem.tep.some((t) => t.endsWith('.js')) && boDem.tep.some((t) => t.endsWith('.css')) && boDem.tep.includes('/tianliyan/manifest.webmanifest'));
kiem('không lưu ô bản đồ / tệp ngoài danh sách', boDem.tep.every((t) => t.startsWith('/tianliyan/')) && !boDem.tep.some((t) => /tiles|\.pbf|\.webp|\.jpg/.test(t)));

// Mất mạng ngay sau lần cài đầu (chưa tải lại lần nào) → vẫn mở được khung giao diện.
await ctx.setOffline(true);
// Qua about:blank trước: goto chỉ đổi #hash sẽ không tải lại trang (phép thử sẽ vô nghĩa).
await p.goto('about:blank');
await p.goto(GOC + '#11/11.9404/108.4583').catch(() => {}); // không mở được → đếm 0 nút → LỖI
await p.waitForTimeout(2000);
const soNut = await p.evaluate(() => document.querySelectorAll('#thanh-cong-cu .nut').length);
kiem(`mất mạng ngay sau lần cài đầu: giao diện vẫn mở (số nút = ${soNut})`, soNut > 0);
await ctx.setOffline(false);

// Máy chủ trả lỗi HTTP 500 cho MỌI tệp → service worker phải dùng bản đã lưu.
// (Không dùng ctx.route được: Playwright không chặn yêu cầu do service worker gửi.) Tắt vite preview, thay bằng máy chủ lỗi.
tat();
const { createServer } = await import('node:http');
const mayLoi = createServer((_, res) => { res.statusCode = 500; res.end('loi may chu'); });
// Chờ vite preview nhả cổng 4173 (tối đa ~10 s); vite preview chạy sẵn từ trước (không do script bật) thì báo lỗi.
for (let i = 0; ; i++) {
  const ok = await new Promise((r) => { mayLoi.once('error', () => r(false)); mayLoi.listen(4173, () => r(true)); });
  if (ok) break;
  if (i > 40) throw new Error('Cổng 4173 vẫn bận: hãy tắt vite preview đang chạy rồi chạy lại');
  await new Promise((r) => setTimeout(r, 250));
}
// Qua about:blank trước: goto chỉ đổi #hash sẽ không tải lại trang (phép thử sẽ vô nghĩa).
await p.goto('about:blank');
await p.goto(GOC + '#11/11.9404/108.4583').catch(() => {}); // không mở được → đếm 0 nút → LỖI
await p.waitForTimeout(2000);
const soNut500 = await p.evaluate(() => document.querySelectorAll('#thanh-cong-cu .nut').length);
kiem(`máy chủ trả 500: giao diện vẫn mở từ bản đã lưu (số nút = ${soNut500})`, soNut500 > 0);
mayLoi.close();

await b.close();
console.log(loi ? `TỔNG LỖI ${loi}` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
