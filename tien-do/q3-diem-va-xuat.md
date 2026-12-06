# Sổ phiên con Q3 – Điểm khảo sát + Xuất PNG/PDF

## Lệnh giao việc (GM ca 2, 06/12/2026)
- **Mục tiêu:** GOAL.md **C4** (điểm khảo sát) và **C5** (xuất PNG + PDF), giữ **C6**. Người dùng duyệt thêm: lưu và in cả **lô đất + tâm lô**.
- **Model:** Opus. **Nhánh:** `claude/q3-diem-va-xuat` từ `main` (58ded39 trở đi). Không merge main. Mỗi lúc chỉ phiên này chạy (tiết kiệm hạn mức).
- **Đọc trước:** `CLAUDE.md`, `lessons.md`, `GOAL.md` (C4, C5, C6, mục "Góp ý Codex soi", quyết định giấy phép phương án a), `docs/hop-dong-tich-hop.md` (mục 3, 6, 7, 11 La bàn – `layKetQuaDoHuong()`/`KetQuaDoHuong`, 12 Mặt cắt – `layMatCatHienTai()`/`veAnhMatCat()`/`layMauMatCat(a,b,layO)`, 13 phần chung – bộ điều phối vùng trống + chạm chung, 14 Lô đất), file này.
- **Phạm vi file:** `src/diem-khao-sat/`, `src/xuat/` (+ test). Gắn qua Công cụ / main.ts / trạng thái chung: chỉ thêm, ghi sổ. Dùng lại module có sẵn (la bàn, mặt cắt, lô, vùng trống, chạm chung, nhớ trạng thái) – không viết bản thứ hai. Token mới vào token.css. Không xoá file khi chưa báo GM.

### Tiêu chuẩn đầu ra
**C4 – Điểm khảo sát**
1. Lưu điểm: tên, ghi chú, tọa độ, cao độ (nguồn chung), kết quả hướng la bàn nếu có (góc, loại bắc, độ lệch, ngày, WMM2025, sơn 3 vòng, sơn tọa), lô đất nếu có (góc + tâm), mặt cắt gần nhất nếu có, ngày tạo.
2. Danh sách điểm: bay tới, sửa, xoá (hỏi lại); bay tới khôi phục la bàn/lô/mặt cắt đã lưu.
3. Lưu trên máy (IndexedDB hoặc localStorage có kiểm dung lượng); nhắc sao lưu.
4. Xuất/nhập JSON có số phiên bản; nhập tệp hỏng báo lỗi rõ, không mất dữ liệu cũ; trùng thì hỏi giữ/ghi đè. Test đủ.
**C5 – Xuất**
5. PNG: khung bản đồ hiện tại + la bàn + lô + tọa độ + ghi nguồn đúng lớp đang dùng.
6. PDF A4 tiếng Việt (nhúng phông đủ dấu): ảnh 2D và 3D, tọa độ, cao độ, hướng 3 vòng (loại bắc, độ lệch, WMM), lô + tâm lô, mặt cắt (ảnh + số liệu) nếu có, ghi chú, ghi nguồn + giấy phép.
7. **Giấy phép (phương án a, bắt buộc):** bản xuất KHÔNG có FABDEM, EOX. Cao độ/đồng mức/3D/mặt cắt trong bản xuất lấy Copernicus qua Mapterhorn (kiểm Mapterhorn ở Việt Nam là Copernicus, ghi trong sổ). Đang dùng EOX → bỏ ảnh vệ tinh khỏi bản xuất kèm ghi chú. Esri: ảnh tĩnh, ghi "Powered by Esri" + nguồn đọc từ dữ liệu Esri (hiện "Esri, Vantor, Earthstar Geographics, and the GIS User Community"), không bị che. Copernicus đúng mẫu: "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved"; © OpenStreetMap contributors. Có test/kiểm chứng bản xuất không gọi ô FABDEM/EOX.
8. Chạy trên tablet: chụp WebGL (preserveDrawingBuffer hoặc chụp sau render), ô khác nguồn (CORS) không làm hỏng canvas, lưu/chia sẻ tệp (Web Share/Download); thiếu ảnh hoặc ghi nguồn thì báo lỗi rõ, không xuất bản thiếu.
**C6**
9. Nút ≥ 44 px, không tràn 375–1280, không che (dùng bộ điều phối vùng trống), token, không hồi quy GĐ1/GĐ2 (kiem-la-ban, kiem-mat-cat, kiem-lo-dat, kiem-bo-cuc ×2, tim-kiem, pwa, nho-trang-thai).
10. build + npm test sạch; script mới kiem-diem-khao-sat + kiem-xuat (app thật). Mẫu xuất lưu `docs/mau-xuat/` (1 PNG + 1 PDF) và ảnh giao diện `docs/anh/q3-*.png`.

### Báo cáo
Cập nhật sổ thường xuyên (đã xong / đang làm / quyết định / bài học), commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" ở Trạng thái và nhắn GM. Cần ảnh/ý tưởng thì báo GM.

## Trạng thái
Chưa bắt đầu.
