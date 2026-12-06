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
**ĐÃ XONG – chờ GM chấm vòng 3 (cuối)** (06/12/2026).
Tự kiểm vòng 3: npm test 184 đạt; kiem-diem-khao-sat tất cả đạt (khoá kho chỉ mở khi xác nhận "Tôi đã lưu bản gốc"); kiem-xuat bản
phát hành tất cả đạt (cửa kiểm thử bị bỏ qua); kiem-xuat bản kiểm thử (`VITE_CUA_KIEM_THU=1`) tất cả đạt (chặn URL cấm 0 yêu cầu ra mạng,
quá hạn + dọn); XUAT_ESRI=1 tất cả đạt; kiem-bo-cuc 128 ô 0 lỗi.

### Lỗi vòng 2 và cách sửa
| # | Lỗi | Sửa |
|---|---|---|
| 1 | Chặn URL phân biệt hoa/thường, theo redirect | `laUrlCam`/`timUrlCam` so sau khi giải mã % + viết thường; ảnh xuất `fetch(..., { redirect: 'error' })` + kiểm URL cuối |
| 2 | Cửa kiểm thử có ở bản phát hành | Chỉ khi `VITE_CUA_KIEM_THU=1` lúc build; `__tianliyan.coCuaThuXuat` cho script biết; bản thường kiểm cửa bị bỏ qua |
| 3 | Bấm tải bản gốc đã mở khoá; giá trị rỗng | Mở khoá chỉ qua nút "Tôi đã lưu bản gốc" (hiện sau khi bấm tải); giá trị rỗng không khoá, báo rõ |
| 4 | Chụp trạng thái sau await import / giải mã | `chup-trang-thai.ts` (tải cùng app) chụp đồng bộ lúc bấm, gồm bản chép SVG la bàn + cỡ; giải mã sau |
| 5 | Xác nhận nhập dùng phân loại cũ | Giữ điểm đọc từ tệp, phân loại lại theo danh sách lúc xác nhận |
| nên | Map lỗi đồng bộ để lại div; hạn giờ Esri/la bàn; mã ↔ chỗ chồng chéo; @375 nút tệp dưới dải mờ | Dọn khung + LoiXuat; `AbortSignal.timeout` 15 s, giải mã la bàn hạn 15 s; `chongCheo` + câu báo; nút tệp đặt trên danh sách |

### Lỗi vòng 1 và cách sửa
| # | Lỗi | Sửa |
|---|---|---|
| 1 (High) | Ô xuất dùng chung giao thức `tly-esri` + bộ đếm chuyển EOX của bản đồ đang xem | Bản xuất có giao thức riêng `tly-anh-xuat://` (style-xuat đổi tiền tố; mọi lỗi HTTP kể cả 404 / không phải ảnh = lỗi của bản đồ phụ). Kiểm: Esri giả 404 khi xuất → bản xuất báo thiếu ảnh, bản đồ đang xem vẫn Esri, 0 yêu cầu EOX |
| 2 (High) | Hàng rào chỉ ghi URL cấm | `bienDoiYeuCauXuat`: URL cấm → `tly-chan-xuat://` (giao thức luôn lỗi, không ra mạng) + từ chối. Kiểm: chèn nguồn EOX qua cửa kiểm thử `window.__tianliyanThuXuat` → 0 yêu cầu EOX, báo "đã chặn" |
| 3 (High) | Load bản đồ phụ không hạn giờ; xoá lỗi khởi động | Hạn giờ cho cả load và từng ảnh; lỗi tích luỹ từ lúc khởi động đều chặn xuất; mọi nhánh lỗi gọi `huy()` (dọn bản đồ phụ). Kiểm: treo OpenFreeMap + hạn 4 s → "quá lâu", `.xuat-khung-an` = 0 |
| 4 (High) | Kho hỏng, cách ly thất bại → kho rỗng ghi đè bản gốc | `docKho` cất bản gốc (không đè bản dự phòng cũ) cả khi chỉ vài điểm hỏng; cất không được → `khoaGhi` + nút "Tải dữ liệu gốc"; tải xong mới mở khoá. Test + kiem-diem ca 6b |
| 5 (Medium) | Style/điểm chụp trước, camera đọc sau | `chuanBi` chụp đồng bộ một lần lúc bấm: trạng thái, style, khung (`KhungXuat`), SVG la bàn |
| 6 (Medium) | Nhiều dòng trùng một điểm → ghi đè lặng lẽ dòng cuối | `phanLoaiNhap` dùng dòng ĐẦU, dòng lặp vào `thua` (kể cả lặp điểm mới), báo trong câu hỏi + kết quả |
| 7 (Medium) | Thiếu câu miễn trừ Copernicus | `MIEN_TRU_COPERNICUS` trong mục giấy phép PDF (test + kiem-xuat) |
| 8 | La bàn 2D bị cắt; mặt cắt tách trang | Ảnh PDF đặt tâm vào vị trí chính; mặt cắt giữ tiêu đề + số liệu + biểu đồ một khối |
| 9 | "Toạ" | Thống nhất "tọa" trong mã/sổ/hợp đồng Q3 |
| 10 | Không la bàn bỏ trống | "Chưa đo hướng (chưa đặt la bàn)" trong PDF và PNG |
| 11 | @375 ô tìm kiếm khuất, phần Xuất bị dải mờ cắt | Thẻ Hồ sơ hai phần gập/mở (mỗi lúc một phần, mặc định Điểm): thẻ ngắn, ô tìm kiếm hiện (ảnh q3-diem-375x812.png) |

### Kết quả tự kiểm vòng 1 (trước khi sửa)
| Kiểm | Kết quả |
|---|---|
| `npm run build`, `npm test` | sạch; 178 test đạt (gồm du-lieu-diem, style-xuat, bao-cao-pdf – trích chữ PDF bằng poppler) |
| `kiem-diem-khao-sat` | tất cả đạt (lưu đủ trường, tải lại, bay tới khôi phục la bàn/lô/mặt cắt, sửa, xoá hỏi lại, JSON phiên bản, tệp hỏng, trùng giữ/ghi đè, bộ nhớ đầy, 375 + 667×375) |
| `kiem-xuat` (EOX) | tất cả đạt: PDF A4 nhúng phông, chữ Việt trích đúng, 0 yêu cầu FABDEM/EOX khi xuất, có ô Mapterhorn; PNG đúng khung + dải ghi nguồn; chặn Mapterhorn → báo lỗi; 375 px |
| `XUAT_ESRI=1 kiem-xuat` (Esri giả, build khóa giả) | 15/15: "Powered by Esri · <copyrightText>", Esri không trả ghi nguồn → từ chối |
| `kiem-bo-cuc` | 128 ô, 0 lỗi (luật mới: tablet gom nhóm phân tích sau "Công cụ ▾"; thêm ô thẻ Hồ sơ mở) |
| `kiem-pwa`, `kiem-nho-trang-thai`, `kiem-tim-kiem`, `kiem-la-ban`, `kiem-la-ban-tranh-che`, `kiem-mat-cat`, `kiem-lo-dat` | đạt |
| `kiem-tranh-che-chung` | 125 đạt, 1 lỗi: 375×700 3D xoay hoạt ảnh −40° (tâm la bàn, tay nắm, B ra ngoài màn). **Có sẵn trên main** (main chạy cùng script: 2 lỗi – ca này + 812×375 xoay máy) → không phải hồi quy Q3 |
| B13 grep màu/px | rỗng |

Mẫu: `docs/mau-xuat/bao-cao-mau.pdf`, `docs/mau-xuat/anh-mau.png`; ảnh `docs/anh/q3-*.png`.

### Tồn đọng / ghi chú cho người chấm
- La bàn trong ảnh xuất vẽ đúng phép biến hình Marker (như màn hình), không phủ lên địa hình.
- Mặt cắt "gần nhất" = mặt cắt đang hiện lúc lưu/xuất.
- "Bay tới" ghi đè lô đang vẽ (nếu điểm có lô) – lô cũ không tự lưu.
- Chưa thử trên MatePad thật (cloud không có GPU) – cần người dùng thử Tải về / Chia sẻ.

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

