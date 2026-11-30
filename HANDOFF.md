# HANDOFF: sổ giao ca GM

_Cập nhật: 30/11/2026_

## Đã xong
- Nghiên cứu công nghệ, chốt MapLibre + Mapterhorn + maplibre-contour + OSM + Esri imagery (xem `GOAL.md`).
- Áp dụng mô hình GM: `CLAUDE.md`, `GOAL.md`, `lessons.md`, `HANDOFF.md`, `.claude/settings.json` (plugin chung).

## Đang làm
- Bản nháp tiêu chuẩn đầu ra Giai đoạn 1 (`GOAL.md`) → chờ Codex soi + người dùng duyệt.

## Việc chờ người dùng
- Đăng nhập Codex (để soi kế hoạch).
- Chọn nơi chạy web (repo đang Private → GitHub Pages cần gói trả phí).
- Repo chưa có nhánh `main` (repo trống) → cần tạo.

## Kế hoạch phiên con (Giai đoạn 1 + 2), chưa tạo
| Mã | Việc | Phụ thuộc | Model gợi ý |
|---|---|---|---|
| T1 | Khung dự án Vite/TS/MapLibre, CI, triển khai | – | Opus |
| T2 | Bộ thiết kế + khung giao diện | T1 | Opus |
| T3 | Địa hình, đổ bóng, 2D/3D, phóng đại | T1 | Opus |
| T4 | Đồng mức 2D + 3D | T3 | Opus |
| T5 | Lớp nước + ảnh vệ tinh | T3 | Sonnet |
| T6 | Tìm kiếm, cao độ tại điểm | T2, T3 | Sonnet |
| T7 | La bàn 24 sơn Tam Hợp + độ lệch từ (GĐ2) | T2, T3 | Opus |
| T8 | Thử nghiệm dòng chảy D8 (GĐ3) | T3 | Fable |
| T9 | Lưu điểm + xuất ảnh/PDF (GĐ2) | T2 | Sonnet |

## Phiên con đang chạy
_(chưa có)_
