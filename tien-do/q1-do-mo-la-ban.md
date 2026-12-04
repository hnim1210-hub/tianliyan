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
**ĐÃ XONG – chờ GM chấm** (04/12/2026, phiên Q1, nhánh `claude/q1-do-mo`).

### Đã làm
- Trạng thái chung `doMoLaBan` (%, mặc định 100) trong `src/trang-thai/trang-thai.ts`; `chuanHoaDoMo()` kẹp 20–100, làm tròn bước 5.
  Nhớ trên máy bằng cơ chế GĐ1 (`nho-trang-thai.ts`, thêm vào TRUONG_NHO; dữ liệu ngoài khoảng → kẹp, sai kiểu → bỏ).
- Thẻ la bàn (`la-ban.ts`): thanh trượt "Độ mờ" ngay dưới nút Bắc từ/Bắc thật · Địa/Nhân/Thiên, cùng kiểu thanh "Phóng đại độ cao"
  (`nhom thanh-truot`, token `--rong-thanh-truot`, `--nut-toi-thieu`), hiện số "30 %". Nằm trong phần chi tiết: thẻ gọn (và màn thấp) ẩn nó.
- CSS (`la-ban.css`): biến `--la-ban-do-ro` trên `.lb-dau`; chỉ nền quạt, chữ sơn (trừ ô hướng/tọa đang tô), viền, vạch bắc, chữ thập,
  lòng la bàn đổi độ mờ. Tia hướng/tọa, tâm, tay nắm, ô sơn tô sáng giữ rõ. Chạy cả 2D và 3D; không đụng tới số đọc.

### Kiểm
| Kiểm | Kết quả |
|---|---|
| build, `npm test` | sạch · 148/148 (thêm test nhớ/kẹp/làm tròn/sai kiểu) |
| `scripts/kiem-do-mo-la-ban.mjs` (mới, app thật, 1280 và 375) | 18/18 đạt: 20–100 bước 5, mặc định 100; vùng chạm 46/44 px; mặt 0,3 – tô sáng/tia/tâm/tay nắm 1; số đọc không đổi; 3D; không dưới 20; tải lại nhớ 30 % |
| `kiem-la-ban.mjs` | đạt hết |
| `kiem-bo-cuc.mjs` | 88 ô · 0 lỗi |
| `kiem-nho-trang-thai.mjs` | tất cả đạt |
| Ảnh | `docs/anh/la-ban-do-mo-30-ve-tinh.png` (2D 1280, ảnh vệ tinh), `docs/anh/la-ban-do-mo-30-375.png` |

Ghi chú: môi trường kiểm không có khoá Esri nên ảnh vệ tinh là nguồn dự phòng (EOX, có thông báo "ảnh vệ tinh dự phòng").

### Sửa sau chấm (GM 04/12, góp ý Gemini qua người dùng)
1. Tia tọa có viền sáng (casing) bên dưới nét đứt: token `--ban-do-la-ban-tia-vien`, `--la-ban-net-tia-vien` → rõ trên rừng tối và nền sáng.
2. Chữ sơn mờ chậm hơn nền: độ rõ chữ = max(√mức, sàn 0,6 – token `--la-ban-do-ro-chu-toi-thieu`); ở 30 %: nền 0,3, chữ 0,6. Khi đang mờ (< 100 %)
   chữ có quầng sáng (`paint-order: stroke`, token `--ban-do-la-ban-quang-chu`, `--la-ban-net-quang-chu`); 100 % giữ nguyên như cũ.
3. Hàng thanh trượt kéo đủ bề ngang thẻ (1280: 355/356, 375: 294/295 px).
Kiểm lại: npm test 148/148; kiem-do-mo-la-ban 24/24 (thêm kiểm chữ 0,6 + quầng, viền tia tọa, mép phải); kiem-la-ban đạt hết; ảnh 30 % mới (2D 1280 + 375).
