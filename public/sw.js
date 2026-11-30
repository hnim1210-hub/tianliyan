// Service worker (N3, PWA): CHỈ lưu sẵn phần giao diện (trang, JS, CSS, biểu tượng) cùng tên miền.
// Ô bản đồ, cao độ, ảnh vệ tinh (tên miền khác) KHÔNG lưu: luôn tải mạng như bình thường.
// Cách lưu: "mạng trước" – có mạng thì luôn lấy bản mới nhất (không bị kẹt bản cũ sau khi triển khai),
// mất mạng mới dùng bản đã lưu. Ví dụ đời thường: hỏi thẳng tổng đài trước, không liên lạc được mới mở sổ tay.
const BO_DEM = 'tianliyan-giao-dien-v1';
/** Giữ tối đa chừng này mục (tệp JS/CSS mang mã băm đổi theo mỗi bản build: bỏ bớt mục cũ nhất). */
const TOI_DA = 40;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== BO_DEM).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const yc = e.request;
  if (yc.method !== 'GET' || new URL(yc.url).origin !== location.origin) return;
  e.respondWith(
    fetch(yc)
      .then((tl) => {
        if (tl.ok) {
          const ban = tl.clone();
          e.waitUntil(luu(yc, ban));
        }
        return tl;
      })
      .catch(() => caches.match(yc).then((c) => c ?? Response.error())),
  );
});

async function luu(yc, tl) {
  const c = await caches.open(BO_DEM);
  await c.put(yc, tl);
  const ks = await c.keys();
  for (const k of ks.slice(0, Math.max(0, ks.length - TOI_DA))) await c.delete(k);
}
