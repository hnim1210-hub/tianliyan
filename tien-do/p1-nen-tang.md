# Sổ phiên con P1 – Nền tảng

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** dựng nền tảng web Tianliyan và đạt **Cổng 0** trong `GOAL.md`.
- **Model:** Opus. **Nhánh:** `claude/p1-nen-tang` (tạo từ `main`). Chỉ push lên nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (đặc biệt Cổng 0, B1, B3, B4, B11, B12), `lessons.md`, file này.

### Phạm vi
1. Khung **Vite + TypeScript + MapLibre GL JS** (khóa cứng phiên bản mọi thư viện), `base: '/tianliyan/'` cho GitHub Pages.
2. **Workflow GitHub Actions** dựng và triển khai lên GitHub Pages khi `main` đổi (dùng `actions/deploy-pages`).
   Truyền khóa qua `vars.ESRI_API_KEY` → biến build `VITE_ESRI_API_KEY`. Không ghi khóa vào mã/log.
   Trang hiện mã commit đang chạy (G0.1). Nếu cần bật Pages trong Settings mà phiên không làm được → ghi rõ để GM nhờ người dùng.
3. **Địa hình:** nguồn Mapterhorn (terrarium; tra URL/tile size chính xác ở mapterhorn.com), đổ bóng bật/tắt, nút 2D ↔ 3D,
   phóng đại 1×–3×, nghiêng/xoay hai ngón.
4. **Chồng lớp thử tối thiểu** (P3 sẽ hoàn thiện): đồng mức bằng `maplibre-contour` (worker, dùng chung ô DEM với lớp 3D),
   lớp nước từ OpenFreeMap, ảnh vệ tinh Esri World Imagery có khóa (thiếu khóa/lỗi → EOX Sentinel-2 cloudless), ghi nguồn.
5. **Hàm đọc cao độ dùng chung** từ ô DEM gốc (không nhân phóng đại, chạy cả ở 2D) — chỉ hàm + test, giao diện để P4.
6. **Đo hiệu năng tự động** (Playwright, Chrome giả lập CPU chậm 4×) theo G0.3; lưu script + kết quả vào `docs/hieu-nang.md`.
   Lưu ý: Chromium trong container có thể vẽ WebGL bằng phần mềm → số đo có thể không đại diện; ghi rõ điều kiện đo, không tô đẹp.
7. **Hợp đồng tích hợp** `docs/hop-dong-tich-hop.md` (G0.5): id nguồn dữ liệu, thứ tự lớp, cấu trúc module (mỗi mảng một thư mục để
   P2/P3/P4 làm song song ít đụng nhau), API hàm đọc cao độ, trạng thái giao diện dùng chung, quy ước token thiết kế để P2 tiếp nhận.

### Ngoài phạm vi
Bộ thiết kế hoàn chỉnh (P2), tinh chỉnh đồng mức/nước/vệ tinh (P3), tìm kiếm + hiển thị cao độ (P4).

### Tiêu chuẩn đầu ra
- Cổng 0: G0.1, G0.2, G0.3, G0.5 (G0.4 do người dùng thử sau khi GM merge `main`).
- `npm run build` sạch, không lỗi TypeScript; có test cho hàm đọc cao độ (gồm ca Fansipan ≈ 3.143 m ± 30 m nếu lấy được dữ liệu).
- Ảnh chụp màn hình 2D và 3D (Fansipan, nghiêng tối đa, phóng đại 3×) đủ các lớp, lưu `docs/anh/`.
- Không xoá file nào khi chưa báo GM.

### Báo cáo
Cập nhật mục dưới thường xuyên, commit + push lên nhánh. Xong thì ghi "ĐÃ XONG – chờ GM chấm" ở đầu mục Trạng thái.
Bị chặn (mạng, quyền, dữ liệu) thì ghi rõ ở mục Vướng mắc, làm tiếp phần khác.

## Trạng thái
**ĐANG LÀM** (30/11/2026)
- [x] Khung Vite 8.3.8 + TypeScript 7.0.2 + MapLibre 6.18.0 + maplibre-contour 0.2.0 (khóa cứng phiên bản).
- [x] Hàm đọc cao độ dùng chung + test (`npm test`).
- [ ] Bản đồ: địa hình 3D, 2D/3D, đổ bóng, đồng mức, nước, vệ tinh.
- [ ] Workflow GitHub Pages.
- [ ] Đo hiệu năng, ảnh chụp, hợp đồng tích hợp.

## Quyết định đã chốt
- Test dùng **Node test runner** (`node --test`), không dùng vitest: `npm i vitest` lỗi npm (`edgesOut`), và Node 22 chạy thẳng TypeScript → bớt một thư viện (YAGNI).
- DEM maxzoom = 12 (Việt Nam chỉ có tới z12), ô 512 px, `encoding: terrarium`.
- Ảnh dự phòng: EOX `s2cloudless-2025_3857` (giấy phép CC BY-NC-SA 4.0 – chỉ phi thương mại).
## Vướng mắc
1. **B8 Fansipan có thể không đạt do dữ liệu (cần GM quyết).** Mapterhorn ở Việt Nam chỉ tới z12 (z13 trả 404).
   Ô z12 tại đỉnh Fansipan cao nhất **3.109,5 m** → hàm đọc ra ~3.107 m, lệch ~36 m so với 3.143 m (ngưỡng 30 m).
   Đối chiếu: ô AWS Terrain Tiles (SRTM, terrarium) z13–14 cho **3.122 m** (lệch 21 m). Lý do: DEM 30 m là ảnh
   "bề mặt" bị làm mịn đỉnh nhọn. Phương án: (a) nới tiêu chí B8 cho đỉnh nhọn; (b) đổi/kết hợp nguồn DEM;
   (c) giữ nguyên, chấp nhận không đạt. Test B8 đang để `todo` (báo rõ, không che lỗi).
2. **Nhánh mặc định của repo** đang là `claude/gracious-planck-xjydm0`, không phải `main`; **GitHub Pages chưa bật**
   (`has_pages: false`). Workflow triển khai chạy khi `main` đổi; cần người dùng: Settings → Pages → Source = GitHub Actions.
## Bài học
