// Service worker (N3, PWA) – BẢN MẪU: vite.config.ts (plugin taoServiceWorker) thay hai chỗ __…__ lúc build
// rồi xuất ra dist/sw.js. Không chạy ở bản dev.
//
// Nguyên tắc: mỗi bản build có MỘT bộ đệm riêng, chứa trọn bộ khung giao diện của đúng bản đó (trang chính + JS/CSS mang
// mã băm + tệp trong public/). Bộ đệm chỉ được ghi LÚC CÀI, không bao giờ ghi trong lúc chạy → trang chính trong bộ đệm
// luôn khớp với JS/CSS trong cùng bộ đệm (không có cảnh "HTML mới, JS cũ" làm hỏng chế độ không mạng).
// Ví dụ đời thường: mỗi phiên bản sách in kèm đủ phụ lục của chính nó; không bao giờ đóng trang bìa bản mới vào ruột bản cũ.
//
// Ô bản đồ, cao độ, ảnh vệ tinh và mọi yêu cầu ngoài danh sách đều KHÔNG đi qua đây.
const TIEN_TO = 'tianliyan-';
/** Tên bộ đệm đổi theo mỗi bản build; chỉ xoá bộ đệm có tiền tố tianliyan- (mọi dự án *.github.io dùng chung tên miền). */
const BO_DEM = TIEN_TO + '__PHIEN_BAN__';
/** Đường dẫn tương đối so với phạm vi (scope); '' là trang chính. */
const TEP_GIAO_DIEN = __TEP_GIAO_DIEN__;
/** Chờ mạng tối đa chừng này (cả phần đầu lẫn toàn bộ nội dung) rồi dùng bản đã lưu. */
const CHO_MANG_MS = 4000;

const PHAM_VI = new URL(self.registration.scope);
const TRANG_CHINH = new URL('', PHAM_VI).href;
const URL_GIAO_DIEN = new Set(TEP_GIAO_DIEN.map((t) => new URL(t, PHAM_VI).href));

/** Kiểu nội dung bắt buộc theo đuôi tệp (máy chủ trả trang lỗi HTML cho tệp JS/CSS → bỏ cài). */
const KIEU_THEO_DUOI = [
  [/\.m?js$/, 'javascript'],
  [/\.css$/, 'text/css'],
  [/\.svg$/, 'image/svg+xml'],
  [/\.png$/, 'image/png'],
];
/** Hạn chờ cho mỗi tệp tải lúc cài: mạng treo thì bỏ cài (worker cũ chạy tiếp), không treo mãi. */
const CHO_CAI_MS = 30000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const ban = await Promise.all(
        [...URL_GIAO_DIEN].map(async (url) => {
          const huy = new AbortController();
          const hen = setTimeout(() => huy.abort(), CHO_CAI_MS);
          try {
            const tl = await fetch(url, { cache: 'no-cache', signal: huy.signal });
            if (!tl.ok) throw new Error(`Không tải được ${url}: ${tl.status}`);
            const kieu = tl.headers.get('content-type') ?? '';
            const canCo = KIEU_THEO_DUOI.find(([duoi]) => duoi.test(new URL(url).pathname))?.[1];
            if (canCo && !kieu.includes(canCo)) throw new Error(`${url}: kiểu nội dung "${kieu}" không phải ${canCo}`);
            const noiDung = await tl.arrayBuffer(); // đọc hết nội dung dưới cùng hạn chờ
            return [url, new Response(noiDung, { status: tl.status, statusText: tl.statusText, headers: tl.headers })];
          } finally {
            clearTimeout(hen);
          }
        }),
      );
      // Trang chính phải là HTML và phải trỏ tới đúng các tệp JS/CSS của bản này. Máy chủ vừa lên bản khác giữa chừng
      // → bỏ cài (service worker cũ tiếp tục chạy với bộ đệm cũ, vẫn đồng bộ), lần mở sau sẽ cài lại.
      const tlTrang = ban.find(([url]) => url === TRANG_CHINH)[1];
      if (!(tlTrang.headers.get('content-type') ?? '').includes('text/html')) throw new Error('Trang chính không phải HTML');
      const html = await tlTrang.clone().text();
      const thieu = TEP_GIAO_DIEN.filter((t) => t.startsWith('assets/') && !t.endsWith('.mjs') && !html.includes(t));
      if (thieu.length) throw new Error(`Trang chính không khớp bản build (thiếu ${thieu.join(', ')})`);
      const c = await caches.open(BO_DEM);
      await Promise.all(ban.map(([url, tl]) => c.put(url, tl)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith(TIEN_TO) && k !== BO_DEM).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const yc = e.request;
  if (yc.method !== 'GET') return;
  const url = new URL(yc.url);
  url.hash = '';
  url.search = '';
  // Mở trang chính (kể cả có #vị trí, hay /index.html) → khóa trang chính. Mở thẳng tệp khác (manifest, biểu tượng…)
  // dạng điều hướng → khóa là chính tệp đó, không bao giờ lẫn với trang chính.
  const laTrangChinh = url.href === TRANG_CHINH || url.href === TRANG_CHINH + 'index.html';
  const khoa = laTrangChinh ? TRANG_CHINH : url.href;
  if (!URL_GIAO_DIEN.has(khoa)) return;
  e.respondWith(mangTruoc(yc.url, khoa));
});

/**
 * Lấy mạng trước, hạn chờ CHO_MANG_MS áp cho cả việc đọc hết nội dung (không chỉ phần đầu). Không ghi bộ đệm.
 * Lỗi HTTP / lỗi mạng / quá hạn → bản đã lưu; không có bản lưu thì mới chờ mạng không hạn.
 */
async function mangTruoc(url, khoa) {
  const huy = new AbortController();
  const hen = setTimeout(() => huy.abort(), CHO_MANG_MS);
  try {
    const tl = await fetch(url, { signal: huy.signal });
    const noiDung = await tl.arrayBuffer(); // vẫn dưới hạn chờ: nội dung treo thì bị huỷ
    const moi = new Response(noiDung, { status: tl.status, statusText: tl.statusText, headers: tl.headers });
    if (tl.ok) return moi;
    return (await caches.match(khoa, { cacheName: BO_DEM })) ?? moi;
  } catch {
    return (await caches.match(khoa, { cacheName: BO_DEM })) ?? fetch(url);
  } finally {
    clearTimeout(hen);
  }
}
