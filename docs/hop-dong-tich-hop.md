# Hợp đồng tích hợp Tianliyan (Cổng 0 – G0.5)

> Viết bởi P1 Nền tảng, 30/11/2026. Đây là "luật chơi chung" để P2 (Giao diện), P3 (Lớp dữ liệu),
> P4 (Tìm & đo) làm song song mà ít đụng nhau. Ví dụ đời thường: bản vẽ phân lô của một khu nhà –
> mỗi đội xây trên lô của mình, đường ống, điện nước nối vào các điểm chờ đã thống nhất.
>
> **Đổi hợp đồng** (thêm/sửa id nguồn, thứ tự lớp, API dưới đây) phải báo GM trước.

## 1. Khung kỹ thuật

| Mục | Giá trị |
|---|---|
| Thư viện | `maplibre-gl` 6.18.0, `maplibre-contour` 0.2.0 (khóa cứng, không dùng `^`) |
| Công cụ | Vite 8.3.8, TypeScript 7.0.2, Node 22; test bằng `node --test` (không cần thư viện test) |
| Lệnh | `npm run dev` (5173) · `npm run build` (kiểm kiểu + dựng) · `npm run preview` (4173) · `npm test` |
| Đo/chụp/kiểm | `npm run do-hieu-nang` · `node scripts/chup-anh.mjs` · `node scripts/chup-giao-dien.mjs` · `node scripts/kiem-bo-cuc.mjs` · `node scripts/kiem-nho-trang-thai.mjs` · `node scripts/kiem-pwa.mjs` · `node scripts/thu-du-phong-esri.mjs` (cần `npm run build` trước) |
| Triển khai | `.github/workflows/trien-khai.yml`: mọi lần push → test + build + kiểm tra khóa Esri (chỉ cảnh báo); `main` đổi → GitHub Pages |
| Đường dẫn gốc | `base: '/tianliyan/'` → `https://hnim1210-hub.github.io/tianliyan/` |
| Mã commit | Hằng `__MA_COMMIT__` (7 ký tự) gắn lúc build, hiện ở góc trái dưới |

**Quy ước import:** đường dẫn tương đối luôn có đuôi `.ts` (ví dụ `from '../cau-hinh/nguon.ts'`) để Node chạy
thẳng được file TypeScript trong test/script. Tên thư mục, file, biến viết tiếng Việt không dấu, gạch nối.

## 2. Cấu trúc thư mục và người phụ trách

```
src/
  main.ts                 khởi động app (P1; mảng khác chỉ thêm 1 dòng gọi hàm khởi tạo của mình)
  cau-hinh/nguon.ts       id nguồn, URL, ghi nguồn, THU_TU_LOP          — chung, sửa qua GM
  trang-thai/trang-thai.ts trạng thái giao diện dùng chung              — chung, sửa qua GM
  cao-do/                 nguồn DEM dùng chung + hàm đọc cao độ          — P1 (P4 chỉ dùng)
  ban-do/tao-ban-do.ts    tạo bản đồ, nối trạng thái → bản đồ            — P1
  lop/                    nguồn + lớp: đổ bóng, đồng mức, nước, vệ tinh  — P3
  giao-dien/              token.css, token.ts, giao-dien.css, thanh-cong-cu.ts, chi-bac.ts,
                          chu-de.ts (sáng/tối), nho-trang-thai.ts (nhớ trạng thái) — P2
public/                   manifest.webmanifest, biểu tượng (PWA, P2)
src/pwa/sw-mau.js         bản mẫu service worker; vite.config.ts điền danh sách tệp → dist/sw.js (P2)
  tim-kiem/               tìm địa điểm, cao độ tại điểm, định vị        — P4
scripts/                  đo hiệu năng, chụp ảnh, kiểm tra khóa Esri
docs/                     tài liệu, ảnh chụp (docs/anh/)
```

`src/giao-dien/thanh-cong-cu.ts` là thanh công cụ chính thức (P2, thay thanh tạm của P1); chỉ đổi trạng thái qua
`datTrangThai()`. Thứ tự khởi động trong `main.ts`: `khoiPhucTrangThai()` → `apDungGiaoDien()` → `taoBanDo()` →
`batDauNho()` → thêm `ChiBac` → `taoThanhCongCu()` (trạng thái đã nhớ phải nạp **trước** khi tạo bản đồ).

## 3. Nguồn dữ liệu (`src/cau-hinh/nguon.ts`)

| Id nguồn (`ID_NGUON`) | Loại | Dữ liệu | Ghi nguồn | Ghi chú |
|---|---|---|---|---|
| `dem-dia-hinh` | raster-dem | Mapterhorn terrarium `https://tiles.mapterhorn.com/{z}/{x}/{y}.webp`, ô 512 px, maxzoom 12 | © Mapterhorn · Copernicus GLO-30 | Dùng cho địa hình 3D |
| `dem-do-bong` | raster-dem | như trên | như trên | Tách nguồn cho đổ bóng (MapLibre khuyên không dùng chung một nguồn cho cả 3D và hillshade) |
| `dong-muc` | vector (sinh trong trình duyệt) | `maplibre-contour`, lớp `dong-muc`, thuộc tính `ele` (m), `level` (0 = đường con, 1 = đường cái) | như trên | **Thêm sau** khi ô DEM khung nhìn đầu đã tải (P3, `src/lop/ap-dung-lop.ts`). Ngưỡng: `nguongDongMuc()` trong `src/lop/nguong-dong-muc.ts`, theo `trangThai.khoangDongMuc` |
| `osm` | vector | OpenFreeMap `https://tiles.openfreemap.org/planet` (lược đồ OpenMapTiles: lớp `water`, `waterway`, `transportation`, `transportation_name`, `building`) | OpenFreeMap · © OpenStreetMap | Chữ: glyph OpenFreeMap, font `Noto Sans Regular` |
| `ve-tinh` | raster | Esri World Imagery (có khóa) **hoặc** EOX Sentinel-2 cloudless 2025 | Esri… / EOX… (đổi theo nguồn đang dùng) | Xem mục 6 |
| `ghi-nguon-fabdem` | geojson rỗng | – (chỉ mang dòng ghi nguồn FABDEM) | FABDEM V1-2 (CC BY-NC-SA 4.0) · Copernicus WorldDEM-30 © DLR… | P5, xem mục 5a |

**Không tải DEM hai lần:** cả 3 nguồn DEM đi qua giao thức `nguonDem.sharedDemProtocolUrl` của
`maplibre-contour` → mọi ô DEM nằm trong **một bộ đệm** (200 ô) chạy trong web worker. Hàm đọc cao độ cũng
lấy ô từ bộ đệm này.

**Hạn chế dữ liệu đã kiểm:**
- Mapterhorn ở Việt Nam chỉ có tới **z12** (z13 trả 404) → maxzoom 12 cho cả nước (~19 m/điểm ảnh ở z12, ô 512).
- Đỉnh Fansipan trong ô z12 cao nhất **3.109,5 m** (chính thức 3.143 m): DEM 30 m làm tù đỉnh nhọn.
- Esri style ghi maxzoom 23 nhưng phần lớn Việt Nam chỉ có ảnh tới ~z19 → app kẹp **19** (`ESRI.maxzoom`).
- EOX s2cloudless 2025: giấy phép **CC BY-NC-SA 4.0** (chỉ phi thương mại), độ nét ~10 m.

## 4. Thứ tự lớp (`THU_TU_LOP`, dưới → trên)

| # | Id lớp | Nguồn | Bật/tắt bằng trạng thái |
|---|---|---|---|
| 1 | `nen` | – (màu nền) | luôn bật |
| 2 | `ve-tinh` | `ve-tinh` | `veTinh` (lớp chỉ được thêm lần đầu bật vệ tinh) |
| 3 | `do-bong` | `dem-do-bong` | `doBong` |
| 4 | `duong` | `osm` / `transportation` | `duong` (P3) |
| 5 | `dong-muc-duong` | `dong-muc` (chỉ đường > 0 m) | `dongMuc` (lớp được thêm sau khi địa hình đầu tải) |
| 6 | `nuoc-duong` | `osm` / `waterway` | `nuoc` |
| 7 | `nuoc-vung` | `osm` / `water` | `nuoc` |
| 8 | `duong-cau` | `osm` / `transportation`, chỉ `brunnel = bridge` | `duong` (P3) |
| 9 | `khoi-nha` | `osm` / `building` (fill-extrusion, zoom ≥ 15) | `khoiNha` **và** `cheDo = '3d'` **và** `phongDai ≤ 1,5` (P3) |
| 10 | `duong-ten` | `osm` / `transportation_name` (zoom ≥ 14) | `duong` (P3) |
| 11 | `dong-muc-nhan` | `dong-muc` | `dongMuc` |
| 12 | `ghi-nguon-fabdem` | `ghi-nguon-fabdem` | không: tự bật khi khung nhìn có ô FABDEM (P5, GM duyệt 30/11/2026) |

Đường nằm **dưới** nước và đồng mức để không che hai lớp này; riêng **cầu** (`duong-cau`) nằm trên nước. Vùng nước nằm
**trên** đường đồng mức và tim sông, vẽ **đặc** cả khi bật vệ tinh (P3 vòng 2, 4): mặt nước phẳng nên đồng mức cắt ngang sông/đầm là nhiễu DEM; tim sông
rộng bị vùng sông che, suối nhỏ không có vùng vẫn hiện. Đồng mức ≤ 0 m không vẽ (nhiễu ở cửa sông, bờ biển). Nhãn đồng
mức: 3D nằm ngang theo màn hình (`text-rotation-alignment: viewport`, không lộn ngược), 2D chạy dọc theo đường. Đoạn đường và
sông suối đi ngầm (`brunnel = tunnel`) vẽ mờ. Lớp của P3 (`duong`, `duong-ten`, `khoi-nha`,
`dong-muc-*`, làm nhạt khi bật vệ tinh, đổi khoảng đồng mức) được áp trong `src/lop/ap-dung-lop.ts`
(`khoiTaoLop` lúc `load`, `apDungLop` mỗi khi trạng thái đổi), gọi từ `tao-ban-do.ts`.

Địa hình 3D không phải là lớp: `map.setTerrain({ source: 'dem-dia-hinh', exaggeration })` khi `cheDo = '3d'`.
Thêm lớp mới: chèn id vào đúng vị trí trong `THU_TU_LOP`, rồi `map.addLayer(lop, idLopNgayTren)` (xem hàm
`lopNgayTren` trong `src/ban-do/tao-ban-do.ts`).

## 5. Hàm đọc cao độ dùng chung (`src/cao-do/`)

```ts
import { docCaoDo } from './cao-do/nguon-dem.ts';

const kq = await docCaoDo(lng, lat);
// kq: { caoDo: number /* mét, 1 chữ số thập phân */, lng, lat, z /* = 12 */ } | null
```

- Đọc từ **ô DEM gốc ở maxzoom** (z12), nội suy song tuyến giữa 4 điểm ảnh gần nhất.
- **Không nhân độ phóng đại 3D** (hàm không nhận tham số phóng đại), chạy **cả ở 2D** (không cần `setTerrain`).
- Trả `null` khi: tọa độ không phải số, kinh độ ngoài [-180, 180], vĩ độ ngoài ±85,05°, hoặc không tải được ô.
- Ô đã có trong bộ đệm thì trả ngay; chưa có thì tải 1 ô (~150 KB).
- Phần tính toán thuần (`toaDoO`, `noiSuySongTuyen`, `toaDoHopLe`, `taoBoDocCaoDo`) ở `doc-cao-do.ts`, không phụ
  thuộc MapLibre, có test: `src/cao-do/doc-cao-do.test.ts` (dữ liệu thật quanh Fansipan trong `du-lieu-test/`).
- **Không dùng** `map.queryTerrainElevation()` để hiện số cao độ: hàm đó chỉ có ở 3D và đã nhân phóng đại.
- **P4 bọc bộ đọc chung để phân biệt lỗi** (`src/tim-kiem/cao-do-diem.ts`, `docChiTiet`): `docCaoDo` trả `null` cho cả "tọa độ ngoài lưới",
  "không tải được ô" và "điểm không có giá trị". Ô cao độ cần nói rõ lý do nên P4 gọi **`taoBoDocCaoDo` (cùng logic) với `nguonDem.getDemTile`**
  (cùng nguồn, cùng bộ đệm ô) và bắt lỗi tải ô: kết quả `ok` / `khong-co-du-lieu` / `loi-tai` / `ngoai-pham-vi`.
  **Ai đổi nguồn DEM (ví dụ P5 chuyển sang FABDEM cho Việt Nam) phải giữ nguyên các điều kiện:** (1) `nguonDem.getDemTile(z, x, y)` vẫn
  trả ô giải mã được (hoặc ném lỗi khi không tải được); (2) `DEM.maxzoom` trong `cau-hinh/nguon.ts` là mức zoom ô gốc để đọc; (3) `taoBoDocCaoDo`
  giữ chữ ký `(layO, maxzoom)`. Đổi một trong ba thì sửa `docChiTiet` cùng lúc (test: `src/tim-kiem/doc-moi-nhat.test.ts`, kịch bản:
  `scripts/kiem-cham-3d.mjs`, `scripts/kiem-dinh-vi.mjs`).

## 5a. Mặt đất trần FABDEM ở Việt Nam (P5, GM duyệt 30/11/2026)

- Ô FABDEM (terrarium, cùng định dạng Mapterhorn) ở R2: `FABDEM.goc` trong `src/cau-hinh/nguon.ts`
  (`…r2.dev/fabdem-v1-2-r2/{z}/{x}/{y}.webp`, z8–z12, danh mục ô `vung-phu.json`). Phạm vi: Việt Nam + lề 0,1°, Hoàng Sa, Trường Sa.
- **API không đổi:** `nguonDem`, `docCaoDo`, `taoBoDocCaoDo`, `DEM.url` giữ nguyên. Việc chọn nguồn nằm trong worker của
  `maplibre-contour`, được bọc lại (`src/cao-do/chon-nguon.ts`): URL ô Mapterhorn nào có trong `vung-phu.json` thì tải
  FABDEM thay; FABDEM lỗi → Mapterhorn. Mọi người dùng ô DEM (3D, đổ bóng, đồng mức, cao độ khi chạm) tự được FABDEM.
- Ghi nguồn: lớp rỗng `ghi-nguon-fabdem` (cuối `THU_TU_LOP`) bật/tắt theo khung nhìn (`src/cao-do/ghi-nguon-fabdem.ts`,
  gọi một dòng `ganGhiNguonFabdem(map)` trong `ban-do/tao-ban-do.ts`).
- Kiểm: `npm test` (`chon-nguon.test.ts`), `node scripts/kiem-fabdem.mjs` (cần build). Dữ liệu: `docs/mat-dat-tran.md`.

## 6. Ảnh vệ tinh và khóa Esri (`src/lop/ve-tinh.ts`)

1. Khóa: **secret** Actions `secrets.ESRI_API_KEY` → biến build `VITE_ESRI_API_KEY` (không ghi trong mã; GitHub che secret
   trong log, workflow thêm `::add-mask::`). Chưa có secret → bản build không có khóa, app dùng EOX.
   Khóa loại Public application, chỉ quyền Basemaps, giới hạn referrer `https://hnim1210-hub.github.io`,
   `http://localhost:5173`, `http://localhost:4173`. Khóa nằm trong file JS đã build (bắt buộc với ứng dụng web
   tĩnh); an toàn nhờ giới hạn quyền + referrer.
2. Lần đầu bật vệ tinh: tải style JSON `…/styles/v2/styles/arcgis/imagery?token=…`, lấy nguồn `raster` không phải
   nhãn → URL ô ảnh (hiện là `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`), gắn `token`.
3. Dự phòng EOX khi: thiếu khóa · style lỗi (401/403/429…) · **3 ô ảnh Esri lỗi liên tiếp** trong lúc dùng (hết hạn
   mức, khóa hết hạn; một ô tải được thì đếm lại từ 0).
   - Ô Esri tải qua giao thức riêng `tly-esri://<url>` (`src/ban-do/tao-ban-do.ts`). Lý do: MapLibre coi ô **404** là
     "ô trống", **không** phát sự kiện `error` (đã kiểm; 403 và ảnh hỏng thì có phát). Giao thức tự `fetch` qua bộ tải chung
     `src/lop/o-ve-tinh.ts`; lỗi thật (401/403/498/499, 429, 5xx, 200 không phải ảnh, lỗi mạng) tính là lỗi.
   - **Ô vượt vùng phủ không phải lỗi (07/12/2026).** Độ sâu ảnh Esri khác nhau theo nơi (đo trên dịch vụ công khai: TP.HCM,
     Hà Nội, Đà Nẵng tới z19; Đà Lạt, Fansipan tới z18; biển tới z13; New York tới z20). Bộ tải xin ô với `blankTile=false`
     (đã kiểm trên `services.arcgisonline.com`: trả 404 thay cho ảnh xám "Map data not yet available" 200). Ô 404 – hoặc đúng
     ảnh xám đó (nhận bằng cỡ 2521 B + SHA-256, phòng khi dịch vụ có khóa bỏ qua tham số) – được thay bằng **ô tổ tiên thật
     gần nhất** (z−1, z−2, … tới z10), cắt đúng phần rồi phóng to (`OffscreenCanvas` → `ImageBitmap`). Ô tổ tiên: một lần tải
     chung cho mọi ô con đang chờ, chỉ huỷ khi mọi ô con đã huỷ; bộ đệm 48 ô đã xong (bỏ bớt thì đóng `ImageBitmap`).
     Ô thiếu vùng phủ **không** đếm vào bộ đếm EOX; lùi tới z10 (Esri phủ toàn cầu tới z13) vẫn không có ảnh → lỗi
     (URL/dịch vụ hỏng): bản đồ đang xem tính +1 và hiện ô trống, bản xuất bị chặn (lỗi thường, không phải AJAXError 404).
   - Trần mức ô `ESRI.maxzoom` giữ **19** (GM chốt): Việt Nam chưa có z20; trên 19 MapLibre tự phóng to ô z19.
   - Chưa kiểm được dịch vụ có khóa (`ibasemaps-api`) có nhận `blankTile=false` không (không có khóa trong phiên này;
     không khóa thì trả 499). Cả hai trường hợp đều được xử lý: 404 hoặc ảnh xám → ô tổ tiên.
   - Đếm theo **thứ tự gửi**: bộ tải đưa `ghiKetQua` một lời hứa ngay khi bắt đầu mỗi lần tải; `tao-ban-do.ts` xử lý các lời hứa
     lần lượt theo hàng. Chỉ ảnh thật **đã giải mã** mới tính thành công; ảnh "chưa có dữ liệu", 404, ô bị huỷ không tính; ảnh hỏng
     (không giải mã được) tính lỗi. Không theo sự kiện của MapLibre: ô lỗi về nhanh, ô tốt phải giải
     mã ảnh nên về sau → nếu đếm theo sự kiện, 3 lỗi luôn đứng liền nhau dù xen kẽ với ô tốt.
   - Ô trả **200 nhưng không phải ảnh** (content-type không phải `image/*`, ví dụ JSON lỗi token 498) cũng tính là lỗi (P3).
     Ô tốt giữ `cache-control`/`expires`; ô lỗi HTTP ném `AJAXError` kèm mã.
   - Kiểm: `VITE_ESRI_API_KEY=khoa-gia npm run build && node scripts/thu-du-phong-esri.mjs` (máy chủ Esri giả: 404 hết
     → EOX; 200 hết → giữ Esri; xen kẽ → giữ Esri; 200 + JSON lỗi token → EOX) và `node scripts/kiem-ve-tinh-net.mjs`
     (máy chủ giả có ô tới z17: mở z20 → xin ô z19, màn hình là ô z17 phóng to, vẫn Esri, 0 yêu cầu EOX, xuất PNG xong);
     `npm test` (`src/lop/o-ve-tinh.test.ts`). Khi chuyển, `trangThai.nguonVeTinh = 'eox'` và `trangThai.thongBao` có câu giải thích.
4. CI chạy `scripts/kiem-tra-esri.ts` (dùng đúng hàm của app) mỗi lần push. Bước này `continue-on-error`: khóa lỗi
   chỉ hiện **cảnh báo** (vàng), **không chặn** triển khai – app tự dùng EOX.
5. Thông báo chuyển nguồn (`thongBao`) hiện 6 giây rồi tự ẩn; tắt vệ tinh thì ẩn ngay.

## 7. Trạng thái giao diện dùng chung (`src/trang-thai/trang-thai.ts`)

```ts
interface TrangThai {
  cheDo: '2d' | '3d';       // mặc định '3d'
  phongDai: number;         // 1–3, mặc định 1.5 (chỉ ảnh hưởng hình 3D)
  doBong: boolean;          // mặc định true
  dongMuc: boolean;         // mặc định true
  nuoc: boolean;            // mặc định true
  veTinh: boolean;          // mặc định false
  khoangDongMuc: 'tu-dong' | 5 | 10 | 20 | 50; // mặc định 'tu-dong' (P3). Đường cái = 5 × khoảng
  duong: boolean;           // mặc định true (P3)
  khoiNha: boolean;         // mặc định true (P3); chỉ hiện ở 3D, zoom ≥ 15
  nguonVeTinh: 'esri' | 'eox'; // nguồn ảnh đang dùng thật (do lop/ve-tinh đặt)
  thongBao: string | null;  // thông báo ngắn cho người dùng
  cheDoMau: 'tu-dong' | 'sang' | 'toi'; // giao diện sáng/tối, mặc định 'tu-dong' (P2 thêm)
}
layTrangThai(): Readonly<TrangThai>
datTrangThai(thayDoi: Partial<TrangThai>): void   // chỉ báo người nghe khi có giá trị thực sự đổi
theoDoi((moi, cu) => void): () => void            // trả hàm huỷ
```

- Giao diện (P2) **chỉ đọc/ghi trạng thái**, không gọi thẳng `map.setLayoutProperty` cho các lớp trên;
  `ban-do/tao-ban-do.ts` nghe trạng thái và áp lên bản đồ.
- Thêm trường mới (ví dụ khoảng cao đều đồng mức của P3, điểm đang chọn của P4): báo GM, thêm vào `TrangThai`
  kèm giá trị mặc định trong `TRANG_THAI_DAU`.
- Cho P2 gắn nút chính thức (P3, 30/11/2026): `khoangDangVe(map)` trong `src/lop/ap-dung-lop.ts` trả khoảng đường con
  **đang vẽ ở tâm bản đồ**; `theoDoiDongMuc(f)` báo khi khoảng có thể đã đổi. Khoảng thật = lớn nhất của (lựa chọn, mức tự
  động theo zoom nếu chọn tay dày hơn 2 lần mức này, mức theo **độ dốc** khung nhìn để hai đường cách nhau ≥
  `--ban-do-cach-dong-muc-toi-thieu`). Câu cho người dùng: `moTaKhoangDongMuc(map)`, ví dụ "Cao đều: 5 m → đang vẽ 50 m
  (núi dốc, 5 m sẽ dính thành mảng)" (vòng 4: hàm trả `{ chu, troNang }`, ví dụ chu "Đồng mức 50 m (chọn 5 m, núi dốc)",
  troNang là câu đầy đủ cho aria-label). Đổi ngưỡng = **gỡ và thêm lại nguồn `dong-muc`** (không dùng `setTiles`: ô đang tải
  dở sẽ giữ ngưỡng cũ). Nút đồng mức và các công tắc lớp nằm trong bảng "Lớp ▾" của thanh công cụ (P2 tích hợp). Đo độ dốc: đánh số phiên (kết quả cũ về muộn bị bỏ), đo hỏng thì giữ khoảng cũ và thử
  lại, ngưỡng trễ 25 %, không đo khi tắt đồng mức.
  (Nút tạm `src/lop/nut-tam.ts` đã xoá khi tích hợp, người dùng đồng ý 01/12/2026.)
- Ghi chú dữ liệu (P3, `src/lop/ghi-chu.ts`): một control MapLibre ở góc phải dưới, ngay trên ghi nguồn: "Ngoài vùng có dữ liệu mặt đất trần (FABDEM), cao độ là mặt trên
  cùng (gồm nhà, cây)." chỉ hiện khi khung nhìn không có FABDEM; "Bản đồ không vẽ suối không có nghĩa là không có suối." hiện khi bật lớp nước. P2 được chuyển chỗ/đổi kiểu.
- 2D: `setTerrain(null)`, `maxPitch = 0` (khóa nghiêng). 3D: terrain + `maxPitch = 85`, nghiêng/xoay bằng hai
  ngón (mặc định của MapLibre). Góc phải: nút zoom (la bàn sẵn của MapLibre đã tắt) + **mũi tên chỉ Bắc** của P2
  (`chi-bac.ts`, chữ "B", xoay theo góc xoay bản đồ, bấm để xoay về Bắc và giữ nguyên góc nghiêng).
- Vị trí bản đồ nằm trên URL (`#zoom/lat/lng/bearing/pitch`, `hash: true`).
- **Nhớ trạng thái (N2, `nho-trang-thai.ts`):** localStorage khóa `tianliyan:trang-thai:v1` lưu `cheDo, phongDai, doBong,
  dongMuc, nuoc, veTinh, cheDoMau` + vị trí (đủ 5 phần, luôn có góc nghiêng). Không lưu `nguonVeTinh`, `thongBao`.
  Dữ liệu nhớ hỏng/sai kiểu thì bị bỏ (hoặc ghi lại bản sạch), app mở như lần đầu.
- **Thứ tự ưu tiên khi mở app (và khi hash đổi ngay trong trang)** – hàm `quyetDinhMo()`, có test:

  | Tình huống | Vị trí | Chế độ | Góc nghiêng |
  |---|---|---|---|
  | Không có hash, hoặc hash hỏng (thiếu phần như `#12//103`, ngoài phạm vi) | vị trí đã nhớ (không có thì mặc định); hash hỏng bị bỏ | đã nhớ | đã nhớ |
  | Hash có góc nghiêng > 0 | theo hash | **3D** (kể cả máy đang nhớ 2D) | theo hash |
  | Hash ghi rõ góc nghiêng 0 (`…/0/0`) | theo hash | **2D** | 0 |
  | Hash thiếu góc nghiêng, chế độ 3D | theo hash | 3D | **45°** (không ra bản đồ phẳng) |
  | Hash thiếu góc nghiêng, chế độ 2D | theo hash | 2D | 0 |

  Phạm vi hợp lệ (`docHash()`, khớp MapLibre): zoom 0–22, vĩ độ ±90, kinh độ ±180, hướng ±180, nghiêng 0–85.
  **Đổi hash ngay trong trang** áp cùng bảng; app tự nhảy đủ tâm/zoom/hướng/nghiêng (MapLibre bỏ qua hash có nghiêng >
  maxPitch ở 2D); hash hỏng thì giữ nguyên vị trí cũ. Hash gốc đọc từ `HashChangeEvent.newURL` (MapLibre ghi lại
  `location.hash` ngay sau khi nhảy).
  Trường mới của P3/P4 muốn được nhớ: thêm tên vào `TRUONG_NHO` (báo P2/GM).

## 8. Token thiết kế (`src/giao-dien/token.css`)

- **Nơi duy nhất** được viết mã màu, cỡ chữ, khoảng cách (B13). CSS dùng `var(--ten)`; mã TS (style MapLibre)
  đọc bằng `docToken('--ten')` / `docTokenSo('--ten')` trong `src/giao-dien/token.ts` – thiếu token thì báo lỗi ngay.
- Nhóm tên: `--mau-*` (màu giao diện), `--ban-do-*` (màu lớp bản đồ), `--phong-chu`, `--dong-chu`, `--co-chu-*`,
  `--dam-chu-nut`, `--khoang-1..4`, `--nut-toi-thieu` (44 px), `--bo-goc(-lon)`, `--vien-*`, `--bong-noi`, `--vong-focus`,
  `--mo-tat`, `--thoi-gian-chuyen`, `--co-bieu-tuong(-nho)`, `--dong-ghi-nguon`, `--bo-loc-bieu-tuong`, và kích thước
  bố cục: `--le-phai-khu-tren` (chừa cột nút zoom/chỉ Bắc), `--rong-cot-trai` (chừa cột thước tỉ lệ + mã commit, ghi nguồn
  không lấn vào), `--cao-khu-duoi` (màn nhỏ: khu trên không lấn xuống hàng dưới), `--rong-o-tim-kiem`, `--cao-ds-ket-qua` (P4).
- **Sáng/tối (N1):** `chu-de.ts` đặt `html[data-giao-dien="sang"|"toi"]` theo `cheDoMau` (tự động = theo máy).
  Khối `:root[data-giao-dien='toi']` chỉ ghi đè nhóm `--mau-*`. **Màu `--ban-do-*` không đổi theo giao diện** (bản đồ là dữ
  liệu; đổi màu sẽ làm đọc sai thế đất, và đổi khi đang chạy phải dựng lại style lớp).
- **Ngoại lệ B13 có chủ đích:** `public/bieu-tuong.svg` và `public/manifest.webmanifest` (tệp tĩnh, trình duyệt không đọc được
  biến CSS) ghi thẳng mã màu, lấy đúng giá trị token. `index.html` có `<meta name="theme-color">` rỗng, JS điền từ token.
- Điểm ngắt màn nhỏ (CSS không dùng được biến trong `@media`): `(max-width: 40em), (max-height: 31.25em)` = 640 / 500 px.
- Kiểm B13: `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(|[0-9]+px" src --include=*.ts --include=*.css | grep -v token.css` phải rỗng.
- Bố cục: khu trên (tìm kiếm P4 · thanh công cụ · cao độ P4 · thông báo, xem mục 10) · cột phải trên (zoom + chỉ Bắc) ·
  cột trái dưới (thước tỉ lệ, mã commit) · góc phải dưới (ghi nguồn, màn < 1024 px thì đóng về nút "i").
- Màn nhỏ (≤ 640 px rộng hoặc ≤ 500 px cao): thanh công cụ thu về [Công cụ ▾] [2D|3D]; khu trên có trần chiều cao và
  tự cuộn; "Công cụ" và ghi nguồn chỉ mở một cái một lúc.
- Kiểm: `scripts/kiem-bo-cuc.mjs` (8 khung nhìn × sáng/tối × 2D/3D × ghi nguồn đóng/mở × công cụ gọn/mở: 0 chồng lấn,
  0 ra ngoài màn, 0 tràn ngang, 0 phần tử bấm được < 44 px, 0 link ghi nguồn chồng vùng bấm, 0 nút lẻ một dòng trong nhóm,
  tương phản chữ ≥ 4,5, không nhảy bố cục khi đổi 2D/3D).
- **Ghi nguồn – một hành vi** (`ghi-nguon.ts`): lúc mở app, màn ≥ 1024 px mở sẵn, màn hẹp gọn về nút "i"; sau đó chỉ đổi khi
  người dùng bấm "i" (MapLibre tự mở khi nguồn nạp xong / tự gọn khi kéo bản đồ → bị hoàn tác).
- Nhãn trợ năng nút MapLibre tiếng Việt (`nhan-maplibre.ts`, truyền `locale`). Vòng focus chỉ hiện khi dùng bàn phím.
  Thứ tự Tab: tìm kiếm → công cụ → bản đồ → zoom → chỉ Bắc → ghi nguồn (`#khu-tren` đứng trước `#ban-do` trong `index.html`,
  lớp hiển thị bằng z-index). Kiểm: `scripts/kiem-ban-phim-ghi-nguon.mjs`.
- Ghi nguồn khi mở: mỗi dòng cao 44 px (`--dong-ghi-nguon`) để link không chồng vùng bấm; nút "i" vẽ bằng mặt nạ CSS
  tô màu chữ (không dùng `filter`, để vòng focus giữ đúng màu ở giao diện tối).
- **PWA (N3):** `dist/sw.js` sinh lúc build từ `src/pwa/sw-mau.js`, kèm **danh sách cố định** tệp giao diện của bản build
  (trang chính, JS/CSS mang mã băm, tệp trong `public/`). **Bộ đệm chỉ ghi lúc cài**, một bộ đệm cho mỗi bản build
  (`tianliyan-<commit>-<thời điểm build>`): trang chính trong bộ đệm luôn khớp JS/CSS cùng bộ đệm. Lúc cài kiểm trang chính là
  `text/html` và trỏ đúng JS/CSS của bản đó, sai thì bỏ cài (worker cũ chạy tiếp). Chỉ trả lời yêu cầu thuộc danh sách; mở thẳng
  manifest/biểu tượng không lẫn với trang chính. "Mạng trước", hạn chờ 4 s áp cho cả nội dung; lỗi mạng/lỗi HTTP/quá hạn thì
  dùng bản đã lưu; trong lúc chạy không ghi bộ đệm. Chỉ xoá bộ đệm có tiền tố `tianliyan-` (mọi dự án `*.github.io` dùng
  chung tên miền). Chỉ đăng ký ở bản build, lỗi đăng ký không làm hỏng app.
  Kiểm: `scripts/kiem-pwa.mjs`.

## 9. Cửa kiểm thử

`window.__tianliyan = { map, docCaoDo, layTrangThai, datTrangThai, soLanMatNguCanh }` – chỉ cho script đo/chụp
và fresher chấm; giao diện không dùng.

## 10. Khe cắm giao diện cho P4 (P2 viết, 30/11/2026)

Ví dụ đời thường: P2 xây sẵn "ổ cắm" trên tường, P4 chỉ cắm thiết bị vào, không đục tường.

**Vị trí:** cả hai khe nằm trong `#khu-tren` (góc trái trên, cột dọc, tự xuống dòng, chừa bên phải cột nút
MapLibre). Thứ tự từ trên xuống:

```
#khu-tren
  #khe-tim-kiem    ← P4: ô tìm kiếm (+ danh sách kết quả)
  #thanh-cong-cu   ← P2: 2D/3D, lớp, phóng đại, sáng/tối
  #khe-cao-do      ← P4: cao độ + tọa độ tại điểm chạm/rê chuột
  #thong-bao       ← chung (trangThai.thongBao)
```

| Khe | P4 làm | Kích thước | Ghi chú |
|---|---|---|---|
| `#khe-tim-kiem` | `document.getElementById('khe-tim-kiem')!.append(...)` | rộng tối đa `--rong-o-tim-kiem` (360 px), không vượt bề rộng khu trên; ô nhập cao `--nut-toi-thieu` (44 px) | Danh sách kết quả đặt **trong khe, nằm trong luồng** (đẩy các hàng dưới xuống, không đè lên), cao tối đa `--cao-ds-ket-qua` rồi cuộn. Mỗi kết quả là `<button class="nut">` hoặc có vùng chạm ≥ 44 px. |
| `#khe-cao-do` | gắn một phần tử `.the` hiện "1.234,5 m · 22.30310° B, 103.77530° Đ" | 1 dòng, chữ `--co-chu-nho`, rộng theo nội dung, tối đa 100 % khu trên | Không bấm được thì không cần 44 px; nếu có nút (đóng, sao chép) thì dùng `.nut`. |

- Khe rỗng thì tự ẩn (`:empty`), không để lại khoảng trống. P4 **không** đặt `position` tuyệt đối, không tự viết màu/px:
  chỉ dùng token và các lớp CSS dùng chung dưới đây (trong `src/giao-dien/giao-dien.css`).
- Lớp CSS dùng chung:
  - `.nut`: nút (≥ 44 × 44 px; `aria-pressed="true"` = đang bật).
  - `.o-nhap`: ô nhập chữ (cao 44 px, viền, focus rõ).
  - `.the`: khung nổi (nền bề mặt, bo góc, bóng) cho ô cao độ, danh sách kết quả.
  - `.chu-phu`: chữ phụ màu nhạt; `.chu-loi`: chữ báo lỗi (tọa độ sai phạm vi…).
- Token sẵn cho P4: `--mau-loi` (chữ lỗi), `--ban-do-diem-chon` (màu điểm/marker đang chọn trên bản đồ),
  `--ban-do-diem-chon-vien` (viền marker), `--ban-do-vi-tri`, `--ban-do-vi-tri-vien`, `--ban-do-vi-tri-vong`, `--ban-do-vi-tri-cu`
  (chấm "vị trí của tôi" + vòng sai số; đã áp sẵn cho `.maplibregl-user-location-dot` / `-accuracy-circle` nếu P4 dùng
  GeolocateControl), `--rong-o-tim-kiem`, `--cao-ds-ket-qua`. Cần token khác thì báo GM/P2,
  không tự thêm vào `token.css` (tránh hai nhánh cùng sửa một file).
- Sáng/tối: token tự đổi theo `html[data-giao-dien="toi"]`; P4 dùng `var(--…)` là tự đúng cả hai chế độ.
- Kiểm bố cục `scripts/kiem-bo-cuc.mjs` đã gom `#khe-tim-kiem`, `#khe-cao-do` vào danh sách phần tử phải không chồng
  lấn, không ra ngoài màn.

## 11. La bàn 24 sơn (Q1, 02/12/2026)

Ví dụ đời thường: la bàn là "máy đo"; Q3 chỉ cần đọc **phiếu kết quả** máy đo in ra, không cần biết máy chạy thế nào.

**Thư mục `src/la-ban/`** (Q1):

| File | Việc |
|---|---|
| `son.ts` | Hàm thuần 24 sơn 3 vòng: `DANH_SACH_SON`, `sonTaiGoc(goc, vong)`, `soSon`, `khoangSon`, `chuanHoaGoc`, `gocToa`, `sonHuongToa`, `dinhDangGoc` |
| `wmm.ts` + `he-so-wmm2025.ts` | Độ lệch từ WMM2025 tự cài (hệ số chính thức NOAA, ghi nguồn + sha256): `tinhDoLech(lat, lng, ngay)`, `doLechTuNam`, `namThapPhan`, `ngayIso`, `PHIEN_BAN_WMM`, `HET_HAN_WMM` |
| `do-huong.ts` | Kiểu **`KetQuaDoHuong`** (dữ liệu cho Q3), `phuongVi(a, b)`, `taoKetQuaDoHuong`, `dinhDangDoLech` |
| `trang-thai-la-ban.ts` | Kho trạng thái la bàn (không DOM): `layLaBan`, `datLaBan`, `theoDoiLaBan`, **`layKetQuaDoHuong()`** |
| `mat-la-ban.ts`, `la-ban.ts`, `la-ban.css` | Mặt la bàn SVG (Marker MapLibre nằm trên mặt đất), kéo tâm/kéo tia, chạm giữ, nút "La bàn", thẻ đọc số |

**Quy ước góc:** độ, theo chiều kim đồng hồ từ Bắc, [0, 360) (góc âm rất nhỏ chuẩn hoá thành số lớn nhất dưới 360, không nhảy về 0;
tên sơn so trực tiếp với ranh giới, đúng tới 1 ulp). **Sơn tọa** luôn = sơn hướng + 12 (`soSonToa`), không cộng 180° vào góc rồi
phân loại; mọi nơi (thẻ, mặt la bàn, `KetQuaDoHuong`) dùng chung hàm này. Địa bàn chính châm: Tý ở giữa 0° (Tý = [352,5°; 7,5°));
Nhân bàn trung châm lệch −7,5°; Thiên bàn phùng châm lệch +7,5°. Mỗi sơn là nửa khoảng [a, b). Tên sơn phân loại theo **góc gốc**
(chưa làm tròn); `gocHienThi` làm tròn 1 số lẻ. Độ lệch từ **đông dương**: **bắc thật = bắc từ + độ lệch**.
Tia lưu theo bắc thật (`gocBacThat`) nên đổi loại bắc không làm tia xoay trên mặt đất, chỉ đổi số đọc.

**Dữ liệu cho Q3** (`import { layKetQuaDoHuong, theoDoiLaBan } from './la-ban/trang-thai-la-ban.ts'`):

```ts
interface KetQuaDoHuong {
  tam: { lng: number; lat: number }; // tâm la bàn (WGS84)
  goc: number;            // góc hướng GỐC theo loại bắc đang chọn, [0, 360)
  gocHienThi: string;     // "123,4°"
  loaiBac: 'tu' | 'that'; // bắc từ / bắc thật
  gocBacThat: number;     // cùng hướng đọc theo bắc thật
  gocBacTu: number;       // cùng hướng đọc theo bắc từ
  doLech: number;         // độ lệch từ tại tâm (độ, đông dương)
  ngay: string;           // ngày tính độ lệch, YYYY-MM-DD (lịch của máy)
  phienBanWmm: string;    // 'WMM2025'
  ngoaiHanWmm: boolean;   // sau 31/12/2029: độ lệch chỉ để tham khảo
  son: { dia: TenSon; nhan: TenSon; thien: TenSon };    // sơn hướng 3 vòng
  sonToa: { dia: TenSon; nhan: TenSon; thien: TenSon }; // sơn tọa (đối 180°) 3 vòng
}
layKetQuaDoHuong(): KetQuaDoHuong | null   // null khi la bàn tắt/chưa đặt
theoDoiLaBan((t) => void): () => void      // nghe mọi thay đổi (đặt, kéo, đổi bắc, bật/tắt vòng)
```
Lưu điểm khảo sát: lưu nguyên đối tượng (đã là JSON thuần). Xuất PDF: in `gocHienThi`, `TEN_BAC[loaiBac]` (`do-huong.ts`),
`dinhDangDoLech(doLech)`, `phienBanWmm`, `ngay`, 3 vòng `son`/`sonToa` (tên vòng đầy đủ: `TEN_VONG` trong `son.ts`).

**Gắn vào giao diện (chỉ thêm):** `main.ts` gọi `khoiTaoLaBan(map)` sau `khoiTaoTimKiem`; nút "La bàn" (`data-id="la-ban"`) được
chèn ngay sau nhóm 2D|3D của thanh công cụ, trước `#nhom-cong-cu` (luôn hiện, cả màn nhỏ); thẻ đọc số nằm trong khe mới
**`#khe-la-ban`** (`index.html`, ngay dưới `#khe-cao-do`; rỗng/ẩn thì không chiếm chỗ). Màn nhỏ thẻ mở dạng gọn (một dòng sơn 3 vòng),
nút ▾ mở chi tiết; màn nhỏ mở ghi nguồn thì tạm ẩn thẻ.
- **Giữ la bàn trong vùng trống:** đăng ký với bộ điều phối chung (mục 13): mức [vòng ngoài + tay nắm] → [tâm + tay nắm] → [tâm], co được
  tới 50 % (`--la-ban-thu-nho` trên `.lb-dau`) nhưng không nhỏ tới mức vùng chạm tâm/tay nắm chồng nhau; hết cách thì thu gọn thẻ (trừ khi người dùng đã tự mở chi tiết).
- Vùng kéo (tâm, tay nắm, dải dọc tia) là hình vô hình, bán kính tính lại theo cỡ la bàn và góc nghiêng (tới 60°) để luôn ≥ 44 px.
- Chữ tên sơn lật theo góc xoay bản đồ (không lộn ngược). Nghiêng ≥ 75° hiện gợi ý giảm nghiêng (thẻ đọc số vẫn đúng).
- Chạm giữ ~0,6 s lên bản đồ: đặt/dời la bàn (cơ chế chạm chung, mục 13).
- Kéo tia ở 3D: hướng = phương vị Mercator từ tâm tới **điểm mặt đất** dưới ngón tay (chạm bầu trời/sát chân trời thì bỏ qua,
  dùng `phanLoaiDiem` của P4).
- Cửa kiểm thử: `window.__tianliyan.laBan` (`bat`, `tat`, `datTai`, `layLaBan`, `datLaBan`, `layKetQuaDoHuong`, `doLechHienTai`).
- Kiểm: `npm test` (`src/la-ban/*.test.ts`), `node scripts/kiem-la-ban.mjs` (cần build; chụp `docs/anh/la-ban-*.png`),
  `node scripts/kiem-la-ban-tranh-che.mjs` (375×700, 375×812, 812×375: đặt, ô cao độ, mở chi tiết, thông báo, đổi lớp, thả tâm, xoay),
  `scripts/kiem-bo-cuc.mjs` (đã gồm `#khe-la-ban`, la bàn bật, thẻ mở chi tiết).

## 12. Mặt cắt + độ dốc / hướng sườn (Q2, 02/12/2026)

Ví dụ đời thường: mặt cắt là "nhát dao" cắt ngang quả núi để nhìn dáng; độ dốc/hướng sườn là "tô màu" từng ô đất theo độ nghiêng
và hướng nhìn ra.

**Phần chung đã thêm (báo GM):**

| Chỗ | Thêm |
|---|---|
| `TrangThai` | `diaThe: 'tat' \| 'do-doc' \| 'huong-suon'` (mặc định `'tat'`, **được nhớ** – đã thêm vào `TRUONG_NHO`); `congCuCham: 'cao-do' \| 'mat-cat'` (mặc định `'cao-do'`, không nhớ) |
| `ID_NGUON` | `diaThe: 'dia-the'` (raster), `matCat: 'mat-cat'` (GeoJSON) |
| `THU_TU_LOP` | `dia-the` ngay trên `do-bong` (dưới đường, đồng mức, nước); `mat-cat-vien`, `mat-cat-duong` ngay dưới `ghi-nguon-fabdem` |
| `index.html` | khe `#khe-mat-cat`, `#khe-chu-giai` trong `#khu-tren`, sau `#khe-cao-do` (khe chỉ chứa phần tử đang ẩn thì tự ẩn) |
| `ban-do/tao-ban-do.ts` | `lopNgayTren` được `export` để mảng khác chèn lớp đúng thứ tự (dùng thay cho bản chép) |
| `tim-kiem/cao-do-diem.ts` | 1 dòng: chạm bản đồ chỉ đo cao độ khi `congCuCham === 'cao-do'` (rê chuột vẫn hiện cao độ tại con trỏ) |
| `giao-dien/token.css` | `--ban-do-mat-cat(-vien)`, `--ban-do-net-mat-cat(-vien)`, `--ban-do-do-mo-dia-the`, `--ban-do-do-doc-1..6`, `--ban-do-huong-{b,db,d,dn,n,tn,t,tb}`, `--mau-mat-cat(-vung,-thieu)` (có bản tối), `--cao-bieu-do-mat-cat`, `--net-bieu-do`, `--co-diem-bieu-do`, `--co-dau-mat-cat`, `--co-dau-con-tro`, `--co-o-mau` |
| `vite.config.ts` | `worker.rolldownOptions.output.entryFileNames` → `assets/[name]-[hash].mjs`: worker phải đuôi `.mjs`, nếu không service worker PWA bỏ cài (coi `assets/*.js` là tệp trang chính phải trỏ tới) |
| `main.ts` | 3 dòng gọi `khoiTaoMatCat`, `khoiTaoDiaThe`, `giuKhuTrenTrenKhuDuoi` (sau `khoiTaoTimKiem`) |

**Chạm bản đồ dùng chung (`congCuCham`):** công cụ nào cần nhận cú chạm bản đồ (ví dụ Q1 đặt la bàn) thì thêm giá trị mới vào
`CongCuCham`, đặt trạng thái khi bật công cụ và trong `map.on('click')` của mình kiểm `layTrangThai().congCuCham`. Một lúc chỉ một công cụ nhận chạm.

**Mặt cắt – dữ liệu (`src/mat-cat/tinh-mat-cat.ts`, hàm thuần, có test):**

```ts
const mc: MatCat = await layMauMatCat(a, b, layO, maxzoom, kichThuocO);
// a, b: [lng, lat]; layO: (z, x, y) => Promise<OCaoDo> (cùng kiểu với taoBoDocCaoDo)
// mc.diem: { d /* m từ A */, lng, lat, caoDo /* m | null = không có dữ liệu */ }[]
// mc.tongKhoangCach, mc.buoc (m), mc.z, mc.soDiemThieu, mc.loiTai
thongKe(mc)  // { caoNhat, thapNhat, chenhCao, chenhAB } | null
doanThieu(mc) // [từ, đến][] (m) các đoạn không có dữ liệu
```

- Điểm mẫu cách đều trên **đường tròn lớn** A–B (vòng 2; qua kinh tuyến 180° đi đường ngắn), đường vẽ trên bản đồ là chính các điểm này; bước = 1 điểm ảnh DEM tại vĩ độ giữa đoạn
  (~18 m ở Việt Nam), tối đa `SO_DIEM_TOI_DA` = 1000 điểm (đoạn dài thì giãn bước). Đọc bằng đúng `taoBoDocCaoDo` (số khớp ô cao độ khi
  chạm, **không nhân phóng đại**), mỗi ô xin một lần.
- **Cho bản xuất (Q3, C5 – giấy phép):** app dùng `nguonDem.getDemTile` (có FABDEM ở Việt Nam). Bản xuất cần Copernicus thì gọi lại
  `layMauMatCat` với `layO` chỉ đọc Mapterhorn (tự tải + giải mã terrarium); hàm không phụ thuộc nguồn.
- Mặt cắt đang hiện: `layMatCatHienTai()` (`src/mat-cat/mat-cat.ts`) → `MatCat | null`.
- Vẽ lại thành ảnh: `await veAnhMatCat(mc, rong, cao, tiLe)` (mặc định `ANH_MAT_CAT_MAC_DINH` = 800 × 300, ×2) → `Blob` PNG (màu/chữ đọc từ token lúc gọi, nền
  `--mau-be-mat`). Chuỗi SVG thuần: `taoSvgMatCat(mc, rong, cao, mau, coChu, phongChu)` (`src/mat-cat/bieu-do.ts`).

**Mặt cắt – giao diện:** nút "Mặt cắt" trong `#nhom-cong-cu` (màn nhỏ nằm trong "Công cụ ▾") bật `congCuCham = 'mat-cat'` → chạm A,
chạm B → bảng trong `#khe-mat-cat`: dài, cao nhất, thấp nhất, chênh cao (cao nhất − thấp nhất), A → B; biểu đồ SVG (dải xám = không có dữ liệu,
ghi hệ số phóng trục đứng). Rê chuột / chạm-kéo ngón tay / phím mũi tên trên biểu đồ → dấu chạy trên bản đồ (Marker, đúng ở 2D và 3D).
Dấu A/B kéo được để chỉnh. Chạm tiếp sau khi có B = mặt cắt mới. Đóng (×) hoặc bấm lại nút = bỏ đường, dấu, trả chạm cho đo cao độ.

**Độ dốc / hướng sườn (`src/do-doc/`):** công tắc "Độ dốc", "Hướng sườn" (loại trừ nhau) trong bảng "Lớp ▾"; chú giải trong
`#khe-chu-giai`. Ô màu tạo qua giao thức `tly-dia-the://<do-doc|huong-suon>/{z}/{x}/{y}`: lấy ô từ `nguonDem.getDemTile` (cùng bộ đệm,
không tải thêm), tính trong web worker (`worker-dia-the.ts`, ~20 ms/ô trên máy chủ; huỷ theo id: `{ huy: id }`, hàng đợi `hang-doi.ts`), trả `ImageBitmap`. Horn 3×3, mét/điểm ảnh theo
vĩ độ **từng hàng**, viền ô lấy từ 8 ô kề (`themVien`, vòng 2); hàng đợi LIFO, ô bị huỷ không tính. Độ dốc 6 bậc nửa khoảng [5,10) [10,15) [15,20) [20,30)
[30,40) ≥ 40°, dưới 5° không tô; hướng sườn 8 hướng (hướng xuống dốc, Bắc = [337,5°; 22,5°)), chỉ tô chỗ dốc ≥ 5°. Nhìn xa
(zoom < 11) chú giải nhắc "dốc hiện thoải hơn thực tế".

**Vùng trống:** dùng bộ điều phối chung (mục 13). Mặt cắt đăng ký A, B, con trỏ với mức ưu tiên [A, B, con trỏ] → [con trỏ, A] →
[con trỏ, B] → [con trỏ]; hết cách thì tự thu gọn bảng (trừ khi người dùng đã tự bấm Gọn/Mở).

**Khu trên không lấn khu dưới (`src/mat-cat/giu-khu-tren.ts`):** ở mọi cỡ màn, chiều cao tối đa của `#khu-tren` = đỉnh khối góc dưới
(ghi nguồn, ghi chú, thước, mã commit) nằm cùng cột − `--khoang-2`; dài hơn thì khu trên tự cuộn. Màn nhỏ vẫn giữ trần cũ của P2 nếu thấp hơn.

**Kiểm:** `npm test` (`tinh-mat-cat.test.ts`, `bieu-do.test.ts`, `tinh-do-doc.test.ts`); `node scripts/kiem-mat-cat.mjs` (cần build:
mặt cắt Fansipan 2D/3D, rê biểu đồ, P4 không nhận chạm, độ dốc/hướng sườn Đà Lạt, 375 px, chụp `docs/anh/q2-*.png`);
`scripts/kiem-bo-cuc.mjs` đã thêm bảng mặt cắt có kết quả + chú giải độ dốc vào ma trận.

## 13. Phần chung sau tích hợp GĐ2 (Q1 + Q2, 02/12/2026)

Ví dụ đời thường: hai người cùng làm trên một bàn – thay vì mỗi người tự đẩy bàn (giành nhau), có một người điều phối đẩy bàn một lần
cho vừa cả hai.

**Bộ điều phối vùng trống – `src/giao-dien/vung-trong.ts`:**
```ts
const bo = layBoGiu(map);            // một bộ cho mỗi bản đồ
bo.dangKy({
  hinh(f) { return [[...mức 0], [...mức 1], ...] | null },  // hình màn hình (đo MỚI mỗi lần), ở hệ số cỡ f; null = không giữ
  trenMan() { ... },                  // đang trên màn? (người dùng tự kéo đi thì chỉ kéo lại sau sự kiện bắt buộc)
  coToiThieu?() { ... }, datCo?(f) { ... },   // đối tượng co được (la bàn)
  thuGon?(epBuoc) { ... return true },// thu gọn thẻ của mình; thường không thu cái người dùng đã tự mở, epBuoc thì thu cả cái đó
  giaMuc?(m) { ... },                 // "giá" hạ xuống mức m (mặc định m): la bàn [0, 0,25, 1,5], mặt cắt [0, 1, 1, 2] (= số điểm bị bỏ)
  soMucTron?: 2,                      // số mức đầu vẫn là giữ TRỌN công cụ (la bàn 2: còn tâm + tay nắm; mặc định 1)
  neo?() { return [lng, lat] },       // điểm đại diện (tâm la bàn, giữa A–B) – 3D: đặt tâm bản đồ vào đây khi công cụ văng khỏi màn
});
bo.yeuCau(batBuoc?)                  // gộp trong một khung hình; batBuoc = sự kiện của app (đặt, thả, chọn điểm, dời con trỏ)
bo.lanCuoi()                         // { dx, dy, muc, heSo, rieng? } | null (null = không vừa; muc = tổng mức đã hạ; rieng = chỉ giữ được một công cụ) – cho script kiểm (`window.__tianliyan.vungTrong()`)
```
- Lớp phủ đo bằng hình học (`layVatCan()`: thẻ con khu trên – phần đang thấy –, nút 4 góc, ghi nguồn, ghi chú, thước, mã bản), kể cả lớp `pointer-events:none`.
- Tự tính lại khi: lớp phủ đổi cỡ (ResizeObserver trên khu trên, từng khe và thẻ con, nút góc), khu trên cuộn, `rotateend`/`pitchend`/`resize` (bắt buộc),
  bản đồ yên (`idle`: địa hình 3D nạp xong; camera chưa đổi thì công cụ đã giữ lần trước vẫn được kéo về).
- Thứ tự khi không vừa (`xepPhuongAn`, có test) – cam kết **luôn giữ TRỌN ít nhất một công cụ**: (a) mọi công cụ cùng trọn → (b) tự thu gọn thẻ
  của công cụ (trừ thẻ người dùng đã tự mở), đo lại → (c) công cụ vừa thao tác trọn (cùng công cụ kia ở mức giảm, rồi đứng riêng) → công cụ kia
  trọn → (d) các mức giảm. Trong mỗi phương án: co đối tượng (la bàn) trước khi bỏ phương án. 3D: phương án không vừa/giải dở thì đặt tâm vào chính
  công cụ của nó rồi thử lại. Vẫn không có công cụ nào trọn: ép thu gọn thẻ của công cụ kia, rồi của công cụ đang dùng (về một dòng, bấm Mở lại được).
  Màn thấp (≤ 31,25em): một thẻ mở một lúc – thao tác công cụ này thì thẻ công cụ kia thu gọn (thẻ la bàn gọn còn 1 dòng).
  **Không bao giờ tự thu nhỏ (zoom out) bản đồ.**
- Không dịch bản đồ khi: bản đồ đang chuyển động (đợi moveend), có con trỏ nhấn trên bản đồ (bắt ở pha capture, đợi nhả; mất focus cửa sổ = nhả).
  Chỉ jumpTo khi tâm thật sự đổi; lượt do idle giữ nguyên phương án đang vừa, idle thất bại không thử lại → app rảnh không vẽ lại (kiem-ve-ranh.mjs).
- Dịch: giải bằng phản hồi trong một khung hình (nhảy thử, đo lại thật, chọn lời giải có tổng quãng dịch ngắn nhất, vọt lố thì giảm nửa bước),
  giữ trạng thái đã giải; đo lại sau một khung hình (tối đa 2 lượt). Mỗi yêu cầu mới đổi "thế hệ" → lượt cũ đang chờ bị bỏ (không dùng toạ độ cũ).
- Hàm thuần `timDichChuyen(mucUuTien, vatCan, khung, le, daDich?)` (có test): các hình xét riêng (khe giữa hai đối tượng được có lớp phủ).

**Chạm bản đồ – `src/giao-dien/cham-ban-do.ts`:** chạm/nhấp thường thuộc công cụ đang giữ `trangThai.congCuCham` ('cao-do' | 'mat-cat'),
mỗi công cụ tự nghe `map.on('click')` và chỉ xử lý khi đúng tên mình. Chạm giữ: `ganChamGiu(map, khiGiu)` (la bàn) chạy ở mọi chế độ;
chỉ cú click do chính lần giữ đó sinh ra (cùng `pointerId`, trong 300 ms, `detail > 0`) bị chặn; mọi `pointerdown`/`keydown` xoá cờ.
Menu ngữ cảnh chỉ bị chặn lúc đang chạm giữ cảm ứng (MapLibre tự chặn chuột phải vì giữ chuột phải để xoay – có sẵn ở `main`).

**Xếp lớp dấu:** dấu A, B, con trỏ mặt cắt (`z-index: 1`) nằm trên mặt la bàn (`z-index: 0`). Con trỏ là vòng rỗng lớn hơn dấu A/B.

**Token thêm:** `--rong-thuoc-toi-da` (thước tỉ lệ 80 px, không đè ghi nguồn mở ở 375), `--net-dau-con-tro`; màn thấp (≤ 500 px cao)
`--cao-bieu-do-mat-cat` = 96 px (`@media` cuối `token.css`).

**Kiểm:** `node scripts/kiem-tranh-che-chung.mjs` (6 cỡ màn × 2D/3D 60° × chuỗi thao tác, la bàn + mặt cắt cùng bật).

## 14. Lô đất (C7, Q1, 04/12/2026)

- **Module:** `src/lo-dat/hinh-lo.ts` (hàm thuần, có test: `tamLo`, `chuanHoaLo`, `khoangCachM`, kiểu `LoDat`, `Goc`), `src/lo-dat/lo-dat.ts`
  (`khoiTaoLoDat(map, khe, nhomCongCu, laBan)`), `src/lo-dat/lo-dat.css`. Khe `#khe-lo-dat` trong khu trên (sau khe mặt cắt).
- **Trạng thái chung:** `loDat: { goc: [lng, lat][], dong: boolean } | null` (nhớ trên máy, `chuanHoaLo` lọc dữ liệu hỏng);
  `congCuCham` thêm `'lo-dat'` (chạm thường thêm góc; chạm giữ vẫn là la bàn; cao độ, mặt cắt bỏ qua).
- **Tâm lô:** trọng tâm diện tích đa giác trên mặt phẳng chiếu cục bộ (không phải trung bình các góc); < 3 góc/thẳng hàng → trung bình.
- **Bản đồ:** nguồn `lo-dat` (GeoJSON); lớp `lo-dat-nen` (fill, trên `dia-the`), `lo-dat-vien-ngoai` + `lo-dat-vien` (line, trên nhãn đồng mức,
  dưới mặt cắt) – bám mặt đất ở 3D. Dấu góc (kéo được, vùng chạm ≥ 44 px) và dấu tâm: z-index 1, trên đĩa la bàn.
- **Vùng trống:** đăng ký `DoiTuongGiu` khi công cụ bật: mức [mọi góc + tâm] → [tâm], hình = vùng chạm 44 px quanh dấu; `neo` = tâm lô.
- **Token:** `--ban-do-lo-dat`, `--ban-do-lo-dat-vien`, `--ban-do-lo-dat-nen`, `--ban-do-net-lo-dat(-vien)`, `--co-goc-lo`, `--co-tam-lo`;
  `--rong-thanh-truot-gon` (tablet dọc 640–1023 px: thanh trượt Phóng đại gọn để thanh công cụ vẫn một dòng khi thêm nút Lô đất).
- **Kiểm:** `node scripts/kiem-lo-dat.mjs` (1280 + 375 × 2D/3D).

## 15. Điểm khảo sát + Xuất PNG/PDF (C4, C5, Q3, 06/12/2026)

Ví dụ đời thường: sổ tay thực địa (điểm khảo sát) và quầy in hồ sơ cho khách (xuất) – quầy in chỉ dùng giấy mực có hoá đơn (nguồn được
phép thương mại).

**Thư mục:**

| File | Việc |
|---|---|
| `src/diem-khao-sat/du-lieu-diem.ts` | Kiểu `DiemKhaoSat`, `kiemDiem` (dữ liệu hỏng → câu lỗi), tệp JSON `{ ungDung: 'tianliyan', loai: 'diem-khao-sat', phienBan: 1, xuatLuc, diem }` (`taoTep`, `docTep` – tất cả hoặc không), `phanLoaiNhap` (trùng = cùng `id` hoặc cùng tên + tọa độ ≤ 1e-6°), `gopNhap('giu' \| 'ghi-de')` |
| `src/diem-khao-sat/kho-diem.ts` | localStorage `tianliyan:diem-khao-sat:v1` (`docKho`, `ghiKho`: lỗi đầy/bị chặn → `{ ok: false }`, kho giữ nguyên; kho hỏng → cất sang `…:hong`), `canNhacSaoLuu` |
| `src/diem-khao-sat/hien-trang.ts` | `chupHienTrang(map)` – dùng chung cho lưu điểm và xuất: vị trí chính = tâm la bàn → tâm lô → tâm bản đồ; la bàn (`layKetQuaDoHuong`), lô + tâm, mặt cắt đang hiện, khung nhìn |
| `src/diem-khao-sat/diem-khao-sat.ts` (+ `.css`) | `khoiTaoHoSo(map, khe, nhom, laBan)`: nút **"Hồ sơ"** (`data-id="ho-so"`, trong `#nhom-phan-tich`), MỘT thẻ hai phần trong khe **`#khe-ho-so`**: (1) Điểm khảo sát – lưu, danh sách (bay tới / sửa / xoá có hỏi lại), xuất/nhập tệp, nhắc sao lưu; (2) Xuất |
| `src/xuat/xuat.ts` | `taoPhanXuat(map)` – phần Xuất của thẻ Hồ sơ (tên, ghi chú, Ảnh PNG / Báo cáo PDF, Tải về / Chia sẻ). Phần nặng tải sau: `import('./tao-ban-xuat.ts')` |
| `src/xuat/tao-ban-xuat.ts` | `xuatPng(map, {ten, ghiChu})`, `xuatPdf(...)` → `{ blob, tenTep }` hoặc ném `LoiXuat` (câu tiếng Việt) |
| `src/xuat/nguon-xuat.ts` | DEM của bản xuất: `DemSource` riêng, **`worker: false`**, id `xuat` → giao thức `xuat-shared://`, `xuat-contour://`; `docCaoDoXuat`, `layOXuat` |
| `src/xuat/style-xuat.ts` | `taoStyleXuat(map.getStyle(), …)`: đổi DEM/đồng mức sang nguồn xuất, bỏ `ve-tinh` (khi EOX), `dia-the`, `ghi-nguon-fabdem`, lưới an toàn `timUrlCam`; `laUrlCam` |
| `src/xuat/chup-ban-do.ts` | Bản đồ phụ ngoài màn (`.xuat-khung-an`), `preserveDrawingBuffer`, đợi `idle` + đủ ô, ô lỗi → `LoiXuat`; `transformRequest` ghi URL cấm; vẽ chồng la bàn (như Marker: co dọc cos(nghiêng), xoay −hướng) + dấu góc lô, tâm lô, A/B |
| `src/xuat/la-ban-anh.ts` | Chép SVG la bàn đang hiện + style đã tính → ảnh (không vẽ la bàn thứ hai) |
| `src/xuat/ghi-nguon-xuat.ts`, `noi-dung-xuat.ts` | Câu ghi nguồn / giấy phép (Copernicus nguyên văn, OSM, "Powered by Esri" + `copyrightText` đọc từ dịch vụ Esri), nội dung chữ chung PNG/PDF |
| `src/xuat/anh-png.ts`, `bao-cao-pdf.ts`, `luu-tep.ts` | Ghép PNG (dải chữ dưới ảnh), PDF A4 (pdf-lib + fontkit, phông `public/phong/NotoSans-*-vi.ttf`, OFL), tải về / Web Share |

**Thanh công cụ – nhóm công cụ phân tích (người dùng duyệt 06/12/2026, sửa phần của P2):** `thanh-cong-cu.ts` thêm khối
**`#nhom-phan-tich`** (`.cac-nhom.nhom-phan-tich`, con trực tiếp cuối của `#thanh-cong-cu`); `main.ts` truyền khối này cho Mặt cắt, Lô đất, Hồ sơ
(trước là `#nhom-cong-cu`). `giao-dien.css` thêm `@media (40em < width < 67.5em) and (height > 31.25em)`: hiện nút "Công cụ ▾" và chỉ
`#nhom-phan-tich` gom sau nó (Lớp, Phóng đại, Giao diện vẫn trên thanh); mở ra thì nhóm nằm riêng một hàng. Màn nhỏ như cũ (mọi nhóm sau
"Công cụ"); ≥ 1080 px hiện thẳng. Số đo (thanh thu gọn, chỗ trống bên phải): 800 px còn 63 px · 920: 183 · 1024: 101 · 1079: 156 · 1080
(hiện thẳng, đủ 9 nút): 36 · 1100: 56 · 1280: 236 – mọi bề rộng ≥ 800 px đều một dòng. Trước khi đổi: 800 px chỉ còn 15 px, 1024 px 53 px.
`kiem-bo-cuc.mjs`: nút "Công cụ" có khi rộng < 1080 hoặc thấp ≤ 500; kiểm một dòng lúc thu gọn; thêm ô "thẻ Hồ sơ mở".
Công cụ nào thêm nút vào nhóm phân tích: hành vi "bật xong thì thu gọn Công cụ" (kiểm `[data-id=cong-cu]` đang hiện) tự đúng cả ở tablet.

**Phần chung đã thêm (báo GM):** `index.html` khe `#khe-ho-so` (sau `#khe-lo-dat`); `main.ts` 1 dòng (`khoiTaoHoSo`, sau lô đất); `mat-cat.ts` thêm `moMatCat(a, b)` (khôi phục mặt cắt) và tham số tuỳ chọn `mau` cho `veAnhMatCat` (màu
giấy trắng cho PDF); `token.css` nhóm `--xuat-*` (màu bản in, **không** đổi theo giao diện tối; cỡ chữ/lề PDF theo pt), `--cao-ds-diem`,
`--cao-o-ghi-chu`; `vite.config.ts` `build.rolldownOptions.output.chunkFileNames: 'assets/[name]-[hash].mjs'` (chunk tải sau phải đuôi `.mjs`:
service worker đòi mọi `assets/*.js` có trong `index.html`); phụ thuộc `pdf-lib@1.17.1`, `@pdf-lib/fontkit@1.1.1`.

**Giấy phép (phương án a):** bản xuất không có FABDEM, EOX: DEM qua nguồn xuất (Mapterhorn = Copernicus GLO-30 ở Việt Nam, đã kiểm
`attribution.json`), ảnh vệ tinh chỉ khi đang dùng Esri **và** đọc được `copyrightText`; EOX → bỏ ảnh + ghi chú; độ dốc/hướng sườn (tính từ ô
FABDEM) → bỏ + ghi chú. Ghi nguồn nằm trong dải riêng dưới ảnh PNG / dưới mỗi ảnh và cuối PDF (không bị che).

**Kiểm:** `npm test` (`du-lieu-diem.test.ts`, `style-xuat.test.ts`, `bao-cao-pdf.test.ts` – cần poppler để trích chữ PDF);
`node scripts/kiem-diem-khao-sat.mjs`; `node scripts/kiem-xuat.mjs`; ca Esri: `VITE_ESRI_API_KEY=khoa-gia npm run build && XUAT_ESRI=1 node scripts/kiem-xuat.mjs`.
Mẫu: `docs/mau-xuat/`.

**Vòng 2 (06/12/2026):** bản đồ phụ có giao thức riêng – ảnh Esri `tly-anh-xuat://` (lỗi chỉ thuộc bản xuất, không đụng bộ đếm chuyển
EOX của bản đồ đang xem; từ 07/12/2026 dùng chung bộ tải `src/lop/o-ve-tinh.ts` – ô vượt vùng phủ → ô tổ tiên phóng to, mọi lần tải kể
cả ô tổ tiên vẫn qua `laUrlCam` + `redirect: 'error'`, bộ đệm riêng) và `tly-chan-xuat://` (URL cấm bị đổi sang đây trong `transformRequest` → không ra mạng, bản xuất bị từ chối).
Load + mỗi ảnh có hạn giờ (`HAN_CHO_VE_MS`); mọi nhánh lỗi dọn bản đồ phụ. Trạng thái xuất chụp một lần lúc bấm (`KhungXuat`).
Kho điểm: phần hỏng → cất bản gốc `tianliyan:diem-khao-sat:hong[:thời điểm]`; không cất được → khoá ghi tới khi người dùng "Tải dữ liệu gốc".
Thẻ Hồ sơ: hai phần gập/mở (`data-id="ho-so-diem"`, `"ho-so-xuat"`), mỗi lúc một phần.
Cửa kiểm thử (chỉ script): `window.__tianliyanThuXuat = { hanChoMs?, nguonCam? }`.
