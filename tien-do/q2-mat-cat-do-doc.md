# Sổ phiên con Q2 – Mặt cắt + độ dốc

## Lệnh giao việc (GM ca 2, 02/12/2026)
- **Mục tiêu:** mặt cắt địa hình (GOAL.md **C2**) và lớp độ dốc / hướng sườn (**C3**); giữ **C6**.
- **Model:** Opus. **Nhánh:** `claude/q2-mat-cat-do-doc` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (Giai đoạn 2 + B9, B13), `lessons.md`, `docs/hop-dong-tich-hop.md`, `docs/mat-dat-tran.md`, file này.
- **Song song với:** Q1 (la bàn, nhánh `claude/q1-la-ban`).
- **Phạm vi file:** `src/mat-cat/`, `src/do-doc/` (+ test). Gắn giao diện qua `src/main.ts` / thanh công cụ / bảng 'Lớp ▾': chỉ **thêm**, ghi trong sổ.
  Dùng hàm đọc cao độ dùng chung ở `src/cao-do/` (FABDEM ở Việt Nam), không sửa; cần thêm thì chỉ thêm và ghi sổ.
  Token mới vào file token. Không xoá file khi chưa báo GM.

### Phạm vi
1. **Mặt cắt (C2):** chọn 2 điểm (chạm), lấy mẫu cao độ dọc đường (bước theo độ phân giải dữ liệu), biểu đồ cao độ – khoảng cách;
   hiện tổng khoảng cách, cao nhất/thấp nhất, chênh cao; chạm/rê biểu đồ → đánh dấu điểm tương ứng trên bản đồ (2D và 3D);
   vùng không có dữ liệu hiện rõ. Cao độ không nhân phóng đại. Hàm lấy mẫu + thống kê tách riêng, có test.
   Để Q3 dùng sau: mặt cắt xuất được dạng dữ liệu (mảng điểm) và vẽ lại được thành ảnh; ghi vào `docs/hop-dong-tich-hop.md`.
2. **Độ dốc + hướng sườn (C3):** lớp tô màu bật/tắt trong bảng 'Lớp ▾'; độ dốc theo bậc độ, hướng sườn 8 hướng; có chú giải;
   tính đúng tỉ lệ mét/pixel theo vĩ độ; không làm hỏng hiệu năng (đo so sánh tải trước/sau, chỉ tham khảo – container không GPU).
   Hàm tính độ dốc/hướng tách riêng, có test với lưới cao độ giả.

### Tiêu chuẩn đầu ra
- Đạt C2, C3; không hồi quy giai đoạn 1 (C6).
- `npm run build` + `npm test` sạch.
- Ảnh chụp `docs/anh/`: mặt cắt qua Fansipan, lớp độ dốc + hướng sườn ở Đà Lạt, màn 375 px.

### Báo cáo
Cập nhật sổ thường xuyên (đã xong / đang làm / quyết định / bài học), commit + push. Xong: ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái
và nhắn GM (send_message tới phiên cha). Cần ý tưởng/ảnh từ Codex/Gemini thì báo GM.

## Trạng thái
Chưa bắt đầu.
