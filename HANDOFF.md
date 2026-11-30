# HANDOFF: sổ giao ca GM

_Cập nhật: 30/11/2026_

## Đã xong
- Nghiên cứu công nghệ, chốt MapLibre + Mapterhorn + maplibre-contour + OSM + Esri imagery (xem `GOAL.md`).
- Áp dụng mô hình GM: `CLAUDE.md`, `GOAL.md`, `lessons.md`, `HANDOFF.md`, `.claude/settings.json` (plugin chung).

## Đang làm
- GOAL.md v2 **đã được người dùng duyệt** (30/11/2026).
- Tạo phiên P1 Nền tảng (lệnh giao: `tien-do/p1-nen-tang.md`).
- Khóa Esri **đã kiểm tra OK** (30/11/2026): style 200, ô ảnh 200 image/jpeg từ ibasemaps-api.arcgis.com. Chạy lại: Actions → "Kiem tra khoa Esri" (kết quả = commit status `kiem-tra-khoa-esri`).

## Việc chờ người dùng
- Khóa Esri cũ còn trong log 6–7 run cũ (repo công khai): đề xuất tạo khóa mới + xoá log run cũ (xoá cần người dùng đồng ý).
- Tạo **secret** `ESRI_API_KEY` (cùng giá trị biến cũ); xóa biến `vars.ESRI_API_KEY` (hỏi người dùng). Workflow kiểm khóa của GM đã đổi sang secrets (commit cục bộ, push sau khi có secret).
- Quyết G0.3 p95 khung hình: container không có GPU → đề xuất thay bằng người dùng thử MatePad (G0.4) + đo trên máy có GPU nếu có.
- Đổi nhánh mặc định repo sang `main` (đang là nhánh GM do push đầu tiên).
- Bật GitHub Pages: Settings → Pages → Source = GitHub Actions.
- Quyết B8 Fansipan: dữ liệu Mapterhorn VN chỉ z12, đỉnh đọc ~3.107 m (lệch ~36 m > 30 m).

## Đã chốt thêm
- Repo đã chuyển công khai → hosting GitHub Pages. Nhánh `main` đã tạo.
- Khóa Esri (Public application, chỉ quyền Basemaps, hạn ~11/2027, referrer: hnim1210-hub.github.io, localhost:5173, localhost:4173) đã lưu ở biến Actions `ESRI_API_KEY` (người dùng báo 30/11/2026). GM không đọc được Actions qua proxy → P1 kiểm qua bản build.

## Kế hoạch phiên con Giai đoạn 1 (chưa tạo)
| Phiên | Việc | Chạy khi | Model gợi ý |
|---|---|---|---|
| P1 Nền tảng | Khung Vite/TS/MapLibre, CI + GitHub Pages, địa hình 3D, 2D/3D, đổ bóng, chồng lớp thử (đồng mức/nước/vệ tinh tối thiểu), đo hiệu năng, viết hợp đồng tích hợp → **Cổng 0** | Ngay | Opus |
| P2 Giao diện | Bộ token thiết kế, khung UI (thanh công cụ, bảng lớp, nút bật/tắt), tablet, sáng/tối | Sau Cổng 0 | Opus |
| P3 Lớp dữ liệu | Hoàn thiện đồng mức (khoảng cao đều, đường cái, nhãn), lớp nước, ảnh vệ tinh Esri/EOX, ghi nguồn | Sau Cổng 0, song song P2 | Opus |
| P4 Tìm & đo | Tìm địa điểm (tên + tọa độ), cao độ tại điểm | Sau Cổng 0, song song P2, P3 | Sonnet |

Giai đoạn 2–3 lập kế hoạch sau khi Giai đoạn 1 nghiệm thu.

## Phiên con đang chạy
| Phiên | ID | Nhánh | Trạng thái | Vòng chấm |
|---|---|---|---|---|
| P1 Nền tảng (Opus) | session_017MdMehkGbH3zsWVMZGUwse | claude/p1-nen-tang | Vòng 2 chấm xong (fresher 4,5 + Codex): còn mốc đo tải giả, ghi nguồn che ở 641–1100 px, số cứng CSS, 404 Esri, server đo → P1 sửa (vòng cuối) | 2 |
