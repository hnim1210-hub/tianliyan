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
**GM ĐÃ NGHIỆM THU (vòng 3 đạt, 01/12/2026). ĐÃ XONG DỌN** – xem mục "Dọn sau nghiệm thu". Nhánh `claude/p2-giao-dien`.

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

## Sửa lỗi vòng 1 (GM gửi 30/11/2026)
| # | Lỗi | Đã sửa | Kiểm |
|---|---|---|---|
| 1 | Nhớ 2D + mở link có góc nghiêng → mất vị trí link | Hàm `quyetDinhMo()`: hash có nghiêng > 0 → mở 3D đúng góc; hash thiếu nghiêng ở 3D → 45°; áp cả khi hash đổi ngay trong trang (`hashchange`). Bảng thứ tự ưu tiên ghi trong hợp đồng mục 7 | `kiem-nho-trang-thai.mjs` ca 5–7; test `quyetDinhMo` |
| 2 | Dữ liệu lưu hỏng làm app không mở; bước 5 của script không kiểm được gì | `docDuLieuLuu()` kiểm kiểu đầy đủ (viTri phải là chuỗi hợp lệ…); `khoiPhucTrangThai` bọc try/catch; hỏng thì xoá, sai một phần thì ghi lại bản sạch. Script ghi dữ liệu hỏng bằng initScript **trước** khi app chạy (không bị pagehide ghi đè), thử 5 kiểu hỏng | `kiem-nho-trang-thai.mjs` ca 8 (5 kiểu); test `docDuLieuLuu` |
| 3 | sw.js xoá cả bộ đệm của dự án khác; chưa lưu sẵn; lưu mọi GET | Service worker sinh lúc build (`src/pwa/sw-mau.js` + plugin trong `vite.config.ts`): chỉ xoá bộ đệm tiền tố `tianliyan-`; lưu sẵn danh sách tệp giao diện lúc cài; chỉ trả lời tệp trong danh sách; mạng trước chờ tối đa 4 s; lỗi HTTP/lỗi mạng → bản đã lưu; bắt lỗi khi đăng ký | `kiem-pwa.mjs` (7 ca, gồm bộ đệm dự án khác còn nguyên, mất mạng ngay sau lần cài đầu, máy chủ trả 500). Đã thử bản cố tình sai → script báo LỖI |
| 4 | Nét/cỡ chữ SVG viết cứng; thước tỉ lệ theo mặc định MapLibre; thiếu token chấm vị trí | Token `--net-bieu-tuong`, `--co-chu-chi-bac`, `--net-thuoc`, `--ban-do-vi-tri(-vien,-vong,-cu)`; áp cho `.maplibregl-user-location-dot` / `-accuracy-circle` | `grep` B13 rỗng; `grep stroke-width\|font-size= src` rỗng |
| 5 | Link ghi nguồn chồng vùng bấm; chữ sát nút "i" ở 800 px | Dòng ghi nguồn cao 44 px (link cao đúng 44, không chồng); chừa khoảng giữa chữ và nút "i" | `kiem-bo-cuc.mjs` thêm kiểm link × link: 0 |
| 6 | Nhãn | "Phóng đại độ cao"; "Giao diện: Tự động/Sáng/Tối"; chữ "B" to hơn (biểu tượng 34 px, chữ đậm); nhãn phiên bản nhỏ, không bóng, dự phòng "Bản chạy thử"; nút "i" vẽ bằng mặt nạ CSS (không `filter`) → vòng focus xanh đúng màu ở giao diện tối; 375 px: nhóm lớp xếp lưới 2 × 2 | ảnh soát; `kiem-bo-cuc.mjs` thêm kiểm "nút lẻ một dòng": 0 |

Kết quả chạy lại: `npm run build` sạch · `npm test` 13/13 · `kiem-bo-cuc` 80 ô 0 lỗi · `kiem-nho-trang-thai` tất cả đạt ·
`kiem-pwa` tất cả đạt · ảnh `docs/anh/giao-dien-*.png` chụp lại.
Ghi chú: `public/sw.js` đã **chuyển** (git mv) thành `src/pwa/sw-mau.js`, không phải xoá; `--cao-khu-duoi` nâng 144 → 160 px
vì dòng ghi nguồn cao hơn.

## Sửa lỗi vòng 2 (GM gửi 30/11/2026, vòng sửa cuối)
| # | Lỗi | Đã sửa | Script chứng minh |
|---|---|---|---|
| 1 | Đổi hash trong trang khi ở 2D: ra 3D nhưng mất tâm/zoom/hướng | `hashchange` tự nhảy đủ tâm/zoom/hướng/nghiêng đọc từ hash **gốc** (`e.newURL`; MapLibre ghi lại `location.hash` ngay sau khi nhảy) | `kiem-nho-trang-thai.mjs` ca 3–8: so **đủ cảnh** (chế độ, zoom, tâm, hướng, nghiêng); 4 hướng đổi hash trong trang |
| 2 | Link `…/0/0` (GM quyết) | → 2D. Bảng ưu tiên trong hợp đồng mục 7 cập nhật | ca 6 + ca "đổi hash …/0/0 trong trang"; test `quyetDinhMo` |
| 3 | SW: HTML mới + bundle cũ | Bộ đệm chỉ ghi lúc cài, mỗi bản build một bộ đệm; lúc cài kiểm trang chính là HTML và trỏ đúng JS/CSS của bản đó | `kiem-pwa.mjs` ca 4 (máy chủ thử đổi sang "bản mới" rồi mất mạng) |
| 4 | Mở thẳng manifest/svg ghi đè trang chính | Khóa trang chính chỉ cho `/tianliyan/` và `/tianliyan/index.html`; không ghi bộ đệm khi chạy | ca 3 |
| 5 | Hạn chờ chỉ chặn phần đầu; ghi bộ đệm chặn phản hồi | Hạn chờ 4 s (AbortController) áp cả việc đọc hết nội dung; không ghi bộ đệm khi chạy | ca 6 (trang chính treo nội dung → mở từ bản đã lưu sau ~4 s) |
| 6 | Phạm vi viTri; `#12//103`; chuỗi rỗng; tên bộ đệm; "fatal" | `docHash()` kiểm zoom 0–22, ±90, ±180, hướng ±180, nghiêng 0–85, phần rỗng = hỏng; hash hỏng lúc mở bị bỏ, trong trang giữ vị trí cũ; chuỗi rỗng bị xoá; tên bộ đệm chỉ `[0-9a-z-]`; build không in "fatal" | test `docHash` (13 hash hỏng); `kiem-nho-trang-thai` ca 8–9; `kiem-pwa` ca 1 |
| 7 | UX nhẹ | Dòng gợi ý nhỏ "Chỉ dùng ở 3D" (2D) / "Không đổi số cao độ" (3D), không nhảy bố cục; nhãn MapLibre tiếng Việt; vòng focus chỉ khi dùng bàn phím; thứ tự Tab công cụ → bản đồ → nút bản đồ → ghi nguồn; "Copernicus&nbsp;GLO-30" + link `nowrap`; ghi nguồn một hành vi (`ghi-nguon.ts`) | `kiem-ban-phim-ghi-nguon.mjs` (nhãn, focus chuột/bàn phím, thứ tự Tab, ghi nguồn 10 s + kéo bản đồ ở 3 bề rộng, Copernicus 1 dòng, gợi ý 2D/3D) |

Đã thử script với **bản service worker cũ** (vòng 1): `kiem-pwa` báo LỖI 4 ca (3, 4, 5, 6) → script bắt đúng lỗi.
Thay đổi file chung (ghi để GM biết): `src/cau-hinh/nguon.ts` (chỉ đổi dấu cách trong "Copernicus GLO-30" thành `&nbsp;`);
`src/ban-do/tao-ban-do.ts` (thêm `locale`, bỏ đoạn tự gọn ghi nguồn lúc `load` → chuyển sang `ghi-nguon.ts`);
`index.html` (đổi thứ tự `#khu-tren` trước `#ban-do`).

## Dọn sau nghiệm thu (GM, 01/12/2026)
| # | Việc | Đã làm | Kiểm |
|---|---|---|---|
| 1 | Link chép ở 2D mở ra 3D ở máy khác | Ở 2D ghi đè hash đủ 5 phần "…/<hướng>/0" (sau hẹn giờ 300 ms của MapLibre) → quy tắc "…/0/0 → 2D" | `kiem-ban-phim-ghi-nguon.mjs` ca 9 (máy khác mở link → 2D) |
| 2 | Vòng focus trên nút trong nhóm bị overflow:hidden cắt | Nút trong nhóm dùng `--vong-focus-trong` (inset) | ca 8 |
| 3 | SW chấp nhận HTML cho .mjs; chưa có hạn chờ lúc cài; chưa update() | Kiểm content-type theo đuôi (.js/.mjs → javascript, .css, .svg, .png); hạn chờ 30 s mỗi tệp lúc cài (cả nội dung); `registration.update()` khi mở trang | `kiem-pwa.mjs` |
| 4 | Ghi nguồn 375 px còn "·", "\|" cuối dòng | " · " gói cùng hai phần kề bên thành cụm không ngắt; " \| " thành span, màn ≤ 640 px đổi thành xuống dòng (ngưỡng 1024 px làm ghi nguồn cao, chồng ô cao độ ở 667 × 375 → hạ về 640) | ca 7 |

Kết quả: `npm test` 15/15, B13 rỗng, `kiem-bo-cuc` 80 ô 0 lỗi, `kiem-nho-trang-thai`, `kiem-ban-phim-ghi-nguon`, `kiem-pwa` tất cả đạt.

## Tích hợp P3 + P4 + P5 (GM giao 01/12/2026)
- Gộp `origin/claude/gracious-planck-xjydm0` (ecabf05) vào nhánh P2. Xung đột 4 tệp, giữ đủ cả hai phía:
  - `trang-thai.ts`: `CheDoMau` (P2) + `KhoangDongMuc`, `duong`, `khoiNha` (P3).
  - `token.css`: token P2 + P3 (P3 thắng `--co-chu-nhan-dong-muc` 12 px).
  - `tao-ban-do.ts`: `ganGhiNguonFabdem` + `khoiTaoLop` + `locale`.
  - `kiem-bo-cuc.mjs`: bản P2, thêm `.ghi-chu-du-lieu` vào danh sách kiểm.
- **Thanh công cụ thật:** [Công cụ ▾ (màn nhỏ)] [2D|3D] [Lớp ▾] [Phóng đại độ cao] [Giao diện].
  - "Lớp ▾" mở bảng ngay dưới thanh công cụ: 6 công tắc (Đổ bóng, Đồng mức, Nước, Vệ tinh, Đường, Nhà 3D; lưới 3×2, màn nhỏ 2×3) và nút khoảng đồng mức của P3 (chữ từ `moTaKhoangDongMuc`).
  - Esc hoặc chạm ra ngoài thì đóng bảng.
  - Thanh công cụ 1 dòng ở ≥ 800 px (kiem-bo-cuc có kiểm).
  - `main.ts` thôi gọi `taoNutTamP3`. Tệp `src/lop/nut-tam.ts` không còn dùng nhưng **chưa xoá (chờ GM/người dùng đồng ý)**.
- P4: ô tìm kiếm và ô cao độ nằm đúng khe. Nút "Tìm" thêm khung nổi. Đã bỏ giá trị dự phòng `var(--x, …)` trùng trong `tim-kiem.css`.
- Ghi chú dữ liệu (P3, `ghi-chu.ts`):
  - Câu "bề mặt" chỉ hiện khi khung nhìn không có ô FABDEM (theo lớp ghi nguồn FABDEM đang bật).
  - Màn thấp: ghi chú chừa cột nút phải.
  - Màn nhỏ: ghi chú tạm ẩn khi ghi nguồn đang mở.
- Ghi nguồn:
  - Cụm "·" chỉ gói từ kề bên, nên ghi nguồn FABDEM dài vẫn xuống dòng được.
  - Khi mở, cao tối đa tới dưới cột nút phải (`--cao-cot-phai`), dài hơn thì cuộn bên trong.
- Script P3 `thu-dong-muc.mjs`: đổi id nút sang `lop` / `bang-lop`; đếm dòng thanh công cụ theo nút hiện; chờ hiệu ứng đổi màu 300 ms.
- **Kết quả chạy (commit 48d1e78):**
  - Đạt: `npm test` 70/70, build, B13 rỗng, `kiem-bo-cuc` 88 ô 0 lỗi, `kiem-nho-trang-thai`, `kiem-ban-phim-ghi-nguon`, `kiem-pwa`, `thu-du-phong-esri` (build có khóa giả: 6/6 ca), `kiem-tim-kiem`, `kiem-dinh-vi`, `kiem-vong-2`, `kiem-fabdem`.
  - `thu-dong-muc`: đạt mọi ca trừ ca 2 và 6b (có sẵn, xem dưới).
  - `kiem-cham-3d`: đạt mọi ca trừ đồng bằng nghiêng 80–85° (có sẵn).
- **Lỗi có sẵn, không do P2** (chạy đối chứng trên nhánh gốc gracious-planck của GM cho cùng kết quả):
  - `thu-dong-muc` ca 2: Hội An không có nét đồng mức.
  - `thu-dong-muc` ca 6b: đếm ô DEM = 0, có lẽ vì ở Việt Nam nay dùng ô FABDEM, script P3 chỉ đếm ô Mapterhorn.
  - `kiem-cham-3d`: chạm đồng bằng nghiêng 80–85° đọc sai chỗ.
  - → báo GM giao P3/P4/P5.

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
- **MapLibre ghi lại `location.hash` ngay trong lượt `hashchange`** → hàm nghe sau đọc phải hash đã bị sửa. Đọc `e.newURL`.
- **Phép thử Tab phải chạy trên trang mới**: bấm chuột trước đó dời "điểm bắt đầu Tab" của trình duyệt.
- **Service worker: không ghi bộ đệm trong lúc chạy** – chỉ ghi lúc cài, một bộ đệm mỗi bản build → không bao giờ lệch HTML/JS.
- **Kiểm "hỏng thì sao" phải chặn được đường ghi đè**: ghi dữ liệu hỏng rồi tải lại → `pagehide` của trang cũ ghi đè ngay,
  phép thử luôn "đạt". → Ghi dữ liệu hỏng bằng `addInitScript` trước khi app chạy.
- **`page.goto` chỉ khác #hash thì không tải lại trang** → phép thử ngoại tuyến/500 vô nghĩa. → Qua `about:blank` trước.
  Playwright `route` không chặn yêu cầu do service worker gửi → thay máy chủ thật trả 500.
- **Luôn thử script kiểm với bản cố tình sai** (mutation) để chắc script bắt được lỗi; 2 lần đầu script PWA "đạt" giả.
- **`filter` trên cả nút đảo luôn màu vòng focus** → chỉ lọc phần biểu tượng, hoặc vẽ biểu tượng bằng mặt nạ + màu token.
- **`position: relative` trong luật focus chung** kéo nút "i" (vốn `absolute`) rơi vào dòng chữ → luật dùng chung không đặt `position`.
- Service worker trên `*.github.io`: mọi dự án chung tên miền, chung CacheStorage → chỉ đụng bộ đệm có tiền tố của mình.
- **CSS MapLibre nạp sau CSS giao diện thì đè mất màu** (chữ ghi nguồn tối trên nền tối). → Nạp `maplibre-gl.css` trước
  trong `main.ts`; bộ chọn ghi đè dùng cùng hoặc cao hơn độ ưu tiên của MapLibre. Đã thêm kiểm tương phản tự động.
- **Hai luật cùng độ ưu tiên, luật sau thắng**: `.nhom { display:flex }` đè `.nhom-thu-gon { display:none }` → nút "Công cụ"
  hiện ở màn lớn. → Script kiểm thêm điều kiện "nút chỉ có ở màn nhỏ"; xem ảnh chụp, không chỉ tin số liệu.
- **Phông trong container thiếu ký tự đặc biệt** (◐ hiện thành ‹). → Biểu tượng dùng SVG, không dùng ký tự Unicode lạ.
- **SVG xoay bằng CSS quanh góc trái trên** → cần `transform-origin: 50% 50%`.
