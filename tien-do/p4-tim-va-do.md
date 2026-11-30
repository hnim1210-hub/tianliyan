# Sổ phiên con P4 – Tìm & đo

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** tìm địa điểm (B2) và hiện cao độ tại điểm (B8).
- **Model:** Sonnet. **Nhánh:** `claude/p4-tim-va-do` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (B2, B8, B9, B13), `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** P2 (giao diện, nhánh `claude/p2-giao-dien`). P2 sẽ ghi khe cắm bố cục cho ô tìm kiếm + ô cao độ vào
  `docs/hop-dong-tich-hop.md` trên nhánh của P2 — đọc bằng `git fetch origin claude/p2-giao-dien` + `git show`. Chưa có thì
  làm logic + giao diện tối thiểu dùng token sẵn có, để ráp sau.
- Chỉ làm trong `src/tim-kiem/` (+ test) và 1 dòng gọi khởi tạo trong `src/main.ts`. Dùng hàm đọc cao độ dùng chung ở `src/cao-do/` (không sửa).
  File chung (`trang-thai.ts`, `nguon.ts`): chỉ **thêm**, ghi lại trong sổ.

### Phạm vi
1. **Tìm theo tên (B2):** Nominatim, chỉ gửi khi bấm Enter/nút Tìm (không gợi ý khi gõ), ≤ 1 yêu cầu/giây, ghi nguồn OSM/Nominatim;
   tiếng Việt có dấu và không dấu ("Đà Lạt", "da lat"); nhiều kết quả thì cho chọn; lỗi mạng báo rõ.
2. **Tìm theo tọa độ (B2):** số thập phân ("22.3033, 103.775") và độ-phút-giây có N/S/E/W; báo lỗi rõ khi sai phạm vi; chạy không cần mạng.
   Tách hàm phân tích tọa độ thuần + test đầy đủ (thứ tự lat/lng, bán cầu, giới hạn, định dạng sai).
3. **Cao độ tại điểm (B8):** chạm (tablet) hoặc rê chuột (máy tính) hiện cao độ (m) + tọa độ; dùng hàm đọc cao độ dùng chung
   (không nhân phóng đại, chạy cả 2D); vùng không có dữ liệu hiện rõ "không có dữ liệu". Chạm không được cản kéo/xoay bản đồ.
4. Màu/kích thước chỉ dùng token (B13); vùng chạm ≥ 44 px (B9).

### Tiêu chuẩn đầu ra
- Đạt B2, B8 (ngưỡng: ≤ 30 m vùng thoải, ≤ 50 m đỉnh nhọn; Fansipan là đỉnh nhọn).
- Test cho phân tích tọa độ và tìm kiếm (giả lập Nominatim, không gọi mạng trong test).
- `npm run build` + `npm test` sạch; ảnh chụp tìm "da lat" và chạm hiện cao độ ở Fansipan lưu `docs/anh/`.
- Không xoá file khi chưa báo GM.

### Báo cáo
Cập nhật sổ thường xuyên, commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái và nhắn GM (send_message tới phiên cha).

## Trạng thái
_(chưa bắt đầu)_
## Quyết định đã chốt
## Vướng mắc
## Bài học
