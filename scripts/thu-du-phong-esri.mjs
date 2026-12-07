// Thử tự chuyển ảnh Esri → EOX (B11) bằng máy chủ Esri giả (Playwright chặn route), không cần khóa thật.
// Chạy: VITE_ESRI_API_KEY=khoa-gia npm run build && node scripts/thu-du-phong-esri.mjs
// (xong nhớ `npm run build` lại không có khóa giả).
// Ca A: mọi ô 404 → phải chuyển EOX. Ca B: mọi ô 200 → giữ Esri. Ca C: xen kẽ 404/200 → giữ Esri (lỗi không liên tiếp).
// Ca D: mọi ô 200 nhưng là JSON lỗi token (498) chứ không phải ảnh → phải chuyển EOX.
// Ca E: mọi ô 403 → chuyển EOX. Mọi ca: nội dung app/MapLibre in ra console (chữ + đối tượng lỗi) không được chứa
// khóa (KHOA, phải trùng khóa giả lúc build) hay chuỗi "token=".
import { GOC, batMayChu, choBanDoXong, moTrinhDuyet } from './chung.mjs';

// Ảnh PNG 1×1 hợp lệ (giải mã được: từ 07/12/2026 chỉ ảnh giải mã được mới tính là thành công; ảnh JPEG cũ ở đây không giải mã được).
const ANH = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMIaHAAAAI0AREvWZCsAAAAAElFTkSuQmCC',
  'base64',
);
const CA = [
  { ten: 'A: mọi ô 404', loi: () => true, mongDoi: 'eox' },
  { ten: 'B: mọi ô 200', loi: () => false, mongDoi: 'esri' },
  { ten: 'C: xen kẽ 404/200', loi: (n) => n % 2 === 0, mongDoi: 'esri' },
  { ten: 'D: mọi ô 200 + JSON lỗi token', loi: () => 'json', mongDoi: 'eox' },
  { ten: 'E: mọi ô 403', loi: () => 403, mongDoi: 'eox' },
  { ten: 'F: xen kẽ 403/200', loi: (n) => (n % 2 === 0 ? 403 : false), mongDoi: 'esri' },
];
const KHOA = process.env.KHOA ?? 'khoa-gia';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let dat = true;
for (const ca of CA) {
  const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  let n = 0;
  const nhatKy = [];
  // Ghi đủ: chữ, URL tài nguyên kèm theo, và nội dung đối tượng lỗi (MapLibre in cả đối tượng AJAXError có .url).
  p.on('console', async (m) => {
    const doiTuong = await Promise.all(
      m.args().map((a) => a.evaluate((v) => (v instanceof Error ? `${v.message} ${v.url ?? ''}` : String(v))).catch(() => '')),
    );
    // Không tính m.location().url: đó là trình duyệt tự ghi URL tài nguyên tải lỗi (dòng "Failed to load resource"),
    // mã trang không chặn được; khóa vốn đã nằm trong file JS (an toàn nhờ giới hạn tên miền + quyền).
    nhatKy.push([m.text(), ...doiTuong].join(' | '));
  });
  p.on('pageerror', (e) => nhatKy.push(String(e)));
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
      status: loi === 403 ? 403 : loi ? 404 : 200,
      contentType: loi ? 'text/plain' : 'image/png',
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
  const lo = nhatKy.filter((t) => t.includes(KHOA) || t.includes('token='));
  const ok = nguon === ca.mongDoi && lo.length === 0;
  dat &&= ok;
  console.log(
    `${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'} – ${ca.ten}: ${n} ô Esri, nguồn cuối = ${nguon} (mong đợi ${ca.mongDoi}); ` +
      `console ${nhatKy.length} dòng, ${lo.length} dòng lộ khóa` + (lo.length ? `: ${lo[0].slice(0, 160)}` : ''),
  );
  await p.close();
}
await b.close();
tat();
process.exit(dat ? 0 : 1);
