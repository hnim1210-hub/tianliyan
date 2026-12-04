# Sổ việc nhỏ: Chỉnh độ mờ la bàn – giao phiên Q1

## Lệnh giao việc (GM ca 2, 04/12/2026)
- **Yêu cầu người dùng:** thêm chỉnh độ mờ (opacity) cho la bàn. Người dùng chọn: **mặt la bàn mờ (3 vòng + chữ), tia hướng, tâm, tay nắm và ô sơn đang tô sáng luôn rõ** (ví dụ: la bàn in trên giấy can đặt lên bản đồ).
- **Phiên:** Q1 (Opus). **Nhánh:** `claude/q1-do-mo` tạo từ `main` (c33aa65 trở đi). Không merge main.
- **Việc nhỏ, ít rủi ro:** 1 vòng chấm (CLAUDE.md mục Tiết kiệm hạn mức).

### Tiêu chuẩn đầu ra
- Thanh trượt "Độ mờ" trong thẻ la bàn (gần nút Bắc từ/Bắc thật), khoảng 20–100 %, bước 5 %, hiện số %; mặc định 100 %.
- Chỉ mặt la bàn (vòng, vạch, chữ sơn) đổi độ mờ; tia hướng, tia tọa, tâm, tay nắm, ô sơn đang tô sáng giữ rõ. Chạy ở 2D và 3D, không ảnh hưởng số đọc.
- Nhớ mức độ mờ trên máy (cơ chế nhớ trạng thái GĐ1).
- Thanh trượt dùng được bằng chạm: vùng chạm ≥ 44 px; ở màn thấp thẻ gọn không bị vỡ (thẻ gọn có thể ẩn thanh trượt); màu/cỡ theo token.
- Test (lưu/khôi phục, giới hạn 20–100) + kiểm trên app thật; build + npm test + kiem-la-ban + kiem-bo-cuc sạch.
- Ảnh `docs/anh/`: la bàn 30 % trên ảnh vệ tinh (2D và 375 px).

### Báo cáo
Ghi sổ này, push nhánh, nhắn GM "ĐÃ XONG – chờ GM chấm".

## Trạng thái
Chưa bắt đầu.
