# Ảnh vệ tinh không mờ đi khi phóng to (nhánh `claude/ve-tinh-net`, 07/12/2026)

## Lệnh giao (GM)
Người dùng báo: bật ảnh vệ tinh, phóng to gần thì ảnh tải lại **mờ hơn**. Mục tiêu: luôn hiện ô thật nét nhất có ở chỗ đó; vượt
vùng phủ thì phóng to ô tổ tiên thật sâu nhất – không bao giờ hiện ảnh "chưa có dữ liệu", không chuyển EOX vì thiếu vùng phủ.

## Nguyên nhân (đã đo trên dịch vụ công khai services.arcgisonline.com)
- Độ sâu dữ liệu Esri khác nhau: TP.HCM, Hà Nội, Đà Nẵng tới z19; Đà Lạt, Fansipan tới z18; biển tới z13; New York tới z20.
- Vượt vùng phủ, Esri trả **200 + ảnh xám "Map data not yet available"** (2521 B, cùng một ảnh ở mọi z) → MapLibre thay ô cha nét bằng
  ảnh trống/mờ. Với `?blankTile=false` thì trả **404** – nhưng code cũ coi mọi 404 là lỗi, 3 lần liền → cả bản đồ chuyển EOX (10 m).

## Đã làm
- `src/lop/o-ve-tinh.ts` (mới): bộ tải ô dùng chung – xin ô với `blankTile=false`; 404 hoặc đúng ảnh xám (cỡ + SHA-256) = "thiếu";
  thiếu → ô tổ tiên gần nhất có thật (z−1…z−6), cắt đúng phần, phóng to bằng `OffscreenCanvas` → `ImageBitmap`; bộ đệm 48 ô tổ tiên.
  Phân loại lỗi: 404 = thiếu (không đếm); 401/403/429/498/499/5xx/200-không-phải-ảnh/lỗi mạng = lỗi. Lùi tới ≤ z10 vẫn 404 = lỗi
  (Esri phủ toàn cầu tới z13 → chắc chắn là URL/dịch vụ hỏng). Báo bộ đếm EOX ngay khi có mã trạng thái (giữ thứ tự phản hồi mạng).
- `src/ban-do/tao-ban-do.ts`: giao thức `tly-esri` dùng bộ tải trên.
- `src/xuat/chup-ban-do.ts`: giao thức `tly-anh-xuat` dùng bộ tải trên, bộ đệm riêng, mọi lần tải (kể cả ô tổ tiên) vẫn qua
  `laUrlCam` + `redirect: 'error'`.
- `src/cau-hinh/nguon.ts`: `ESRI.maxzoom` 19 → 20.
- Kiểm: `src/lop/o-ve-tinh.test.ts` (10 ca), `scripts/kiem-ve-tinh-net.mjs` (máy chủ Esri giả có ô tới z17, mở Đà Lạt z20);
  `scripts/kiem-xuat.mjs` ca Esri: ô xuất lỗi đổi 404 → 503 (404 nay là thiếu vùng phủ, không còn là lỗi).
- `docs/hop-dong-tich-hop.md` §6, §15 cập nhật.

## Kết quả
- `npm run build` OK · `npm test` 194/194.
- `kiem-ve-tinh-net.mjs`: ĐẠT hết – xin ô z20; 4 góc màn đúng 4 màu ô z17 phóng to; vẫn Esri (cả sau khi xuất); xuất PNG xong nhờ ô
  z17; 0 yêu cầu EOX; mọi yêu cầu có `blankTile=false`.
- `thu-du-phong-esri.mjs` (khóa giả): 6/6 ĐẠT (404 hết ở z12 → EOX; 403/JSON 498 → EOX; xen kẽ → giữ Esri; 0 dòng lộ khóa).
- `kiem-xuat.mjs` (thường và `XUAT_ESRI=1`): 0 lỗi · `kiem-bo-cuc.mjs`: 128 ô, 0 lỗi.

## Hạn chế / việc còn lại
- Chưa kiểm được dịch vụ có khóa (`ibasemaps-api.arcgis.com`) có nhận `blankTile=false` không (không có khóa; không khóa → 499).
  Cả hai trường hợp đều xử lý được (404 hoặc ảnh xám). Ảnh xám của dịch vụ có khóa nếu khác ảnh công khai (khác cỡ/băm) thì chưa nhận ra
  → nên kiểm trên bản GitHub Pages: phóng to Đà Lạt z20, xem tab Network ô z19/z20 trả 404 hay 200 ~2,5 KB.
- Việt Nam chưa có z20: mỗi ô z20 tốn thêm 1 yêu cầu 404 (tính vào hạn mức Esri). Hạ `ESRI.maxzoom` về 19 nếu cần tiết kiệm.

## Bài học
- Đếm thành công/lỗi phải ở **lúc có mã trạng thái**, không phải lúc đọc xong thân ảnh – lần đầu viết đếm sau `arrayBuffer()` làm ca
  "xen kẽ 404/200" và "403/200" của `thu-du-phong-esri.mjs` chuyển EOX sai.
- Ô thật có thể rất nhỏ (mặt hồ Hà Nội z18 ~2 KB) → nhận ảnh "chưa có dữ liệu" bằng băm, không bằng cỡ.
