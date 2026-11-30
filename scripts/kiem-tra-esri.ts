// Kiểm tra trong CI: khóa Esri + đúng đoạn mã app dùng để lấy URL ô ảnh (src/lop/ve-tinh.ts).
// Chạy: VITE_ESRI_API_KEY=... node scripts/kiem-tra-esri.ts
// Không in khóa; chỉ in tên máy chủ và mã trạng thái. Thoát mã 1 nếu không lấy được ảnh Esri
// (trong CI bước này để continue-on-error: chỉ cảnh báo, app vẫn triển khai và tự dùng EOX).
import { layCauHinhVeTinh } from '../src/lop/ve-tinh.ts';

const REFERER = 'https://hnim1210-hub.github.io/';
const fetchGoc = globalThis.fetch;
// Khóa giới hạn theo referrer: giả lập trình duyệt mở từ GitHub Pages.
globalThis.fetch = (input, init) =>
  fetchGoc(input, { ...init, headers: { ...(init?.headers ?? {}), Referer: REFERER } });

const ch = await layCauHinhVeTinh(process.env.VITE_ESRI_API_KEY);
if (ch.nguon !== 'esri') {
  console.log(`::warning::Esri không dùng được, app sẽ dùng EOX. Lý do: ${ch.lyDoDuPhong}`);
  process.exit(1);
}
const mau = ch.tiles[0];
const url = mau.replace('{z}', '3').replace('{y}', '3').replace('{x}', '6');
const r = await fetch(url);
const host = new URL(mau).host;
const mauAn = mau.replace(/token=[^&]+/, 'token=***');
console.log(`Mẫu URL: ${mauAn}`);
console.log(`Ô thử: ${r.status} ${r.headers.get('content-type')} (host ${host}, tileSize ${ch.tileSize}, maxzoom ${ch.maxzoom})`);
if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) {
  console.log(`::warning::Ô ảnh Esri thử bị lỗi (${r.status}) – app sẽ tự chuyển EOX khi gặp lỗi.`);
  process.exit(1);
}
