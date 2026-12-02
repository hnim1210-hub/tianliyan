# Sổ phiên con Q2 – Mặt cắt + độ dốc

## Lệnh giao việc (GM ca 2, 02/12/2026)
- **Mục tiêu:** mặt cắt địa hình (GOAL.md **C2**) và lớp độ dốc / hướng sườn (**C3**); giữ **C6**.
- **Model:** Opus. **Nhánh:** `claude/q2-mat-cat-do-doc` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (Giai đoạn 2 + B9, B13), `lessons.md`, `docs/hop-dong-tich-hop.md`, `docs/mat-dat-tran.md`, file này.
- **Song song với:** Q1 (la bàn, nhánh `claude/q1-la-ban`).
- **Phạm vi file:** `src/mat-cat/`, `src/do-doc/` (+ test). Gắn giao diện qua `src/main.ts` / thanh công cụ / bảng 'Lớp ▾': chỉ **thêm**, ghi trong sổ.
  Dùng hàm đọc cao độ dùng chung ở `src/cao-do/` (FABDEM ở Việt Nam), không sửa; cần thêm thì chỉ thêm và ghi sổ.
  Token mới vào file token. Không xoá file khi chưa báo GM.

### Phạm vi
1. **Mặt cắt (C2):** chọn 2 điểm (chạm), lấy mẫu cao độ dọc đường (bước theo độ phân giải dữ liệu), biểu đồ cao độ – khoảng cách;
   hiện tổng khoảng cách, cao nhất/thấp nhất, chênh cao; chạm/rê biểu đồ → đánh dấu điểm tương ứng trên bản đồ (2D và 3D);
   vùng không có dữ liệu hiện rõ. Cao độ không nhân phóng đại. Hàm lấy mẫu + thống kê tách riêng, có test.
   Để Q3 dùng sau: mặt cắt xuất được dạng dữ liệu (mảng điểm) và vẽ lại được thành ảnh; ghi vào `docs/hop-dong-tich-hop.md`.
2. **Độ dốc + hướng sườn (C3):** lớp tô màu bật/tắt trong bảng 'Lớp ▾'; độ dốc theo bậc độ, hướng sườn 8 hướng; có chú giải;
   tính đúng tỉ lệ mét/pixel theo vĩ độ; không làm hỏng hiệu năng (đo so sánh tải trước/sau, chỉ tham khảo – container không GPU).
   Hàm tính độ dốc/hướng tách riêng, có test với lưới cao độ giả.

### Tiêu chuẩn đầu ra
- Đạt C2, C3; không hồi quy giai đoạn 1 (C6).
- `npm run build` + `npm test` sạch.
- Ảnh chụp `docs/anh/`: mặt cắt qua Fansipan, lớp độ dốc + hướng sườn ở Đà Lạt, màn 375 px.

### Báo cáo
Cập nhật sổ thường xuyên (đã xong / đang làm / quyết định / bài học), commit + push. Xong: ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái
và nhắn GM (send_message tới phiên cha). Cần ý tưởng/ảnh từ Codex/Gemini thì báo GM.

## Trạng thái
**ĐÃ XONG – chờ GM chấm** (02/12/2026).

Tự kiểm: `npm run build` sạch; `npm test` 94/94; B13 grep rỗng; `kiem-mat-cat` tất cả đạt; `kiem-bo-cuc` 88/88 (đã thêm bảng
mặt cắt + chú giải); hồi quy giai đoạn 1: `kiem-nho-trang-thai`, `kiem-pwa`, `kiem-cham-3d`, `kiem-tim-kiem`, `kiem-ban-phim-ghi-nguon`,
`kiem-dinh-vi`, `kiem-fabdem` đều đạt.

### Đã xong
- Hàm thuần mặt cắt `src/mat-cat/tinh-mat-cat.ts` + test (9 ca, có dữ liệu thật Fansipan); biểu đồ SVG thuần `bieu-do.ts` + test (5 ca).
- Hàm thuần độ dốc/hướng sườn `src/do-doc/tinh-do-doc.ts` (Horn, mét/điểm ảnh theo vĩ độ từng hàng) + test lưới giả (9 ca).
- Giao diện mặt cắt `src/mat-cat/mat-cat.ts` (+ css): nút "Mặt cắt", chạm A/B, dấu A/B kéo được, bảng số liệu + biểu đồ,
  rê/chạm/phím trên biểu đồ → dấu trên bản đồ 2D/3D; `layMatCatHienTai()`, `veAnhMatCat()` cho Q3.
- Lớp địa thế `src/do-doc/lop-do-doc.ts` + worker: công tắc trong "Lớp ▾", chú giải (độ dốc 6 bậc, hướng sườn dạng la bàn 8 ô).
- `src/mat-cat/giu-khu-tren.ts`: khu trên không lấn khối góc dưới ở mọi cỡ màn (sửa 32 lỗi chồng lấn do bảng mới).
- `scripts/kiem-mat-cat.mjs` (tất cả đạt) + mở rộng `scripts/kiem-bo-cuc.mjs` (88/88 ô đạt); ảnh `docs/anh/q2-*.png`.
- Ghi `docs/hop-dong-tich-hop.md` mục 11.

### Sửa file chung (chỉ thêm, GM cần biết khi gộp với Q1)
- `src/trang-thai/trang-thai.ts`: thêm `diaThe`, `congCuCham` (+ kiểu `DiaThe`, `CongCuCham`). Q1 cần chạm bản đồ thì thêm giá trị vào `CongCuCham`.
- `src/cau-hinh/nguon.ts`: `ID_NGUON.diaThe/matCat`; `THU_TU_LOP` thêm `dia-the`, `mat-cat-vien`, `mat-cat-duong`.
- `src/giao-dien/token.css`: nhóm token Q2 (cuối khối bản đồ, cuối `:root`, cuối khối tối).
- `src/giao-dien/nho-trang-thai.ts`: nhớ `diaThe` (2 dòng). `src/ban-do/tao-ban-do.ts`: `export lopNgayTren`.
- `vite.config.ts`: worker của app xuất đuôi `.mjs` (nếu `.js`, service worker PWA bỏ cài vì tưởng thiếu tệp trang chính).
- `src/tim-kiem/cao-do-diem.ts`: 1 dòng chặn chạm khi `congCuCham !== 'cao-do'`. `index.html`: 2 khe. `main.ts`: 3 dòng + 3 import.

### Đo tham khảo (container không GPU, SwiftShader – chỉ so sánh)
- Tải Đà Lạt 2D tới khi bản đồ xong: không lớp địa thế ~1,7–1,8 s; có lớp độ dốc ~3,2–3,7 s. Bật độ dốc tới khi vẽ xong ~1,9–2,2 s.
- Tính màu 1 ô 512² (Node): ~40 ms ban đầu → ~20 ms sau tối ưu (bảng tra bậc, bỏ `Math.hypot`); chạy trong web worker nên không chặn luồng chính.

### Quyết định đã chốt
- Mặt cắt lấy mẫu cách đều theo đường thẳng trên bản đồ (Web Mercator, trùng đường vẽ), bước = 1 điểm ảnh DEM tại vĩ độ
  giữa đoạn (~17,7 m ở Fansipan), tối đa 1000 điểm (đoạn dài thì giãn bước). Đọc bằng đúng `taoBoDocCaoDo` (khớp số khi chạm),
  mỗi ô xin một lần. `layMauMatCat(a, b, layO, maxzoom, kichThuocO)` nhận nguồn ô bất kỳ → Q3 truyền nguồn Copernicus cho bản xuất.
- Độ dốc: 6 bậc [5,10) [10,15) [15,20) [20,30) [30,40) ≥40°, dưới 5° không tô. Hướng sườn 8 hướng (hướng xuống dốc), chỉ tô chỗ dốc ≥ 5°.
- Bảng màu: độ dốc = một tông cam đậm dần (đã chạy bộ kiểm mù màu, ordinal PASS); hướng sườn = 8 màu phân loại theo thứ tự quanh
  vòng tròn (cặp kề nhau đều PASS, kể cả cặp Tây Bắc–Bắc).

- Thanh công cụ: nút "Mặt cắt" thêm vào `#nhom-cong-cu` từ module của Q2, công tắc địa thế thêm vào `#bang-lop` – không sửa `thanh-cong-cu.ts`.
- Màu đường mặt cắt: hồng đậm `--ban-do-mat-cat` (khác nước/đồng mức/đường); biểu đồ cùng màu để nhận ra là một.
- Ghi chú dưới biểu đồ nêu hệ số phóng trục đứng (biểu đồ luôn kéo giãn trục đứng để thấy dáng đất) và "số cao độ là thật".

### Bài học
- Chuột giả của Playwright rê qua bản đồ làm ô "cao độ tại con trỏ" (P4) hiện ra, đẩy bảng mặt cắt xuống → nhấp nhầm vào bản đồ.
  Kịch bản điện thoại phải dùng chạm thật (`hasTouch`, `touchscreen.tap`).
- `Math.hypot` chậm hơn `Math.sqrt(x*x+y*y)` nhiều lần trong vòng lặp 262 nghìn điểm ảnh.
- Thêm bảng vào khu trên làm khu trên cao tới đáy màn ở cỡ 641×800 và 375 px → phải kiểm bố cục với bảng mới mở ở trạng thái lớn nhất.
- Service worker PWA (`sw-mau.js`) coi mọi `assets/*.js` là tệp trang chính phải trỏ tới; worker mới đuôi `.js` làm cài PWA thất bại
  âm thầm (kiem-pwa treo ở `serviceWorker.ready`). → Worker mới phải đuôi `.mjs` (đã đặt trong `vite.config.ts`); thêm worker thì chạy `kiem-pwa`.
