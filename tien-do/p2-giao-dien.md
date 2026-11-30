# Sổ phiên con P2 – Giao diện

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** bộ thiết kế chung + giao diện hoàn chỉnh, dùng tốt trên tablet MatePad 11.5S (dọc ~800–920 px, ngang ≥ 1280 px).
- **Model:** Opus. **Nhánh:** `claude/p2-giao-dien` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (B3, B9, B10, B13, N1–N4), `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** P4 (tìm kiếm + cao độ tại điểm, thư mục `src/tim-kiem/`). P3 (lớp dữ liệu) có thể khởi động sau.
  Không sửa `src/lop/`, `src/cao-do/`, `src/tim-kiem/`. Chừa chỗ trong bố cục cho ô tìm kiếm + ô hiện cao độ của P4
  (ghi rõ vị trí/kích thước/khe cắm trong `docs/hop-dong-tich-hop.md` mục giao diện, push sớm để P4 theo).
- File chung (`src/trang-thai/trang-thai.ts`, `src/cau-hinh/nguon.ts`): chỉ **thêm** trường/hằng mới, không đổi/xoá cái cũ; ghi lại thay đổi trong sổ.

### Phạm vi
1. **Bộ thiết kế (B13):** mọi màu, cỡ chữ, khoảng cách, bo góc, bóng, độ rộng nét lấy từ token trong một nguồn; giao diện sáng/tối (N1).
   Áp token cho cả nút sẵn của MapLibre (zoom, la bàn, ghi nguồn, vòng focus, bo góc).
2. **Thanh công cụ thật** thay thanh tạm: nút 2D/3D rõ nghĩa (người dùng biết đang ở chế độ nào và bấm sẽ sang chế độ nào),
   nhóm bật/tắt lớp (đổ bóng, đồng mức, nước, vệ tinh), thanh trượt phóng đại (chỉ ở 3D), không nhảy bố cục khi đổi 2D/3D.
3. **Tablet (B9):** vùng chạm ≥ 44×44 px cho mọi phần tử bấm được (kể cả link ghi nguồn: dùng padding/vùng chạm ẩn, không
   line-height 44 làm khung ghi nguồn cao bất thường); không chồng lấn, không tràn ngang ở 375–1280 px, cả dọc lẫn ngang.
4. **Nhớ trạng thái (N2):** lưu vị trí, chế độ 2D/3D, góc nghiêng, các lớp đang bật (localStorage, bọc try/catch);
   mở link hash thiếu góc nghiêng ở chế độ 3D không được ra bản đồ phẳng.
5. **N4:** thanh tỷ lệ + mũi tên chỉ Bắc. **N3 (PWA)** nếu kịp: chỉ lưu sẵn phần giao diện.
6. Dùng skill/plugin giao diện có sẵn (unslop, vectorlab-ux-skills) để tự soát trước khi báo xong.

### Tiêu chuẩn đầu ra
- Đạt B9, B13 (kiểm: tìm trong `src/` ngoài file token không còn mã màu/px viết cứng), N1, N2, N4; B3 không hồi quy.
- `npm run build` + `npm test` sạch; script kiểm bố cục tự động (mở rộng `scripts/kiem-bo-cuc.mjs`) cho 375, 641, 800, 920, 1024, 1100, 1280,
  sáng/tối, 2D/3D, ghi nguồn mở/đóng → 0 chồng lấn, 0 tràn, 0 phần tử < 44 px.
- Ảnh chụp sáng + tối ở 800×1280 và 1280×800 lưu `docs/anh/`.
- Không xoá file khi chưa báo GM.

### Báo cáo
Cập nhật sổ thường xuyên, commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái và nhắn GM (send_message tới phiên cha).

## Trạng thái
_(chưa bắt đầu)_
## Quyết định đã chốt
## Vướng mắc
## Bài học
