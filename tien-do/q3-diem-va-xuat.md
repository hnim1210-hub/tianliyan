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
Đang làm (06/12/2026) – C4 + C5 xong, kiểm đạt (kiem-diem-khao-sat: tất cả; kiem-xuat 17/17; ca Esri 15/15); đang chạy hồi quy.
GM báo (07:00 UTC) người dùng chọn **B có điều chỉnh**: gộp Điểm + Xuất thành "Hồ sơ"; tablet 640–1023 (và 1024 nếu không vừa) gom
nhóm Mặt cắt / Lô đất / Hồ sơ sau "Công cụ ▾". **Đã làm:** khối `#nhom-phan-tich`, menu ở 40em–67,5em (1024 không vừa: còn 53 px
< ~80 px cần → dùng menu; từ 1080 px hiện thẳng), thẻ Hồ sơ 2 phần, script cập nhật. Đang chạy lại toàn bộ kiểm.

## Đã xong
- `src/diem-khao-sat/` (dữ liệu, kho, hiện trạng, giao diện), `src/xuat/` (style xuất, nguồn Copernicus, bản đồ phụ, la bàn ảnh, PNG, PDF,
  lưu/chia sẻ, giao diện) + test (`du-lieu-diem.test.ts`, `style-xuat.test.ts`, `bao-cao-pdf.test.ts`).
- Gắn chung (chỉ thêm): `index.html` (#khe-diem, #khe-xuat), `main.ts` (2 dòng), `mat-cat.ts` (`moMatCat`, tham số `mau`), `token.css`
  (nhóm `--xuat-*`), `vite.config.ts` (chunk tải sau `.mjs`), hợp đồng mục 15.
- Script: `scripts/kiem-xuat.mjs` (thường + `XUAT_ESRI=1`), `scripts/kiem-diem-khao-sat.mjs`.

## Bài học (gửi GM gom vào lessons.md)
- **pdf-lib + phông có bảng GSUB (ccmp) → chữ có dấu trích sai** ("Fansipan" thành "Fansịpan", "Tọa" thành "Toa"): fontkit tách
  chữ dựng sẵn thành chữ gốc + dấu rời, bảng ToUnicode ghi đè. → Cắt phông bỏ GSUB (`pyftsubset --layout-features='kern'`), chỉ dùng
  chữ dựng sẵn; test bằng `pdftotext`.
- **Chunk tải sau `assets/*.js` làm hỏng cài PWA** (service worker đòi mọi `assets/*.js` có trong index.html) → đặt đuôi `.mjs`; tệp tĩnh
  (phông) để trong `public/`, không import `?url`.
- **Thư mục con trong `public/` làm hỏng cài PWA**: vite.config chỉ đọc một cấp → tên thư mục `phong` lọt vào danh sách bộ đệm (404) → service
  worker bỏ cài, `kiem-pwa` treo không in gì. → Đọc đệ quy, chỉ lấy tệp. Khi thêm tệp tĩnh, chạy lại `kiem-pwa`.
- **Script dùng chung cổng 4173**: `vite preview` còn chạy (từ script khác) làm `kiem-pwa` báo EADDRINUSE → tắt preview trước.
- Đo "0 yêu cầu FABDEM khi xuất" phải đợi bản đồ thật tải xong (idle) trước – nếu không, ô của bản đồ thật lẫn vào số đếm.
- La bàn phủ thành ảnh `image` trên địa hình 3D bị méo theo sườn núi → vẽ chồng theo đúng phép biến hình của Marker (co dọc cos(nghiêng), xoay −hướng).

## Quyết định đã chốt (phiên Q3)
- **Mapterhorn ở Việt Nam = Copernicus GLO-30:** `https://download.mapterhorn.com/attribution.json` (151 nguồn, đọc 06/12/2026) chỉ có
  nguồn quốc gia châu Âu/Mỹ/Nhật/NZ/Úc/Rwanda/Israel…; Việt Nam chỉ có `glo30` (COPERNICUS GLO-30, giấy phép "COPERNICUS full, free and open").
  Khớp với hạn chế đã biết: Việt Nam chỉ có tới z12 (z13 404). FAQ Mapterhorn: cho phép thương mại, chỉ nhận nguồn kiểu CC-BY trở xuống.
- **Bản xuất vẽ bằng một bản đồ MapLibre phụ (ẩn ngoài màn)**, cùng khung nhìn với bản đồ thật, `preserveDrawingBuffer`. DEM của bản đồ phụ là
  một `DemSource` riêng **chạy trên luồng chính (`worker: false`)** trỏ thẳng Mapterhorn → không đi qua worker bọc FABDEM (`chon-nguon.ts` chỉ thay
  `fetch` trong worker). Cao độ, đồng mức, đổ bóng, 3D, mặt cắt trong bản xuất đều đọc từ nguồn này (dùng lại `taoBoDocCaoDo`, `layMauMatCat`).
  Lý do không chụp thẳng bản đồ thật: bản đồ thật dùng FABDEM ở Việt Nam và marker (la bàn, góc lô) là DOM, không nằm trong canvas.
- Bản xuất bỏ: ảnh EOX (kèm ghi chú), lớp độ dốc/hướng sườn (tính từ ô FABDEM – kèm ghi chú), lớp ghi nguồn FABDEM.
- **La bàn trong bản xuất:** chép SVG mặt la bàn đang hiện (giữ đúng xoay, vòng bật/tắt, ô tô sáng), gắn style tính sẵn, vẽ thành ảnh rồi đặt làm
  nguồn `image` MapLibre theo 4 góc địa lý → nằm trên mặt đất cả 2D và 3D (không viết mặt la bàn thứ hai).
- **Ghi nguồn Esri** đọc lúc xuất từ dữ liệu Esri: `copyrightText` của dịch vụ ô ảnh đang dùng (`…/World_Imagery/MapServer?f=json`, cùng token);
  đọc lỗi → báo lỗi, không xuất (tắt vệ tinh để xuất không ảnh).
- **PDF:** `pdf-lib` + `@pdf-lib/fontkit`, phông Noto Sans (OFL) cắt còn Latin + tiếng Việt (~125 KB/kiểu) đặt ở `public/phong/`.
  Mã xuất tải sau (dynamic import). `vite.config.ts`: chunk tải sau đặt đuôi `.mjs` vì service worker PWA đòi mọi `assets/*.js` phải có trong
  `index.html` (giống quy ước worker của Q2).
- **Điểm khảo sát:** localStorage `tianliyan:diem-khao-sat:v1`, bắt lỗi đầy bộ nhớ (giữ dữ liệu cũ), xin `navigator.storage.persist()`.
  Tệp JSON `{ ungDung: 'tianliyan', loai: 'diem-khao-sat', phienBan: 1, … }`; nhập tệp là "tất cả hoặc không".
  Trùng = cùng `id`, hoặc cùng tên + cùng tọa độ. Vị trí điểm: tâm la bàn → tâm lô → tâm bản đồ.
- **Hồ sơ (06/12, người dùng duyệt):** một nút "Hồ sơ", một thẻ hai phần (Điểm khảo sát, Xuất); thanh công cụ tablet dùng menu (xem hợp đồng mục 15).
- Mặt cắt "gần nhất" = mặt cắt đang hiện (`layMatCatHienTai()`); khôi phục cần thêm 1 hàm vào `mat-cat.ts` (`moMatCat(a, b)`, chỉ thêm).

