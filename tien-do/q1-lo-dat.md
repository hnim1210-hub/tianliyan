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
**ĐÃ XONG – chờ GM chấm** (04/12/2026, phiên Q1, nhánh `claude/q1-lo-dat`).

### Đã làm
- `src/lo-dat/hinh-lo.ts` (thuần, 6 test): tâm lô = trọng tâm diện tích trên mặt phẳng chiếu cục bộ (vuông, chữ L, tam giác, < 3 góc/thẳng hàng,
  vắt qua kinh tuyến 180°); `chuanHoaLo` lọc dữ liệu lưu hỏng.
- Trạng thái chung `loDat` + nhớ trên máy (nho-trang-thai, có test); `congCuCham: 'lo-dat'`.
- `src/lo-dat/lo-dat.ts` + css: nút "Lô đất" trong Công cụ; thẻ: hướng dẫn, "Xoá góc vừa đặt", "Xong", "Đặt la bàn vào tâm lô", "Xoá lô"
  (hỏi lại ngay trong thẻ: "Xoá lô này? [Xoá] [Không]"); nút khoá khi chưa dùng được. Bản đồ: nền mờ + ranh có viền sáng (lớp MapLibre,
  bám đất 3D), dấu góc kéo được (vùng chạm ≥ 44 px, nằm trên đĩa la bàn), dấu tâm. Tắt công cụ: lô vẫn hiện, ẩn dấu góc và thẻ.
- Chạm: chạm trúng dấu (góc, la bàn, A/B) không thêm góc; điểm trên bầu trời / quá xa (3D) báo lỗi như mặt cắt; lô đã "Xong" thì chạm không thêm.
- Vùng trống: góc + tâm (theo vùng chạm 44 px) → tâm; neo = tâm lô.
- Màn thấp: thẻ bỏ dòng hướng dẫn, chỉ còn hàng nút.
- **Tablet dọc 640–1023 px:** thêm nút Lô đất làm thanh công cụ ở 800 px cần 779/728 px (xuống 2 dòng, hỏng kiem-bo-cuc). Sửa: thanh trượt
  Phóng đại gọn hơn ở khoảng này (rãnh 96 → 60 px – token `--rong-thanh-truot-gon`, ô số vừa chữ, đệm 12 → 8 px); tên + gợi ý vẫn hiện đủ.
  Thanh 800 px còn 714/728 px, một dòng. **GM xem quyết định giao diện này.**
- Hợp đồng mục 14.


### Kiểm
| Kiểm | Kết quả |
|---|---|
| build, `npm test` | sạch · 155/155 (thêm 6 test hình học lô + test nhớ lô) |
| `scripts/kiem-lo-dat.mjs` (mới, 1280 + 375 × 2D/3D) | đạt hết: vẽ 6 góc chữ L, xoá góc, chạm giữ = la bàn (không thêm góc), cao độ/mặt cắt không nhận chạm, Xong, lớp nền + ranh có vẽ, vùng chạm góc ≥ 44 px, kéo góc, tâm ≠ trung bình góc (~17 m), đặt la bàn sai 0,000 m, dấu tâm không bị che, nhớ sau tải lại, xoá có hỏi lại, nút ≥ 44 px |
| kiem-la-ban, kiem-do-mo-la-ban, kiem-nho-trang-thai | đạt hết |
| kiem-mat-cat | đạt hết (lần 1 hết giờ chờ tải ô ở một cỡ màn, chạy lại đạt) |
| kiem-bo-cuc × 2 | 0 lỗi |
| kiem-tranh-che-chung | ĐẠT 128 · GIỚI HẠN 66 · LỖI 2 – cùng loại ca 3D xoay/đổi cỡ đã báo ở tích hợp vòng 3 (375×700 3D xoay −40°, 812×375 3D → 375×812); lô đất không bật trong script này |
| Ảnh | `docs/anh/lo-dat-2d.png`, `lo-dat-3d.png`, `lo-dat-375.png` (lô chữ L + la bàn tại tâm, mặt la bàn 40 %) |
