# Sổ phiên con P3 – Lớp dữ liệu

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** hoàn thiện các lớp dữ liệu để xem thế đất, thế nước: B5, B6, B7, B10 trong `GOAL.md`, cộng thêm lớp đường giao thông và khối nhà 3D.
- **Model:** Opus. **Nhánh:** `claude/p3-lop-du-lieu` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md`, `lessons.md`, `docs/hop-dong-tich-hop.md`, `HANDOFF.md` mục "Tồn đọng" (P3), file này.
- **Song song với:** P2 Giao diện (`src/giao-dien/`, thanh công cụ), P4 Tìm & đo (`src/tim-kiem/`), P5 Mặt đất trần (nguồn DEM FABDEM).
  P3 làm trong `src/lop/` và phần liên quan vệ tinh trong `src/ban-do/tao-ban-do.ts`. Nút bật/tắt lớp mới: chỉ thêm trường trạng thái
  (file chung: chỉ thêm, ghi lại trong sổ) để P2 gắn nút; trong lúc chờ có thể thêm nút tạm theo kiểu thanh công cụ hiện có.
  Nguồn DEM đổi sang FABDEM là việc của P5: P3 chỉ dùng id nguồn DEM qua `src/cau-hinh/nguon.ts`, không phụ thuộc URL cụ thể.

### Phạm vi
1. **Đồng mức (B5):** chọn khoảng cao đều 5/10/20/50 m hoặc tự động theo zoom; cứ 5 đường có 1 đường cái đậm kèm nhãn số mét;
   nhãn dễ đọc ở 3D nghiêng (không méo, không chìm); bám mặt địa hình. Giảm thời gian tải: chỉ bật/tính đồng mức sau khi địa hình
   khung nhìn đầu đã tải (đo trước/sau bằng `scripts/do-hieu-nang.mjs`, ghi `docs/hieu-nang.md`).
2. **Nước (B6):** phân biệt sông / suối / kênh / hồ / ao bằng màu + độ đậm (token); ghi chú "bản đồ không vẽ suối ≠ không có suối".
3. **Vệ tinh (B7):** khi bật vệ tinh, làm nhạt đổ bóng/đồng mức để ảnh không bệt. Sửa tồn đọng: ô Esri trả 200 nhưng không phải ảnh
   (lỗi token dạng JSON) phải tính là lỗi → chuyển EOX (`tao-ban-do.ts` ~139: chỉ OK khi content-type image/*); giữ mã HTTP/cache ô nếu được.
4. **Đường giao thông (mới):** lớp `transportation` (+ tên đường nếu hợp lý) từ OpenFreeMap, phân cấp cao tốc / quốc lộ / tỉnh lộ / đường nhỏ,
   bật/tắt được, hiện ở cả 2D và 3D, không che đồng mức và nước.
5. **Khối nhà 3D (mới, người dùng chọn OSM):** lớp `building` OpenFreeMap dùng `fill-extrusion` theo `render_height`/`render_min_height`,
   chỉ ở 3D và zoom ≥ 15, bật/tắt được, màu theo token, nhà thiếu chiều cao dùng mặc định hợp lý; khối nhà đứng đúng trên mặt địa hình.
6. **Ghi chú dữ liệu:** dòng ngắn trong app: cao độ hiện là bề mặt (gồm nhà và cây) cho tới khi có lớp mặt đất trần của P5.
7. **Ghi nguồn (B10):** đúng theo lớp đang bật. Độ rộng nét và màu lớp bản đồ lấy từ token (hết số cứng `cac-lop.ts:76,87,105`).

### Tiêu chuẩn đầu ra
- Đạt B5, B6, B7, B10 + mục 4, 5, 6 ở trên; B13 không hồi quy (không số cứng ngoài file token).
- Ảnh chụp ở 5 điểm đối chiếu (Fansipan, Đà Lạt, Hà Nội, một điểm ĐBSCL, một điểm ven biển miền Trung): 2D và 3D, có đồng mức, nước,
  đường, khối nhà (Hà Nội), vệ tinh bật — lưu `docs/anh/`.
- `npm run build` + `npm test` sạch; `scripts/kiem-bo-cuc.mjs` không lỗi.
- Không xoá file khi chưa báo GM.

### Báo cáo
Cập nhật sổ thường xuyên, commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" và nhắn GM (send_message, session_id "@parent").

## Trạng thái
_(chưa bắt đầu)_
## Quyết định đã chốt
## Vướng mắc
## Bài học
