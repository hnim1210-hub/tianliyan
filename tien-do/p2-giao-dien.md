# Sổ phiên con P2 – Giao diện

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** bộ thiết kế chung + giao diện hoàn chỉnh, dùng tốt trên tablet MatePad 11.5S (dọc ~800–920 px, ngang ≥ 1280 px).
- **Model:** Opus. **Nhánh:** `claude/p2-giao-dien` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (B3, B9, B10, B13, N1–N4), `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** P4 (tìm kiếm + cao độ tại điểm, thư mục `src/tim-kiem/`). P3 (lớp dữ liệu) có thể khởi động sau.
  Không sửa `src/lop/`, `src/cao-do/`, `src/tim-kiem/`. Chừa chỗ trong bố cục cho ô tìm kiếm + ô hiện cao độ của P4
  (ghi rõ vị trí/kích thước/khe cắm trong `docs/hop-dong-tich-hop.md` mục giao diện, push sớm để P4 theo).
- File chung (`src/trang-thai/trang-thai.ts`, `src/cau-hinh/nguon.ts`): chỉ **thêm** trường/hằng mới, không đổi/xoá cái cũ; ghi lại thay đổi trong sổ.

### Phạm vi
1. **Bộ thiết kế (B13):** mọi màu, cỡ chữ, khoảng cách, bo góc, bóng, độ rộng nét lấy từ token trong một nguồn; giao diện sáng/tối (N1).
   Áp token cho cả nút sẵn của MapLibre (zoom, la bàn, ghi nguồn, vòng focus, bo góc).
2. **Thanh công cụ thật** thay thanh tạm: nút 2D/3D rõ nghĩa (người dùng biết đang ở chế độ nào và bấm sẽ sang chế độ nào),
   nhóm bật/tắt lớp (đổ bóng, đồng mức, nước, vệ tinh), thanh trượt phóng đại (chỉ ở 3D), không nhảy bố cục khi đổi 2D/3D.
3. **Tablet (B9):** vùng chạm ≥ 44×44 px cho mọi phần tử bấm được (kể cả link ghi nguồn: dùng padding/vùng chạm ẩn, không
   line-height 44 làm khung ghi nguồn cao bất thường); không chồng lấn, không tràn ngang ở 375–1280 px, cả dọc lẫn ngang.
4. **Nhớ trạng thái (N2):** lưu vị trí, chế độ 2D/3D, góc nghiêng, các lớp đang bật (localStorage, bọc try/catch);
   mở link hash thiếu góc nghiêng ở chế độ 3D không được ra bản đồ phẳng.
5. **N4:** thanh tỷ lệ + mũi tên chỉ Bắc. **N3 (PWA)** nếu kịp: chỉ lưu sẵn phần giao diện.
6. Dùng skill/plugin giao diện có sẵn (unslop, vectorlab-ux-skills) để tự soát trước khi báo xong.

### Tiêu chuẩn đầu ra
- Đạt B9, B13 (kiểm: tìm trong `src/` ngoài file token không còn mã màu/px viết cứng), N1, N2, N4; B3 không hồi quy.
- `npm run build` + `npm test` sạch; script kiểm bố cục tự động (mở rộng `scripts/kiem-bo-cuc.mjs`) cho 375, 641, 800, 920, 1024, 1100, 1280,
  sáng/tối, 2D/3D, ghi nguồn mở/đóng → 0 chồng lấn, 0 tràn, 0 phần tử < 44 px.
- Ảnh chụp sáng + tối ở 800×1280 và 1280×800 lưu `docs/anh/`.
- Không xoá file khi chưa báo GM.

### Báo cáo
Cập nhật sổ thường xuyên, commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái và nhắn GM (send_message tới phiên cha).

## Trạng thái
**ĐÃ XONG – chờ GM chấm** (30/11/2026, nhánh `claude/p2-giao-dien`).

### Đã xong
| Hạng mục | Kết quả | Cách kiểm |
|---|---|---|
| Khe cắm P4 | `#khe-tim-kiem`, `#khe-cao-do` + lớp `.nut/.o-nhap/.the/.chu-phu/.chu-loi` + token cho P4 | `docs/hop-dong-tich-hop.md` mục 10 (push sớm, đã báo GM) |
| B13 token | Mọi màu/cỡ chữ/khoảng cách/bo góc/bóng/nét trong `token.css`; nút MapLibre (zoom, ghi nguồn, thước, focus) theo token | `grep -rnE "#[0-9a-fA-F]{3,8}\b\|rgba?\(\|[0-9]+px" src --include=*.ts --include=*.css \| grep -v token.css` → rỗng |
| N1 sáng/tối | Nút giao diện (biểu tượng nửa tròn) xoay vòng Tự động → Sáng → Tối; tự động theo máy; màu bản đồ giữ nguyên | ảnh `docs/anh/giao-dien-*-sang/toi.png`; test `tinhGiaoDien` |
| Thanh công cụ | [2D\|3D] hai nút (nút đang chọn tô màu nhấn) · Lớp: Đổ bóng/Đồng mức/Nước/Vệ tinh · Phóng đại ×1–3 (2D: khóa + mờ, vẫn chiếm chỗ) · Giao diện | kiểm bố cục: vị trí nút 2D = 3D |
| B9 tablet | 0 chồng lấn, 0 ra ngoài màn, 0 tràn, 0 phần tử < 44 px, tương phản ≥ 4,5 | `node scripts/kiem-bo-cuc.mjs` → 80 ô, 0 lỗi (375×700, 667×375, 641×800, 800×1280, 920×1280, 1024×768, 1100×800, 1280×800 × sáng/tối × 2D/3D × ghi nguồn × công cụ gọn/mở) |
| N2 nhớ | Vị trí, 2D/3D, góc xoay/nghiêng, phóng đại, lớp, sáng/tối; link 3D thiếu góc nghiêng → 45° | `node scripts/kiem-nho-trang-thai.mjs` → 5/5 đạt; `npm test` (11 test) |
| N4 | Thước tỉ lệ (có sẵn, theo token) + mũi tên chỉ Bắc có chữ "B", bấm để xoay về Bắc | ảnh |
| N3 PWA | manifest, biểu tượng, `sw.js` mạng trước, chỉ lưu tệp cùng tên miền | đã thử: đăng ký được, tắt mạng vẫn hiện giao diện |
| B3 | Không hồi quy: đổi 2D/3D bằng nút, phóng đại 1–3, nghiêng/xoay hai ngón giữ mặc định MapLibre | kiem-nho-trang-thai (2D → phẳng; 3D) |
| Ảnh | `docs/anh/giao-dien-800x1280-{sang,toi}.png`, `giao-dien-1280x800-{sang,toi}.png` | `node scripts/chup-giao-dien.mjs` |

`npm run build` + `npm test` sạch.

### Thay đổi file chung (chỉ thêm)
- `src/trang-thai/trang-thai.ts`: thêm kiểu `CheDoMau`, trường `cheDoMau` (mặc định `'tu-dong'`).
- `src/ban-do/tao-ban-do.ts` (P1): 1 dòng – `NavigationControl({ showCompass: false })` (thay bằng mũi tên chỉ Bắc của P2).
- `index.html`: thêm 2 khe P4, link manifest/biểu tượng, `<meta name="theme-color">`.
- `src/main.ts`: nạp CSS MapLibre trước CSS giao diện; khởi động nhớ trạng thái, sáng/tối, chỉ Bắc, PWA.

## Quyết định đã chốt
- **Màu bản đồ không đổi theo sáng/tối**: chỉ khung giao diện đổi; bản đồ là dữ liệu, đổi màu dễ đọc sai thế đất.
- **Chỉ Bắc tự làm** (chữ "B", không nghiêng theo 3D cho dễ đọc) thay la bàn sẵn của MapLibre; bấm chỉ xoay về Bắc, giữ góc nghiêng.
- **Màn nhỏ** (≤ 640 px rộng hoặc ≤ 500 px cao): thanh công cụ thu về [Công cụ ▾][2D|3D]; khu trên có trần cao, tự cuộn;
  "Công cụ" và ghi nguồn chỉ mở một cái một lúc. Tablet MatePad (≥ 800 px) luôn hiện đủ, không có nút này.
- **Link ghi nguồn**: vùng chạm 44 × 44 bằng padding bù margin âm (khung ghi nguồn không phình); dòng cách nhau 24 px.
- **PWA "mạng trước"**: không bao giờ kẹt bản cũ khi có mạng; không lưu ô bản đồ.
- **Ngoại lệ B13**: `public/bieu-tuong.svg`, `public/manifest.webmanifest` là tệp tĩnh không đọc được biến CSS → ghi màu
  đúng giá trị token. Biểu tượng là bản tạm do Claude vẽ; nếu muốn đẹp hơn có thể nhờ Codex (GM quyết).
- Điểm ngắt viết bằng `em` (CSS không cho dùng biến trong `@media`).

## Vướng mắc
- Plugin "unslop", "VectorLab UI/UX Skills" có trong danh mục nhưng **chưa bật** trong phiên này (cần người dùng cài) →
  thay bằng tự soát: script kiểm bố cục + tương phản + xem ảnh chụp.
- Máy chủ cloud không có GPU, phông chữ hạn chế (đã tránh ký tự đặc biệt như ◐, ▾: dùng biểu tượng SVG).

## Bài học
- **CSS MapLibre nạp sau CSS giao diện thì đè mất màu** (chữ ghi nguồn tối trên nền tối). → Nạp `maplibre-gl.css` trước
  trong `main.ts`; bộ chọn ghi đè dùng cùng hoặc cao hơn độ ưu tiên của MapLibre. Đã thêm kiểm tương phản tự động.
- **Hai luật cùng độ ưu tiên, luật sau thắng**: `.nhom { display:flex }` đè `.nhom-thu-gon { display:none }` → nút "Công cụ"
  hiện ở màn lớn. → Script kiểm thêm điều kiện "nút chỉ có ở màn nhỏ"; xem ảnh chụp, không chỉ tin số liệu.
- **Phông trong container thiếu ký tự đặc biệt** (◐ hiện thành ‹). → Biểu tượng dùng SVG, không dùng ký tự Unicode lạ.
- **SVG xoay bằng CSS quanh góc trái trên** → cần `transform-origin: 50% 50%`.
