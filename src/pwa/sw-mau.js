// Service worker (N3, PWA) – BẢN MẪU: vite.config.ts (plugin taoServiceWorker) thay hai chỗ __…__ lúc build
// rồi xuất ra dist/sw.js. Không chạy ở bản dev.
// Chỉ lưu sẵn KHUNG GIAO DIỆN (danh sách tệp cố định của bản build: trang, JS, CSS, biểu tượng). Ô bản đồ, cao độ,
// ảnh vệ tinh, mọi yêu cầu khác đều KHÔNG đi qua đây.
// Ví dụ đời thường: hỏi thẳng tổng đài trước (mạng), chờ quá lâu hoặc tổng đài báo lỗi mới mở sổ tay (bản đã lưu).
const TIEN_TO = 'tianliyan-';
/** Tên bộ đệm đổi theo mỗi bản build → bản mới cài thì xoá bản cũ CỦA MÌNH (tiền tố tianliyan-). */
const BO_DEM = TIEN_TO + '__PHIEN_BAN__';
/** Đường dẫn tương đối so với phạm vi (scope) của service worker; '' là trang chính. */
const TEP_GIAO_DIEN = __TEP_GIAO_DIEN__;
/** Chờ mạng tối đa chừng này rồi dùng bản đã lưu (mạng chập chờn trên núi). */
const CHO_MANG_MS = 4000;

const PHAM_VI = new URL(self.registration.scope);
const URL_GIAO_DIEN = new Set(TEP_GIAO_DIEN.map((t) => new URL(t, PHAM_VI).href));
const TRANG_CHINH = new URL('', PHAM_VI).href;

self.addEventListener('install', (e) => {
  // Cài lần đầu: lưu sẵn cả khung giao diện → mất mạng ngay từ lần mở sau vẫn vào được app.
  e.waitUntil(
    caches
      .open(BO_DEM)
      .then((c) => c.addAll([...URL_GIAO_DIEN]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  // Chỉ xoá bộ đệm cũ của chính app này. Mọi dự án *.github.io dùng chung tên miền (chung CacheStorage),
  // tuyệt đối không đụng bộ đệm không có tiền tố tianliyan-.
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
  // Mở trang trong phạm vi app (kể cả có #vị trí) → trang chính; tệp trong danh sách → chính nó; còn lại bỏ qua.
  const khoa = yc.mode === 'navigate' && url.href.startsWith(PHAM_VI.href) ? TRANG_CHINH : url.href;
  if (!URL_GIAO_DIEN.has(khoa)) return;
  e.respondWith(mangTruoc(yc, khoa));
});

async function mangTruoc(yc, khoa) {
  const c = await caches.open(BO_DEM);
  try {
    const tl = await Promise.race([
      fetch(yc),
      new Promise((_, loi) => setTimeout(() => loi(new Error('quá hạn chờ mạng')), CHO_MANG_MS)),
    ]);
    if (tl.ok) {
      await c.put(khoa, tl.clone());
      return tl;
    }
    // Lỗi HTTP (404, 500…): ưu tiên bản đã lưu, không có thì trả nguyên phản hồi lỗi.
    return (await c.match(khoa)) ?? tl;
  } catch (loi) {
    const daLuu = await c.match(khoa);
    if (daLuu) return daLuu;
    throw loi;
  }
}
