# Sổ phiên con Q1 – La bàn 24 sơn

## Lệnh giao việc (GM ca 2, 02/12/2026)
- **Mục tiêu:** la bàn 24 sơn Tam Hợp 3 vòng + bắc từ/bắc thật (GOAL.md **C1, C1b**; giữ **C6**).
- **Model:** Opus. **Nhánh:** `claude/q1-la-ban` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (Giai đoạn 2 + B9, B13), `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** Q2 (mặt cắt + độ dốc, nhánh `claude/q2-mat-cat-do-doc`). Sau Q1 sẽ có Q3 (điểm khảo sát + xuất) dùng dữ liệu hướng của Q1.
- **Phạm vi file:** làm trong `src/la-ban/` (+ test). Gắn vào giao diện qua `src/main.ts` / thanh công cụ (`src/giao-dien/thanh-cong-cu.ts`): chỉ **thêm**, ghi lại trong sổ.
  File chung (`trang-thai`, `cau-hinh/nguon.ts`, `token.css`): chỉ thêm. Token mới thêm vào file token, không viết cứng màu/cỡ.
  Không xoá file khi chưa báo GM.

### Phạm vi
1. **Hàm thuần (tách riêng, test đầy đủ):** góc → sơn ở 3 vòng (Địa bàn 0°, Nhân bàn −7,5°, Thiên bàn +7,5°); nửa khoảng [a, b);
   phân loại theo góc gốc trước khi làm tròn; chuẩn hoá góc âm / ≥ 360°; sơn tọa = hướng + 180°.
   Test hai phía mọi ranh giới ở cả 3 vòng (24 × 3 × 2), 0°/360°, góc âm.
2. **Độ lệch từ WMM2025:** tính tại vị trí + ngày (thư viện có sẵn khoá cứng phiên bản, hoặc tự cài hệ số WMM2025 chính thức – ghi nguồn).
   Đông dương; bắc thật = bắc từ + độ lệch. Test đối chiếu giá trị NOAA (máy tính WMM) tại ≥ 3 điểm (gợi ý: Hà Nội, Đà Lạt, Fansipan), sai ≤ 0,1°.
   Lưu ý mô hình hết hạn 31/12/2029. Hiện cảnh báo ngắn về nhiễu từ thực địa.
3. **Giao diện:** đặt la bàn (chạm giữ hoặc nút "Đặt la bàn"), kéo tâm; nằm trên mặt đất ở cả 2D và 3D; bật/tắt từng vòng;
   nút chuyển bắc từ / bắc thật + hiện số độ lệch; kéo tia hướng từ tâm → hiện góc (1 số lẻ), tên sơn 3 vòng, sơn tọa.
   Góc đọc không đổi khi xoay/nghiêng bản đồ (có test).
4. **Dữ liệu cho Q3:** xuất một kiểu dữ liệu "kết quả đo hướng" (góc, loại bắc, độ lệch, ngày, phiên bản WMM, sơn 3 vòng, sơn tọa)
   và ghi vào `docs/hop-dong-tich-hop.md` (mục La bàn) để Q3 dùng lưu điểm và xuất PDF.

### Tiêu chuẩn đầu ra
- Đạt C1, C1b; không hồi quy giai đoạn 1 (C6: nút ≥ 44 px, không tràn 375–1280 px, token).
- `npm run build` + `npm test` sạch.
- Ảnh chụp lưu `docs/anh/`: la bàn ở 2D, ở 3D nghiêng, màn 375 px; tia hướng hiện đủ 3 vòng.

### Báo cáo
Cập nhật sổ thường xuyên (đã xong / đang làm / quyết định / bài học), commit + push. Xong: ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái
và nhắn GM (send_message tới phiên cha). Cần ý tưởng/ảnh từ Codex/Gemini thì báo GM.

## Trạng thái
**NGHIỆM THU** (02/12/2026, người dùng quyết, mốc `fb875c3`). 4 lỗi còn lại chuyển sang bước tích hợp Q1+Q2 (mục "Tồn đọng khi tích hợp").
Chờ GM giao bước tích hợp; không sửa mã trước khi được giao.

### Tồn đọng khi tích hợp (GM chấm vòng 3)
- **H1 – tâm bị thẻ che sau kéo + xoay ở 3D:** 812×375 nghiêng 60°, kéo tâm vài lần rồi xoay → tâm bị thẻ che. Nguyên nhân: `giuTrong` dùng
  `panBy` theo pixel màn hình, dưới phối cảnh 3D dịch không đúng lượng; không kiểm lại sau `moveend`. Cần: lặp tính lại/kiểm lại sau mỗi lần dịch
  (đến khi hết che hoặc hết số lần), script tránh che thêm 3D nghiêng + 375×260 + 1280×800 và đo bằng `elementsFromPoint` (phần tử thật trên cùng tại tâm/tay nắm).
- **Chặn click 300 ms không đối chiếu pointer id:** click tới trong 300 ms từ con trỏ khác vẫn bị chặn → so `pointerId` của click (PointerEvent) với lần giữ.
- **`mousedown` trên la bàn chặn kéo-xoay chuột phải của MapLibre:** `choKeo` chặn mọi `mousedown` trên tâm/tay nắm/dải tia → chỉ chặn nút trái.
- **Mất pointer capture để kẹt `dang-keo`:** thiếu xử lý `lostpointercapture` → thêm, coi như thả tay.
- **Thêm (P2, có sẵn từ `main`, đã đo):** `kiem-bo-cuc` thước tỉ lệ đè ghi nguồn ở 375 px 3D khi ghi nguồn mở (main, zoom 12,8 Fansipan: thước phải 99,1 > ghi nguồn trái 98,3).
 Tự kiểm: build sạch · `npm test` 108/108 · `kiem-la-ban.mjs` 51/51 ·
`kiem-la-ban-tranh-che.mjs` 21/21 · `kiem-bo-cuc.mjs` 88 ô, **1 lỗi có sẵn từ main** (dưới) · grep B13 rỗng · ảnh 2D/3D/375 + 375 có ô cao độ + 375 mở chi tiết.

**Lỗi bố cục có sẵn (không thuộc Q1, báo GM/P2):** màn 375 px mở ghi nguồn, thước tỉ lệ rộng gần 100 px (ví dụ zoom 12,8 ở Fansipan)
→ thước đè mép trái ghi nguồn (ghi nguồn mở bắt đầu ở x ≈ 98, thước tới ≈ 99–105). Đo trên bản `main` (không có la bàn) cũng chồng.
Trong `kiem-bo-cuc.mjs` lộ ra ở ô 375×700 3D ghi nguồn mở vì la bàn tự dịch bản đồ (đổi vĩ độ → đổi bề rộng thước). Vòng 2 đạt: logic, ranh giới các ca nêu, WMM, lật chữ, gợi ý nghiêng, token, vòng Địa nổi bật.

### Lỗi vòng 2 cần sửa (sửa theo nguyên nhân gốc)
Phải: (1) la bàn bị che sau các sự kiện khác (thẻ cao độ, mở chi tiết, thông báo, ghi chú, thả kéo tâm) → giữ la bàn trong vùng trống sau mọi sự kiện,
script kiểm 375×700, 375×812, 812×375; (2) vùng chạm < 44 px khi màn thấp (trần bán kính 80) → sàn theo px, đo 812×375 + 3D 60°;
(3) sơn tọa không nhất quán (gocToa cộng 180 làm tròn qua ranh) → một hàm duy nhất, test 1 ulp; (4) chặn click vẫn có thể nuốt click kế tiếp
(kể cả bàn phím) → chỉ click của đúng lần thả trong khung ngắn, xoá cờ ở mọi pointerdown/keydown, có test.
Nên: (5) chuanHoaGoc góc âm làm tròn lên ranh (−22,500000000000004 → 337,5); (6) không chặn menu chuột phải;
(7) tia không cắt chữ sơn tô sáng; (8) chữ dài chừa lề trong ô. GM bác: đưa XE_DICH_PX/GIU_MS vào token.

### Đã sửa vòng 2 (02/12/2026)
| # | Lỗi | Nguyên nhân gốc → cách sửa | Kiểm |
|---|---|---|---|
| 1 | La bàn bị che sau sự kiện khác | Chỉ tránh che lúc đặt/mở thẻ. → `vung-trong.ts` (hàm thuần, 6 test): tính vùng trống từ MỌI lớp phủ, dịch ít nhất; chạy sau đặt, thả kéo, mọi thay đổi cỡ lớp phủ (`ResizeObserver`), xoay, nghiêng, đổi cỡ màn. Thiếu chỗ thì co la bàn (tới 50 %); vẫn thiếu thì giữ tâm + tay nắm. Hình trên màn tính bằng elip thật (hình bao phần tử phình ra khi bản đồ xoay) | `kiem-la-ban-tranh-che.mjs` 21/21 |
| 2 | Vùng chạm < 44 px màn thấp | Trần bán kính 80 đơn vị. → trần = nửa khoảng tâm–tay nắm (113); la bàn không co nhỏ hơn mức làm hai vùng chạm chồng nhau | 375×260 & 812×375, 2D và 3D 60°: nhỏ nhất 44,3 px |
| 3 | Sơn tọa không nhất quán | `gocToa` cộng 180° làm tròn qua ranh. → `soSonToa` = sơn hướng + 12, dùng chung cho thẻ, mặt la bàn, `KetQuaDoHuong` | test 1 ulp hai phía × 24 ranh × 3 vòng; UI ở 7,499999999999999° đều ra Ngọ |
| 4 | Chặn click nuốt click/phím kế tiếp | Cờ chặn không hết hạn. → chỉ chặn click con trỏ (`detail > 0`) trong 300 ms sau khi nhả đúng lần giữ; `pointerdown`/`keydown` xoá cờ | Enter trên nút phóng to ngay sau chạm giữ vẫn chạy |
| 5 | Góc âm làm tròn lên ranh | `du + 360` làm tròn gần nhất. → làm tròn xuống (lùi 1 ulp khi bị làm tròn lên) | test góc âm 1 ulp hai phía mọi ranh |
| 6 | Mất menu chuột phải | Đo trên bản `main`: **MapLibre vốn chặn** menu chuột phải (giữ chuột phải để xoay). Phần của la bàn: chỉ chặn khi đang chạm giữ cảm ứng | la bàn bật/tắt cho cùng hành vi |
| 7 | Tia cắt chữ | Lớp vẽ: nền → tia → chữ → tay nắm | ảnh |
| 8 | Chữ sát viền | Vòng Địa rộng 48 (76–124); chữ dài hơn ô − 2×4 thì nén vừa (`textLength`) | ảnh |

**Giới hạn hình học cần GM biết (mục 1):** màn dọc 375×700 khi cùng lúc mở ô cao độ + thẻ chi tiết (+ thông báo), khe dọc còn 46–106 px,
nhỏ hơn vòng ngoài ở cỡ 50 % (137 px) → không thể lộ trọn vòng; app co la bàn 50 % và giữ tâm + tay nắm không bị che (script ghi
"GIỚI HẠN CHỖ" kèm số đo). 375×812 tương tự khi thêm thông báo (khe 158 px). Muốn trọn vòng ở các trạng thái này cần quy tắc
"một bảng một lúc" giữa thẻ la bàn chi tiết và ô cao độ (đụng P4) – đề xuất GM quyết.

Vòng 2 nộp: ĐÃ XONG (02/12/2026). Tự kiểm: build sạch · `npm test` 96/96 · `kiem-la-ban.mjs` 42/42 ·
`kiem-bo-cuc.mjs` 88 ô 0 lỗi · grep B13 rỗng · ảnh mới `docs/anh/la-ban-2d.png`, `la-ban-3d.png`, `la-ban-375.png`.

Vòng 1 (GM chấm 02/12/2026: logic, WMM, hợp đồng dữ liệu ĐẠT; GM duyệt mặc định bắc từ, D1 để sau, đĩa phẳng nằm ngang là đúng).

### Lỗi vòng 1 cần sửa
Phải sửa: (1) vùng chạm kéo tâm/tay nắm ≥ 44 px mọi cỡ màn, kể cả 3D nghiêng ≤ 60°, có kiểm trong script;
(2) chạm giữ chỉ chặn đúng click của lần giữ đó, có test; (3) 375 px thẻ không che la bàn, ảnh mới;
(4) Địa bàn nổi bật nhất, chữ đọc được trên vệ tinh/bản đồ, ghi chú tên vòng.
Nên sửa: (5) ranh giới ở mức 1 ulp (337,49999999999994 Địa phải Hợi; −1e-15 Thiên phải Nhâm); (6) test bất biến xoay/nghiêng thật;
(7) dasharray + điểm ngắt → token; (8) bản đồ xoay thì chữ không lộn ngược; (9) dòng tóm tắt 375 px không ngắt xấu;
(10) nghiêng ≥ 75° hiện gợi ý giảm nghiêng.

### Đã sửa vòng 1 (02/12/2026)
| # | Lỗi | Cách sửa | Kiểm |
|---|---|---|---|
| 1 | Vùng kéo < 44 px | Vùng chạm vô hình riêng (`.lb-tam-vung`, `.lb-tay-nam`, dải tia), bán kính = 22 px ÷ (tỉ lệ khung × cos nghiêng), tính lại khi nghiêng/đổi cỡ (tới 60°) | `kiem-la-ban.mjs`: 375 & 1280 px, 2D và 3D nghiêng 60° (nhỏ nhất 45,4 px) |
| 2 | Chạm giữ chặn mọi click 1 s | Chỉ đánh dấu khi nhả **chính** con trỏ của lần giữ (pointerup cùng id); cờ xoá ở lần chạm kế tiếp | giữ 0,9 s & 2,5 s (chuột) không chọn điểm; nhấp/chạm thật ngay sau đó vẫn chọn |
| 3 | 375 px thẻ che la bàn | Đặt la bàn xong (và khi mở chi tiết) nếu khu trên che mặt la bàn → `panBy` dời xuống (hoặc sang phải nếu ít hơn và vừa) | kiểm không chồng ở 375 px; ảnh `la-ban-375.png` mới |
| 4 | Tương phản / thứ bậc vòng | Lỗi gốc: viền mỗi vòng là `:last-child` nên bị tô nền lòng mờ đè lên chữ các vòng trong. Sửa: lòng là hình riêng vẽ trước; Địa nền trắng gần đặc, chữ to + đậm, viền đậm; Nhân/Thiên nền tint đặc hơn (0,93); nút vòng hai dòng "Địa/trong · Nhân/giữa · Thiên/ngoài" | ảnh 2D/3D/375 |
| 5 | Ranh giới 1 ulp | `soSon` so trực tiếp với ranh (bội 0,5, chính xác); `chuanHoaGoc` âm rất nhỏ → 360 − 2⁻⁴⁴ | test 1 ulp hai phía cả 24 ranh × 3 vòng + các ca GM nêu |
| 6 | Test bất biến hình thức | Test mô hình camera Mercator xoay 5 góc × nghiêng 3 mức: cùng điểm đất → cùng góc (trong khi góc màn hình đổi) | `do-huong.test.ts`; kiểm trên MapLibre thật ở `kiem-la-ban.mjs` |
| 7 | Số cứng | `--la-ban-net-dut`, `--diem-ngat-man-nho` (JS đọc bằng `docToken`); bỏ `@media` trong la-ban.css (ẩn thẻ khi ghi nguồn mở do JS đặt `data-an-tam`) | grep B13 rỗng |
| 8 | Chữ lộn ngược khi xoay | `latChu()` lật theo góc màn hình (độ lệch mặt − bearing), chạy khi xoay | kiểm 0 chữ lộn ngược ở 0°, 70°, −130° |
| 9 | Tóm tắt ngắt xấu | Cụm `lb-cum` không xuống dòng giữa chừng | ảnh 375 px |
| 10 | Nghiêng ≥ 75° | Dòng gợi ý "Bản đồ nghiêng nhiều: giảm nghiêng để đọc chữ trên la bàn." | kiểm hiện ở 80°, ẩn ở 60° |

### Lần nộp trước (vòng 1)
ĐÃ XONG lần 1 (02/12/2026).

Tự kiểm lần cuối: `npm run build` sạch · `npm test` 92/92 · `node scripts/kiem-la-ban.mjs` 28/28 đạt ·
`node scripts/kiem-bo-cuc.mjs` 88 ô, 0 lỗi (có la bàn bật, thẻ mở chi tiết) · lệnh kiểm B13 (grep mã màu/px ngoài token.css) rỗng.

### Đã xong
- Hàm thuần 24 sơn `src/la-ban/son.ts` + test `son.test.ts` (24 ranh × 3 vòng × 2 phía, 0°/360°, góc âm, làm tròn sau phân loại, sơn tọa).
- WMM2025 `src/la-ban/wmm.ts` tự cài (hệ số chính thức NOAA chép nguyên trong `he-so-wmm2025.ts`, ghi nguồn + sha256).
  Test `wmm.test.ts`: khớp **100 ca kiểm chính thức NOAA** (≤ 0,005°) + máy tính NOAA tại Hà Nội, Đà Lạt, Fansipan (≤ 0,005°).

- Kiểu dữ liệu `KetQuaDoHuong` + kho `trang-thai-la-ban.ts` (`layKetQuaDoHuong`, `theoDoiLaBan`) cho Q3; ghi ở `docs/hop-dong-tich-hop.md` mục 11.
- Giao diện: mặt la bàn SVG là Marker căn theo mặt bản đồ (nằm trên mặt đất 2D/3D); nút "La bàn" (cạnh 2D|3D, luôn hiện) + chạm giữ 0,6 s; kéo tâm;
  kéo tay nắm/dải dọc tia; thẻ `#khe-la-ban`: góc 1 số lẻ + loại bắc, bảng Hướng/Tọa × 3 vòng, Bắc từ|Bắc thật, Địa|Nhân|Thiên, độ lệch + WMM2025 + ngày,
  cảnh báo nhiễu từ; màn nhỏ thẻ dạng gọn (một dòng sơn 3 vòng + tọa), nút ▾ mở chi tiết; màn nhỏ mở ghi nguồn thì tạm ẩn thẻ (một bảng một lúc).
  Sơn hướng tô đỏ, sơn tọa tô xám xanh trên mặt la bàn.
- `scripts/kiem-la-ban.mjs` (28 kiểm, đạt hết): nút + chạm giữ (chuột, cảm ứng), kéo tia (chuột, cảm ứng), xoay 70°/−130° + nghiêng 60°/30° số đọc
  giữ nguyên, tia vẽ chỉ đúng điểm đã kéo (lệch 0,15°), kéo lại tới cùng điểm khi bản đồ xoay/nghiêng cho cùng số, bắc từ/thật, bật/tắt vòng,
  kéo tâm ở 3D, nút ≥ 44 px, 375 px không tràn. Ảnh: `docs/anh/la-ban-2d.png`, `la-ban-3d.png`, `la-ban-375.png`.

### File chung đã đụng (chỉ thêm)
- `index.html`: thêm khe `#khe-la-ban` dưới `#khe-cao-do`.
- `src/main.ts`: import + gọi `khoiTaoLaBan(map)`, thêm `laBan` vào `window.__tianliyan`.
- `src/giao-dien/token.css`: thêm nhóm `--ban-do-la-ban-*`, `--la-ban-*`.
- `src/giao-dien/thanh-cong-cu.ts`: thêm `export` cho `MUI_TEN` (dùng lại biểu tượng ▾). Nút "La bàn" do `la-ban.ts` chèn trước `#nhom-cong-cu` (không sửa thanh công cụ).
- `scripts/kiem-bo-cuc.mjs`: bật la bàn + mở chi tiết trước khi đo, thêm `#khe-la-ban` vào danh sách khối.
- `docs/hop-dong-tich-hop.md`: thêm mục 11 La bàn.

### Quyết định đã chốt
- **Tự cài WMM2025, không dùng thư viện npm:** gói `geomagnetism` chỉ có tới WMM2020; tự cài ~100 dòng, kiểm bằng 100 ca chính thức của NOAA.
  Ví dụ đời thường: thay vì mua máy tính bỏ túi lạ, tự bấm theo đúng công thức sách giáo khoa rồi dò đáp án cuối sách.
- **Ngày tính độ lệch = ngày theo lịch của máy** (không theo UTC), để 6 giờ sáng ở Việt Nam không bị ghi thành hôm trước.
- Quá 31/12/2029 (hết hạn WMM2025) vẫn tính nhưng đánh dấu `ngoaiHan` để giao diện cảnh báo.
- **Mặc định đọc theo bắc từ** (giống la bàn thật cầm tay, tiện đối chiếu D3); nút chuyển bắc thật luôn hiện ở thẻ chi tiết, dòng tiêu đề luôn ghi "(bắc từ)/(bắc thật)". GM có thể đổi.
- **Tia lưu theo bắc thật**: đổi loại bắc thì tia đứng yên trên mặt đất, chỉ số đọc đổi (đúng vật lý); mặt la bàn xoay theo độ lệch khi đọc bắc từ.
- **Phương vị Mercator** (không phải vòng lớn): trùng đúng với tia vẽ thẳng trên bản đồ, và tại tâm chính là phương vị thật (Mercator giữ góc).
- **Thứ tự vòng:** Địa trong cùng, Nhân giữa, Thiên ngoài (như la bàn Tam Hợp). Chữ xếp dọc bán kính (vòng trong hẹp, chữ ngang không đủ chỗ).
- **Kéo tia ở 3D:** hướng tới điểm mặt đất dưới ngón tay (ý "chỉ về ngọn núi kia"); chạm bầu trời bị bỏ qua.

### Bài học
- Sửa "che" theo từng ca (chỉ khi đặt/mở thẻ) bỏ sót ca khác → làm một cơ chế chung chạy sau mọi sự kiện, có hàm thuần để test.
- Hình bao (`getBoundingClientRect`) của phần tử trong khung bị xoay CSS phình ra → tính hình trên màn hình từ hình học.
- Trước khi sửa một lỗi được báo, đo trên bản `main` xem có phải hành vi sẵn có của thư viện không (menu chuột phải là của MapLibre).
- Dùng `:last-child` để chọn "hình cuối cùng" trong SVG dễ trúng nhầm phần tử ở nhóm khác (viền mỗi vòng bị tô nền mờ đè chữ) → đặt lớp CSS riêng cho từng vai trò.
- Đo vùng chạm phải đo phần tử kéo thật trên màn hình (kể cả khi nghiêng 3D), không chỉ `<button>`.
- Kiểm "ô đang hiện" phải xét phần tử hiển thị, không đọc `textContent` (chữ cũ còn trong phần tử đã ẩn).
- Kiểm bố cục lần đầu 28 lỗi (thẻ la bàn đẩy khu trên đè ghi nguồn khi mở ở 375/641 px). Sửa: nút La bàn lên cạnh 2D|3D (đỡ một dòng thanh công cụ ở 641 px),
  bảng xoay ngang, câu ngắn lại (thẻ mở 312 → 275 px ở 375, 258 → 204 px ở 641), màn nhỏ ẩn thẻ khi mở ghi nguồn. → Thêm khối mới vào khu trên thì chạy `kiem-bo-cuc.mjs` sớm.
- Lọc log dài bằng `grep | head` khi chạy nền làm mất kết quả: ghi log ra tệp rồi mới lọc.
- Màn 375 px: thẻ đọc số đầy đủ che nửa la bàn → làm dạng gọn mặc định ở màn nhỏ (cùng điểm ngắt với thanh công cụ).
- Marker MapLibre: chặn `mousedown`/`touchstart` (không chỉ `pointerdown`) trên phần kéo được, nếu không bản đồ bị kéo theo.

### Còn lại / ghi chú cho GM
- Chữ trên mặt la bàn nhỏ (~10–12 px) và co thêm khi nghiêng 3D: giới hạn của 24 tên × 3 vòng trong khung ~360–420 px.
- Chưa làm D1 (vạch 8 quẻ vòng trong; hiện chỉ có chữ thập 4 hướng chính trong lòng la bàn).

