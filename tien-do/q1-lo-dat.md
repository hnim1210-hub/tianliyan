# Sổ việc: Lô đất – giao phiên Q1

## Lệnh giao việc (GM ca 2, 04/12/2026)
- **Yêu cầu người dùng:** chế độ hiển thị lô đất. Người dùng chọn: **chạm vẽ các góc lô** (không dùng dữ liệu địa chính – VN chưa có nguồn công khai) và **tâm lô + đặt la bàn vào tâm**. Không làm: diện tích/cạnh, hướng từng cạnh, 8 cung (chưa yêu cầu – YAGNI).
- **Tiêu chuẩn:** GOAL.md **C7** (+ C6).
- **Phiên:** Q1 (Opus). **Nhánh:** `claude/q1-lo-dat` từ `main` (4da6d41 trở đi). Không merge main.
- **Phạm vi file:** `src/lo-dat/` (+ test); gắn qua Công cụ / main.ts / cham-ban-do (thêm chế độ chạm "lô đất") / vung-trong (đăng ký đối tượng giữ nếu cần) – chỉ thêm, ghi sổ. Token mới vào token.css. Không xoá file khi chưa báo GM.

### Tiêu chuẩn đầu ra
1. Công cụ "Lô đất" trong menu Công cụ: chạm các góc → đa giác; kéo chỉnh góc (vùng chạm ≥ 44 px); "Xoá góc vừa đặt"; "Xong" đóng lô; "Xoá lô" có hỏi lại.
2. Viền + nền mờ ở 2D và 3D, bám mặt đất (lớp MapLibre, không lơ lửng).
3. Tâm lô = trọng tâm diện tích đa giác trên mặt phẳng chiếu đúng (lô lõm hình chữ L vẫn ra tâm đúng; test với hình vuông, chữ L, tam giác); hiện dấu tâm.
4. Nút "Đặt la bàn vào tâm lô": la bàn đặt đúng tâm (sai < 0,5 m), dùng lại module la bàn.
5. Chạm không giẫm nhau: ở chế độ lô đất, chạm thêm góc; chạm giữ vẫn đặt la bàn; mặt cắt/cao độ không nhận chạm lúc vẽ lô.
6. Nhớ lô trên máy (nho-trang-thai); tải lại vẫn còn.
7. Không che: dùng bộ điều phối vùng trống; thẻ lô gọn trên màn thấp.
8. build + npm test + kiem-la-ban + kiem-mat-cat + kiem-bo-cuc sạch; script mới kiem-lo-dat (app thật, 375 + 1280, 2D/3D). Ảnh docs/anh/lo-dat-*.png (lô chữ L + la bàn tại tâm, 2D, 3D, 375).

### Báo cáo
Ghi sổ, push nhánh, nhắn GM "ĐÃ XONG – chờ GM chấm".

## Trạng thái
Chưa bắt đầu.
