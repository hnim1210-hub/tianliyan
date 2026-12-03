# Sổ tích hợp Giai đoạn 2 (Q1 + Q2) – giao phiên Q1

## Lệnh giao việc (GM ca 2, 02/12/2026)
- **Mục tiêu:** gộp Q1 La bàn (`claude/q1-la-ban`, đã nghiệm thu) + Q2 Mặt cắt + độ dốc (`claude/q2-mat-cat-do-doc` @0a6fdf2, đã nghiệm thu)
  thành một bản chạy tốt, sửa các lỗi tồn đọng (người dùng duyệt "sửa chung khi tích hợp").
- **Phiên:** Q1 (Opus) làm tiếp. **Nhánh:** `claude/tich-hop-gd2` tạo từ `main`, merge hai nhánh trên. Không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `lessons.md`, `GOAL.md` (C1–C3, C6, B9, B13), `docs/hop-dong-tich-hop.md`, sổ `tien-do/q1-la-ban.md` (mục Tồn đọng), `tien-do/q2-mat-cat-do-doc.md`, file này.
- Không xoá file khi chưa báo GM (file trùng chức năng sau khi gộp: liệt kê, GM hỏi người dùng).

### Phạm vi
1. **Gộp mã:** giải xung đột (index.html, main.ts, token.css, thanh-cong-cu, trang-thai, kiem-bo-cuc, hop-dong mục 11 của cả hai → đánh số lại 11/12).
2. **Một module "vùng trống" duy nhất** (`src/giao-dien/vung-trong.ts`) cho la bàn và mặt cắt (DRY), thay hai bản riêng. Yêu cầu:
   - Đo mọi lớp phủ thật (kể cả lớp `pointer-events:none`), cập nhật khi lớp phủ đổi cỡ.
   - Chạy lại sau: đặt/thả kéo, chọn điểm, dời con trỏ biểu đồ, mở/đóng/thu gọn thẻ, bật/tắt lớp, `moveend` sau xoay/nghiêng, đổi cỡ màn/xoay máy.
   - Dưới phối cảnh 3D: dịch xong **đo lại** (lặp có giới hạn), không tin panBy theo pixel.
   - **Không tự thu nhỏ (zoom out) bản đồ**; không vừa thì thu nhỏ đối tượng/thu gọn thẻ theo thứ tự đã định, tôn trọng thao tác người dùng (người dùng bấm "Mở" thì không tự thu lại), và giữ tâm + tay nắm / A, B, con trỏ trên màn.
   - Callback `moveend` không được dùng toạ độ cũ (huỷ khi có yêu cầu mới, hoặc đọc lại vị trí hiện tại).
3. **Chạm bản đồ chung:** một cơ chế (`congCuCham` của Q2) cho la bàn (chạm giữ), mặt cắt (chạm chọn A/B) và ô cao độ (GĐ1) – không giẫm nhau.
4. **Lỗi tồn đọng Q1:** chặn click sau chạm giữ phải đối chiếu pointerId; mousedown trên la bàn không chặn kéo-xoay chuột phải của MapLibre; xử lý `lostpointercapture`.
5. **Lỗi tồn đọng Q2:** 812×375 chú giải độ dốc + bảng mặt cắt bị cắt/khuất (bảng trên cùng phải dùng được ở màn ngang thấp); dấu con trỏ ở điểm B che nhãn B.
6. **Nên có:** thước tỉ lệ đè ghi nguồn @375 (lỗi có sẵn từ main, P2).

### Tiêu chuẩn đầu ra
- Q1 và Q2 vẫn đạt toàn bộ C1, C1b, C2, C3 (chạy lại test + script của cả hai).
- **Script tránh che chung** chạy tổ hợp: 375×700, 375×812, 812×375, 375×260, 768×1024, 1280×800 × 2D/3D nghiêng 60° × chuỗi thao tác
  (đặt la bàn / chọn A, B → rê con trỏ → mở/thu gọn thẻ → bật độ dốc → xoay tức thì và có hoạt ảnh → nghiêng → đổi cỡ màn) và **cả la bàn lẫn mặt cắt cùng bật**;
  đo bằng hình học (mọi lớp phủ, kể cả pointer-events:none). Đạt: tâm + tay nắm la bàn, A, B, con trỏ không bị che và nằm trong màn; zoom không tự giảm.
- C6: vùng chạm ≥ 44 px mọi phần tử tương tác; không tràn ngang; token; không hồi quy GĐ1 (kiem-bo-cuc 2 lần liền, tim-kiem, pwa, cham-3d, ban-phim-ghi-nguon, nho-trang-thai).
- `npm run build` + `npm test` sạch. Ảnh mới `docs/anh/`: la bàn + mặt cắt cùng bật ở 375, 812 ngang, 1280 nghiêng.

### Báo cáo
Cập nhật sổ này thường xuyên, commit + push nhánh `claude/tich-hop-gd2`. Xong ghi "ĐÃ XONG – chờ GM chấm" ở mục Trạng thái và nhắn GM.

## Trạng thái
**Đang làm** (02/12/2026, phiên Q1): đã gộp + sửa phần lớn; đang viết script tránh che chung.

### Đã xong
- Gộp `claude/q1-la-ban` + `claude/q2-mat-cat-do-doc@0a6fdf2` vào `claude/tich-hop-gd2` (xung đột chỉ là phần thêm của hai bên; hợp đồng: mục 11 La bàn, 12 Mặt cắt).
- **Một bộ điều phối vùng trống** `src/giao-dien/vung-trong.ts` (`layBoGiu(map)`): mỗi công cụ đăng ký `DoiTuongGiu` (hình cần lộ theo mức ưu tiên,
  co được không, tự thu gọn thẻ của mình); bộ điều phối tính MỘT lần dịch cho tất cả, **không tự thu nhỏ bản đồ**, giải bằng phản hồi dưới 3D
  (nhảy thử – đo lại thật – chọn lời giải gần vị trí ban đầu nhất, chống dao động giữa hai vùng trống), huỷ lượt cũ theo "thế hệ" (không dùng toạ độ cũ).
  Tự nghe: đổi cỡ lớp phủ (ResizeObserver), cuộn khu trên, xoay/nghiêng/đổi cỡ màn. Hàm thuần `timDichChuyen` xét từng hình riêng (khe giữa hai đối tượng được có lớp phủ).
- **Chạm chung** `src/giao-dien/cham-ban-do.ts`: chạm thường theo `congCuCham` (cao độ / mặt cắt), chạm giữ (`ganChamGiu`, la bàn) ở mọi chế độ.
- Tồn đọng Q1: chặn click đối chiếu pointerId; `mousedown` chỉ chặn nút trái (giữ chuột phải trên la bàn vẫn xoay bản đồ); `lostpointercapture`.
- Tồn đọng Q2: 812×375 biểu đồ thấp lại (token theo màn thấp) + tự cuộn bảng vào tầm nhìn; dấu con trỏ thành vòng rỗng lớn hơn A/B (không che chữ B).
- Nên có: thước tỉ lệ tối đa `--rong-thuoc-toi-da` 80 px (không đè ghi nguồn mở ở 375).
- Dấu A, B, con trỏ nằm trên mặt la bàn khi cả hai bật.
- `kiem-la-ban.mjs` 54/54, `kiem-la-ban-tranh-che.mjs` đạt (8 ca giới hạn chỗ như cũ), `kiem-mat-cat.mjs` 59/59 (2 ca giới hạn chỗ ở 375×812).

### File cần GM hỏi người dùng (trùng chức năng sau khi gộp – chưa xoá)
- `src/la-ban/vung-trong.ts`, `src/la-ban/vung-trong.test.ts`: bản cũ của Q1, nay thay bằng `src/giao-dien/vung-trong.ts` (không còn ai import).
  - 03/12: GM báo người dùng đồng ý xoá. Phiên Q1 thử `git rm` nhưng bị bộ duyệt quyền tự động của phiên chặn (đồng ý chỉ được chuyển qua GM). **Chưa xoá**: cần người dùng duyệt trực tiếp trong phiên Q1, hoặc GM/người dùng tự xoá. Đã sửa comment tham chiếu trong `src/giao-dien/vung-trong.test.ts`.

### Quyết định
- Không tự thu nhỏ bản đồ (theo lệnh). Vì vậy khi người dùng tự **mở** bảng trên màn rất chật và đoạn A–B dài hơn chỗ trống, không thể lộ cả A, B, con trỏ:
  bộ điều phối giữ theo thứ tự con trỏ + A → con trỏ + B → con trỏ; script ghi "GIỚI HẠN CHỖ" kèm số đo (bộ điều phối tự báo không vừa, zoom không giảm).

