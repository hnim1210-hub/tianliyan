// Thử tự chuyển ảnh Esri → EOX (B11) bằng máy chủ Esri giả (Playwright chặn route), không cần khóa thật.
// Chạy: VITE_ESRI_API_KEY=khoa-gia npm run build && node scripts/thu-du-phong-esri.mjs
// (xong nhớ `npm run build` lại không có khóa giả).
// Ca A: mọi ô 404 → phải chuyển EOX. Ca B: mọi ô 200 → giữ Esri. Ca C: xen kẽ 404/200 → giữ Esri (lỗi không liên tiếp).
// Ca D: mọi ô 200 nhưng là JSON lỗi token (498) chứ không phải ảnh → phải chuyển EOX.
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

// Ảnh JPEG 1×1 hợp lệ.
const ANH = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=',
  'base64',
);
const CA = [
  { ten: 'A: mọi ô 404', loi: () => true, mongDoi: 'eox' },
  { ten: 'B: mọi ô 200', loi: () => false, mongDoi: 'esri' },
  { ten: 'C: xen kẽ 404/200', loi: (n) => n % 2 === 0, mongDoi: 'esri' },
  { ten: 'D: mọi ô 200 + JSON lỗi token', loi: () => 'json', mongDoi: 'eox' },
];

const tat = await batMayChu();
const b = await moTrinhDuyet();
let dat = true;
for (const ca of CA) {
  const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  let n = 0;
  await p.route('https://basemapstyles-api.arcgis.com/**', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        version: 8,
        sources: { anh: { type: 'raster', tiles: ['https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'] } },
      }),
    }),
  );
  await p.route('https://ibasemaps-api.arcgis.com/**', (r) => {
    const loi = ca.loi(++n);
    if (loi === 'json')
      return r.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ error: { code: 498, message: 'Invalid token.' } }),
      });
    return r.fulfill({
      status: loi ? 404 : 200,
      contentType: loi ? 'text/plain' : 'image/jpeg',
      headers: { 'access-control-allow-origin': '*' },
      body: loi ? 'not found' : ANH,
    });
  });
  await p.goto(GOC + '#12/22.3/103.77/0/0');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true }));
  await p.waitForTimeout(1000);
  await choBanDoXong(p);
  const nguon = await p.evaluate(() => window.__tianliyan.layTrangThai().nguonVeTinh);
  const ok = nguon === ca.mongDoi;
  dat &&= ok;
  console.log(`${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'} – ${ca.ten}: ${n} ô Esri, nguồn cuối = ${nguon} (mong đợi ${ca.mongDoi})`);
  await p.close();
}
await b.close();
tat();
process.exit(dat ? 0 : 1);
