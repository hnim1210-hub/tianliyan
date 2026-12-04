# Sổ tích hợp Giai đoạn 2 (Q1 + Q2) – giao phiên Q1

## Lệnh giao việc (GM ca 2, 02/12/2026)
- **Mục tiêu:** gộp Q1 La bàn (`claude/q1-la-ban`, đã nghiệm thu) + Q2 Mặt cắt + độ dốc (`claude/q2-mat-cat-do-doc` @0a6fdf2, đã nghiệm thu)
  thành một bản chạy tốt, sửa các lỗi tồn đọng (người dùng duyệt "sửa chung khi tích hợp").
- **Phiên:** Q1 (Opus) làm tiếp. **Nhánh:** `claude/tich-hop-gd2` tạo từ `main`, merge hai nhánh trên. Không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `lessons.md`, `GOAL.md` (C1–C3, C6, B9, B13), `docs/hop-dong-tich-hop.md`, sổ `tien-do/q1-la-ban.md` (mục Tồn đọng), `tien-do/q2-mat-cat-do-doc.md`, file này.
- Không xoá file khi chưa báo GM (file trùng chức năng sau khi gộp: liệt kê, GM hỏi người dùng).

### Phạm vi
1. **Gộp mã:** giải xung đột (index.html, main.ts, token.css, thanh-cong-cu, trang-thai, kiem-bo-cuc, hop-dong mục 11 của cả hai → đánh số lại 11/12).
2. **Một module "vùng trống" duy nhất** (`src/giao-dien/vung-trong.ts`) cho la bàn và mặt cắt (DRY), thay hai bản riêng. Yêu cầu:
   - Đo mọi lớp phủ thật (kể cả lớp `pointer-events:none`), cập nhật khi lớp phủ đổi cỡ.
   - Chạy lại sau: đặt/thả kéo, chọn điểm, dời con trỏ biểu đồ, mở/đóng/thu gọn thẻ, bật/tắt lớp, `moveend` sau xoay/nghiêng, đổi cỡ màn/xoay máy.
   - Dưới phối cảnh 3D: dịch xong **đo lại** (lặp có giới hạn), không tin panBy theo pixel.
   - **Không tự thu nhỏ (zoom out) bản đồ**; không vừa thì thu nhỏ đối tượng/thu gọn thẻ theo thứ tự đã định, tôn trọng thao tác người dùng (người dùng bấm "Mở" thì không tự thu lại), và giữ tâm + tay nắm / A, B, con trỏ trên màn.
   - Callback `moveend` không được dùng toạ độ cũ (huỷ khi có yêu cầu mới, hoặc đọc lại vị trí hiện tại).
3. **Chạm bản đồ chung:** một cơ chế (`congCuCham` của Q2) cho la bàn (chạm giữ), mặt cắt (chạm chọn A/B) và ô cao độ (GĐ1) – không giẫm nhau.
4. **Lỗi tồn đọng Q1:** chặn click sau chạm giữ phải đối chiếu pointerId; mousedown trên la bàn không chặn kéo-xoay chuột phải của MapLibre; xử lý `lostpointercapture`.
5. **Lỗi tồn đọng Q2:** 812×375 chú giải độ dốc + bảng mặt cắt bị cắt/khuất (bảng trên cùng phải dùng được ở màn ngang thấp); dấu con trỏ ở điểm B che nhãn B.
6. **Nên có:** thước tỉ lệ đè ghi nguồn @375 (lỗi có sẵn từ main, P2).

### Tiêu chuẩn đầu ra
- Q1 và Q2 vẫn đạt toàn bộ C1, C1b, C2, C3 (chạy lại test + script của cả hai).
- **Script tránh che chung** chạy tổ hợp: 375×700, 375×812, 812×375, 375×260, 768×1024, 1280×800 × 2D/3D nghiêng 60° × chuỗi thao tác
  (đặt la bàn / chọn A, B → rê con trỏ → mở/thu gọn thẻ → bật độ dốc → xoay tức thì và có hoạt ảnh → nghiêng → đổi cỡ màn) và **cả la bàn lẫn mặt cắt cùng bật**;
  đo bằng hình học (mọi lớp phủ, kể cả pointer-events:none). Đạt: tâm + tay nắm la bàn, A, B, con trỏ không bị che và nằm trong màn; zoom không tự giảm.
- C6: vùng chạm ≥ 44 px mọi phần tử tương tác; không tràn ngang; token; không hồi quy GĐ1 (kiem-bo-cuc 2 lần liền, tim-kiem, pwa, cham-3d, ban-phim-ghi-nguon, nho-trang-thai).
- `npm run build` + `npm test` sạch. Ảnh mới `docs/anh/`: la bàn + mặt cắt cùng bật ở 375, 812 ngang, 1280 nghiêng.

### Báo cáo
Cập nhật sổ này thường xuyên, commit + push nhánh `claude/tich-hop-gd2`. Xong ghi "ĐÃ XONG – chờ GM chấm" ở mục Trạng thái và nhắn GM.

## Trạng thái
**ĐÃ XONG vòng 3/3 – chờ GM nghiệm thu; còn 2 bước chưa đạt (xem cuối mục Vòng 3)** (03/12/2026, phiên Q1). Vòng 2: 206/213 bước đạt (fresher I đo độc lập); GM chấp nhận bỏ lostpointercapture,
không vẽ A–B trên đĩa, chạm giữ 2,5 s dời la bàn.

### Lỗi vòng 2 (phải sửa)
1. (High) Sau xoay (tức thì/hoạt ảnh, vd −100°) hoặc đổi cỡ màn: không công cụ nào trọn trong màn (812×375 2D/3D, 375×812 3D). Không có lời giải → luôn
   thử đặt tâm vào TỪNG công cụ (vừa thao tác trước) rồi giải lại; ưu tiên công cụ vừa thao tác trọn trước bố cục trộn. Script thêm đúng các bước.
2. (High) Vòng vẽ khi rảnh: jumpTo kể cả khi tâm không đổi → move/render/idle → lượt mới. Đo rảnh 10 s phải 0 lần vẽ.
3. (Medium) Tay nắm la bàn chặn pointerdown → bộ điều phối không biết đang nhấn. Dùng listener capture.
4. (Medium) 812×375: thẻ la bàn chiếm nửa chiều cao, nút đáy thẻ bị cắt, thẻ mặt cắt/chú giải bị đẩy khuất → màn thấp tự thu gọn thẻ la bàn về 1 dòng khi công cụ khác được thao tác.
5. (Medium) Worker độ dốc: thêm onerror/messageerror nhả chỗ hàng đợi + tạo lại worker.
Tồn đọng (không bắt buộc): kết quả tìm kiếm dài đẩy thanh công cụ; pointercancel ngoài canvas kẹt "đang nhấn"; 1280 nghiêng dòng cuối thẻ mặt cắt + chú giải khuất; hop-dong 441–443 thứ tự cũ.
Đạt lại: script chung (thêm bước xoay/đổi cỡ) 7 cỡ × 2D/3D mọi bước ≥ 1 công cụ trọn; vòng vẽ rảnh = 0; build, test, Q1/Q2, GĐ1 sạch.

### Vòng 3 – đã sửa
1. **Xoay/đổi cỡ:** thứ tự mới – công cụ vừa thao tác TRỌN (cùng/riêng) trước công cụ kia trọn; 3D: phương án không vừa hoặc giải dở thì đặt tâm vào
   chính công cụ đó rồi thử lại; bước dịch vọt vào chỗ "không vừa" thì lùi lại, nửa bước; vẫn không có công cụ nào trọn → ép thu gọn thẻ công cụ kia,
   rồi (chỉ sau sự kiện xoay/nghiêng/đổi cỡ, không ngay sau khi người dùng bấm Mở) thẻ công cụ đang dùng. Script thêm bước xoay −100° có hoạt ảnh.
2. **Vòng vẽ khi rảnh – xác nhận rồi sửa:** trước sửa 375×812 2D rảnh 10 s vẽ 252 lần (~25/s). Nguyên nhân: jumpTo tới chính tâm cũ vẫn phát move/vẽ/idle;
   lượt idle thử lại các phương án (dịch nháp). Sửa: `datTam` chỉ jumpTo khi tâm đổi; lượt idle giữ nguyên phương án đang vừa; idle thất bại không thử
   lại tới khi có sự kiện thật. Script mới `scripts/kiem-ve-ranh.mjs`: 4 cấu hình đều **0 lần vẽ**.
3. Bắt con trỏ nhấn ở pha capture (tay nắm la bàn chặn lan truyền); mất focus cửa sổ = nhả (tồn đọng "kẹt đang nhấn").
4. Màn thấp: một thẻ mở một lúc (thao tác công cụ này → thẻ công cụ kia thu gọn); thẻ la bàn gọn chỉ còn 1 dòng.
5. Worker độ dốc: onerror/onmessageerror → báo lỗi các ô đang chờ, nhả hàng đợi, bỏ worker (lần sau tạo mới).
- Tồn đọng tài liệu: hợp đồng mục 13 viết lại theo thứ tự mới. Chưa làm: kết quả tìm kiếm dài đẩy thanh công cụ; 1280 nghiêng dòng cuối thẻ khuất.
- `kiem-bo-cuc.mjs`: chờ có kết quả rồi bấm "Mở" nếu bảng tự thu gọn (như kiem-mat-cat) – bước (b) tự thu gọn khi A–B không vừa là hành vi đã duyệt.

### Vòng 3 – kết quả kiểm (bản cuối)
| Kiểm | Kết quả |
|---|---|
| build, `npm test` | sạch · 153/153 |
| `kiem-tranh-che-chung.mjs` (7 cỡ × 2D/3D, có xoay −100°) | ĐẠT 129 · GIỚI HẠN CHỖ 65 · **LỖI 2** |
| `kiem-ve-ranh.mjs` | 4/4 cấu hình: 0 lần vẽ khi rảnh |
| kiem-la-ban, kiem-la-ban-tranh-che, kiem-mat-cat | đạt hết |
| kiem-bo-cuc × 2 | 0 lỗi (cả hai lần) |
| tim-kiem, pwa, cham-3d, ban-phim-ghi-nguon, nho-trang-thai | đạt hết |

**Còn 2 bước chưa đạt** (cùng một tình huống): 375×700 3D nghiêng 60°, hướng −100° (sau "xoay hoạt ảnh −100°" và "nghiêng 60° tức thì") – la bàn văng
ngoài màn, mặt cắt chỉ giữ được A. Đo thăm dò: sau khi tự thu gọn hai thẻ, chỗ trống chỉ còn dải đáy màn (~y 500–640); ở đó phối cảnh 3D phóng to la bàn
và tâm–tay nắm cách nhau ~165 px theo chiều ngang. Bộ giải phản hồi theo điểm ảnh (kể cả đặt tâm vào công cụ, lùi nửa bước) không đưa được la bàn
xuống dải này. Hướng sửa (chưa làm): đặt la bàn bằng toạ độ địa lý – tìm vùng trống lớn nhất trên màn rồi `easeTo({center, offset})` đưa tâm la bàn
tới đúng giữa vùng đó, thay vì dịch dần theo điểm ảnh. Cần GM quyết: nhận như giới hạn hay giao thêm.

### Bài học vòng 3 (cho lessons.md)
- Mọi lệnh camera phải có điều kiện "có thay đổi thật": jumpTo tới chỗ cũ vẫn phát move → vẽ → idle; với bộ nghe idle là vòng lặp vô hạn. Có script đo
  "rảnh 10 s = 0 lần vẽ" trong bộ kiểm.
- Thay thế tự động bằng regex: kiểm chính hàm vừa tạo (đã suýt biến jumpTo trong datTam thành gọi đệ quy).
- Quy tắc "ép thu gọn" phải phân biệt nguồn: sau thao tác của người dùng trên chính thẻ đó thì không bao giờ thu lại.

### Vòng 2 – đã nộp Vòng 1: GM duyệt 3 điểm (dung sai zoom 3D ≤ 0,5; giữ trọn ≥ 1 công cụ; nút Giao diện chỉ biểu tượng 640–1023 px).

### Lỗi vòng 1 (GM + fresher H + Codex + Gemini)
Phải sửa:
1. Script tránh che không đo la bàn (SVG không có offsetParent) → loTam luôn đúng, lỗi bị xếp nhầm GIỚI HẠN. Sửa đo SVG (getBoundingClientRect + visibility/display), mọi lớp phủ, thêm 800×1280; báo số thật.
2. Điện thoại: thường không công cụ nào được giữ trọn. Thứ tự đúng: (a) cả hai trọn → (b) tự thu gọn thẻ rồi thử lại → (c) một công cụ TRỌN (đang thao tác trước) → (d) mới tới mức giảm.
3. 812×375: thanh công cụ bị cắt, ô tìm kiếm khuất, thẻ mặt cắt khuất (giu-khu-tren.ts:36 có thể ép khu trên về 0) → khu trên luôn còn ≥ 1 hàng điều khiển ≥ 44 px dùng được, phần còn lại cuộn.
4. Lập lịch bộ điều phối: retry đã xếp có thể chạy sau khi bị huỷ; retry bỏ qua isMoving (pan giữa lúc người dùng thao tác); "vân tay thất bại" chỉ băm camera + lớp phủ → dời tay nắm/con trỏ vẫn bị chặn. Sửa + test.
5. cham-ban-do.ts: chạm giữ chưa xử lý lostpointercapture/pointercancel; lọc click nhận MouseEvent không có pointerId → chỉ chặn đúng pointerId.
Nên sửa: 6. gỡ listener/observer khi đóng công cụ (hoặc ghi rõ vì sao giữ); 7. title nút La bàn đồng bộ khi bật; 8. đường A–B vẽ trên đĩa la bàn.
Đạt lại: script chung 7 cỡ × 2D/3D – mỗi bước ít nhất một công cụ trọn vẹn, không bị che, trong màn; build, test, Q1/Q2, hồi quy GĐ1 sạch; ảnh 375, 812 ngang, 800×1280.
(File src/la-ban/vung-trong*.ts: GM xoá khi gộp main.)

### Vòng 2 – đã sửa (03/12)
1. **Script đo thật:** `hien()` dùng hình chữ nhật + computed style (SVG la bàn được đo), thêm 800×1280 (7 cỡ). Tiêu chí mới: GIỚI HẠN CHỖ chỉ khi
   bộ điều phối báo không vừa VÀ ít nhất một công cụ TRỌN (la bàn: tâm + tay nắm; mặt cắt: A, B, con trỏ nếu có), còn lại LỖI.
   Số đo lại vòng 1 trước sửa (375×812): ĐẠT 8 · GIỚI HẠN 5 · LỖI 13 – xác nhận lỗi GM nêu.
2. **Thứ tự giữ** – hàm thuần `xepPhuongAn` (có test): (a) mọi công cụ cùng trọn → (b) tự thu gọn thẻ (trừ thẻ người dùng đã tự mở), đo lại
   → (c) mọi công cụ với ≥ 1 công cụ trọn (công cụ vừa thao tác trọn trước) → riêng một công cụ trọn → (d) mức giảm. La bàn mức 0, 1 đều là trọn
   (`soMucTron: 2`). Sau sửa 375×812: ĐẠT 10 · GIỚI HẠN 16 · LỖI 0.
3. **812×375:** thanh công cụ dính ở đỉnh khu trên (`position: sticky`) ở màn nhỏ/thấp – cuộn tới đâu vẫn còn hàng nút 46 px; `giu-khu-tren` có sàn
   = 2 hàng nút + khoảng cách (không bao giờ ép về 0). Nguyên nhân cũ: khu trên bị cuộn (bảng mặt cắt kéo vào tầm nhìn) đẩy thanh công cụ lên khuất.
4. **Lập lịch:** đổi "thế hệ" NGAY khi có yêu cầu (lượt đo lại đã xếp bị huỷ tức thì); mọi lượt (kể cả đo lại) đợi `moveend` nếu bản đồ đang
   chuyển động, giữ cờ bắt buộc qua lúc chờ; vân tay thất bại gồm hình từng công cụ + yêu cầu có nguồn (người dùng thao tác) luôn giải lại.
   Test `src/giao-dien/vung-trong-lich.test.ts` (bản đồ/khung hình giả): 3 ca, cả 3 hỏng với mã cũ.
5. **Chạm chung:** thêm `lostpointercapture`; pointercancel/lostpointercapture xoá cờ của đúng con trỏ; click không có pointerId (trình duyệt cũ)
   chỉ bị chặn khi rơi đúng chỗ vừa giữ (≤ 10 px).
6. Listener/observer GM nêu đều gắn MỘT lần lúc khởi tạo trang (bật/tắt công cụ chỉ đổi trạng thái) → không nhân bản; đã ghi chú tại chỗ.
7. `title` nút La bàn đổi theo trạng thái.
8. **Không làm** (lý do): đường A–B là lớp vẽ trên canvas bản đồ, đĩa la bàn là phần tử DOM nằm trên canvas – muốn đường nằm trên đĩa phải vẽ thêm
   một bản sao SVG của đường (trùng chức năng, phải đồng bộ khi kéo/xoay/3D). A, B, con trỏ đã nằm trên đĩa nên vẫn thấy hai đầu và điểm đang xem.

### Vòng 2 – sửa thêm trong lúc chạy kiểm
- Bỏ thanh công cụ dính (sticky): làm kiem-bo-cuc 667×375 báo chồng (thẻ cuộn dưới thanh) + nhảy bố cục 2D↔3D. Thay bằng `cuonToiTrongKhuTren`
  (giu-khu-tren.ts): tự cuộn đưa thẻ vào tầm nhìn nhưng **không bao giờ cuộn quá thanh công cụ**; sàn chiều cao khu trên giữ nguyên.
- 3D: sự kiện của app (đổi cỡ, xoay, nghiêng) ném công cụ ra sau chân trời → đặt tâm bản đồ vào giữa các công cụ (`neo()`: tâm la bàn, giữa A–B;
  giữ zoom/hướng/nghiêng) rồi giải tinh; mỗi phương án bắt đầu từ cùng vị trí gốc; phương án giải dở thì đặt tâm vào công cụ của nó, giải lại 1 lần.
- **Không dịch khi đang có con trỏ nhấn trên bản đồ** (đợi nhả) – lần đầu chạy, kiem-la-ban hỏng 3 ca chạm giữ chuột vì lượt giữ chỗ chạy đúng lúc
  chuột giữ yên. Thêm test (vung-trong-lich.test.ts: 4 ca).
- Mục 5 (GM): **bỏ lostpointercapture** khỏi chạm chung – MapLibre tự bắt/nhả con trỏ trong lúc giữ yên nên nó huỷ nhầm lần giữ (đã đo: kiem-la-ban
  hỏng); huỷ thật luôn đến qua pointerup/pointercancel (đã xử lý). **GM xem lý do này.**

### Vòng 2 – kết quả kiểm (03/12, bản cuối)
| Kiểm | Kết quả |
|---|---|
| `npm run build`, `npm test` | sạch · 152/152 |
| `kiem-tranh-che-chung.mjs` (7 cỡ × 2D/3D, đo SVG thật) | ĐẠT 121 · GIỚI HẠN CHỖ 61 · **LỖI 0** – mỗi bước ≥ 1 công cụ trọn (log `tien-do/ket-qua-tranh-che-chung.txt`) |
| `kiem-la-ban`, `kiem-la-ban-tranh-che`, `kiem-mat-cat` | đạt hết |
| `kiem-bo-cuc` × 2 | 88 ô · 0 lỗi (cả hai lần) |
| `kiem-tim-kiem`, `kiem-pwa`, `kiem-cham-3d`, `kiem-ban-phim-ghi-nguon`, `kiem-nho-trang-thai` | đạt hết |
| Ảnh | `docs/anh/tich-hop-375.png`, `tich-hop-812-ngang.png`, `tich-hop-800x1280.png`, `tich-hop-1280-nghieng.png` |

### Bài học vòng 2 (cho lessons.md)
- Script kiểm phải đo được đúng loại phần tử: `offsetParent` là null với SVG và position:fixed → dùng getBoundingClientRect + computed style.
  Vòng 1 báo "0 lỗi" sai vì không đo la bàn – kiểm chính công cụ kiểm (thử một ca chắc chắn hỏng) trước khi tin số.
- "Đang thao tác" gồm cả giữ yên: không dịch bản đồ khi có con trỏ nhấn, không chỉ khi bản đồ đang chuyển động.
- lostpointercapture không phải "đã rời tay" khi thư viện tự bắt/nhả con trỏ.
- Máy chủ thử (vite preview) treo từ lần chạy bị dừng → lỗi cổng ở script sau: dọn trước mỗi script.

### Vòng 1 – kết quả đã nộp

### Kết quả kiểm (03/12, bản cuối)
| Kiểm | Kết quả |
|---|---|
| `npm run build`, `npm test` | sạch · 145/145 |
| `kiem-tranh-che-chung.mjs` (6 cỡ × 2D/3D, la bàn + mặt cắt cùng bật) | ĐẠT 109 · GIỚI HẠN CHỖ 47 · **LỖI 0** (log `tien-do/ket-qua-tranh-che-chung.txt`) |
| `kiem-la-ban.mjs`, `kiem-la-ban-tranh-che.mjs` (Q1: C1, C1b) | đạt hết |
| `kiem-mat-cat.mjs` (Q2: C2, C3) | tất cả đạt |
| `kiem-bo-cuc.mjs` × 2 lần liền | 88 ô · 0 lỗi (cả hai lần, sau sửa thanh công cụ dưới đây) |
| `kiem-tim-kiem`, `kiem-pwa`, `kiem-cham-3d`, `kiem-ban-phim-ghi-nguon`, `kiem-nho-trang-thai` | đạt hết |
| Ảnh `docs/anh/tich-hop-375.png` (bảng mặt cắt thu gọn: la bàn + A, B cùng lộ), `tich-hop-812-ngang.png`, `tich-hop-1280-nghieng.png` (3D nghiêng) | đã chụp |

- **Sửa hồi quy GĐ1 do gộp:** 800×1280 thanh công cụ thành 2 dòng (thêm cả nút La bàn + Mặt cắt, cần 832 px / có 728 px).
  Sửa: ở tablet dọc 640–1023 px nút Giao diện chỉ còn biểu tượng (tên đầy đủ ở `aria-label` + `title`, nút 46 px ≥ 44) → thanh 696 px, một dòng.
  **GM xem quyết định giao diện nhỏ này.**
- **GM cần duyệt:** dung sai zoom 3D ≤ 0,5 (MapLibre tự tính lại theo địa hình, không phải bộ điều phối) và cách tính GIỚI HẠN CHỖ khi hai công cụ
  không cùng vừa (`rieng`: giữ trọn ít nhất một công cụ) – xem mục Script tránh che chung.

### Đã xong
- Gộp `claude/q1-la-ban` + `claude/q2-mat-cat-do-doc@0a6fdf2` vào `claude/tich-hop-gd2` (xung đột chỉ là phần thêm của hai bên; hợp đồng: mục 11 La bàn, 12 Mặt cắt).
- **Một bộ điều phối vùng trống** `src/giao-dien/vung-trong.ts` (`layBoGiu(map)`): mỗi công cụ đăng ký `DoiTuongGiu` (hình cần lộ theo mức ưu tiên,
  co được không, tự thu gọn thẻ của mình); bộ điều phối tính MỘT lần dịch cho tất cả, **không tự thu nhỏ bản đồ**, giải bằng phản hồi dưới 3D
  (nhảy thử – đo lại thật – chọn lời giải gần vị trí ban đầu nhất, chống dao động giữa hai vùng trống), huỷ lượt cũ theo "thế hệ" (không dùng toạ độ cũ).
  Tự nghe: đổi cỡ lớp phủ (ResizeObserver), cuộn khu trên, xoay/nghiêng/đổi cỡ màn. Hàm thuần `timDichChuyen` xét từng hình riêng (khe giữa hai đối tượng được có lớp phủ).
- **Chạm chung** `src/giao-dien/cham-ban-do.ts`: chạm thường theo `congCuCham` (cao độ / mặt cắt), chạm giữ (`ganChamGiu`, la bàn) ở mọi chế độ.
- Tồn đọng Q1: chặn click đối chiếu pointerId; `mousedown` chỉ chặn nút trái (giữ chuột phải trên la bàn vẫn xoay bản đồ); `lostpointercapture`.
- Tồn đọng Q2: 812×375 biểu đồ thấp lại (token theo màn thấp) + tự cuộn bảng vào tầm nhìn; dấu con trỏ thành vòng rỗng lớn hơn A/B (không che chữ B).
- Nên có: thước tỉ lệ tối đa `--rong-thuoc-toi-da` 80 px (không đè ghi nguồn mở ở 375).
- Dấu A, B, con trỏ nằm trên mặt la bàn khi cả hai bật.
- `kiem-la-ban.mjs` 54/54, `kiem-la-ban-tranh-che.mjs` đạt (8 ca giới hạn chỗ như cũ), `kiem-mat-cat.mjs` 59/59 (2 ca giới hạn chỗ ở 375×812).

### Script tránh che chung (`scripts/kiem-tranh-che-chung.mjs`)
- Chạy: `node scripts/kiem-tranh-che-chung.mjs` (cả 6 cỡ) hoặc `... 375x700 812x375` (một phần); `GO_LOI=1` in vết bộ điều phối khi LỖI.
- **Lần 8 (03/12): ĐẠT 109 · GIỚI HẠN CHỖ 47 · LỖI 0** – log đầy đủ: `tien-do/ket-qua-tranh-che-chung.txt`. Lịch sử: lần 2: 25 lỗi → lần 5: 10 → lần 6: 2 → lần 7, 8: 0.
- **Cách phân loại** (mỗi bước đo hình học: lớp phủ khu trên từng thẻ con, nút điều khiển, ghi nguồn, phiên bản; mục tiêu: tâm + tay nắm la bàn, A, B, con trỏ):
  - ĐẠT: mọi mục tiêu lộ và trong màn.
  - GIỚI HẠN CHỖ: bộ điều phối tự báo không vừa (`muc > 0` = phải bỏ bớt điểm, hoặc `rieng` = hai công cụ không cùng vừa nên giữ trọn một công cụ),
    tâm la bàn vẫn lộ và mặt cắt còn con trỏ hoặc một đầu A/B lộ (hoặc, khi `rieng`, ít nhất một công cụ được giữ trọn). Nguyên nhân: không được tự thu nhỏ bản đồ.
    Phần lớn ở 375 dọc/3D (đoạn A–B dài hơn chỗ trống, phối cảnh 3D kéo điểm xa ra sau chân trời) và 375×260.
  - LỖI: còn lại; và zoom tự giảm.
- **Zoom:** 2D không được giảm chút nào. 3D có địa hình: MapLibre tự tính lại zoom khi tâm bản đồ dời qua vùng cao/thấp (giữ độ cao camera, như khi người dùng
  tự kéo) – script cho lệch ≤ 0,5 và đếm (lần 8: 14 lần, cùng các ca 375×260 3D). Bộ điều phối không gọi thu nhỏ ở bất kỳ đâu. **GM duyệt dung sai này.**

### Bộ điều phối – các sửa trong lúc chạy script (03/12)
- Tổ hợp mức **theo từng công cụ** có "giá" (bỏ vòng ngoài la bàn 0,25 < bỏ một điểm mặt cắt 1 < bỏ tay nắm 1,5), không bắt mọi công cụ hạ cùng mức.
- Dưới phối cảnh 3D: tổ hợp không giải hết che thì hạ sang tổ hợp kế tiếp (bỏ bớt điểm xa) thay vì đứng yên.
- Theo dõi cỡ từng khe + thẻ con trong khu trên (khu trên có trần chiều cao: thẻ giãn ra không làm khu trên đổi cỡ → trước đây bị bỏ sót).
- Dấu mặt cắt đo trên chính phần tử dấu (đúng chỗ người dùng thấy).
- Dịch < 0,5 px coi là 0 (sai số dấu phẩy động từng làm bộ giải chạy đủ 20 bước).
- Camera chưa đổi mà điểm trôi ra ngoài (địa hình 3D nạp xong, thẻ giãn) → công cụ đã giữ lần trước vẫn được kéo về.
- Không giải hết được thì nhớ "vân tay" trạng thái, không giải lại y hệt ở lần idle sau (từng gây vòng lặp idle → giải → idle).

### Bài học (cho lessons.md)
- Khung chứa có trần chiều cao (cuộn khi chật): ResizeObserver trên khung không bắt được thẻ con giãn ra – phải theo dõi chính các thẻ con.
- Bộ giải phản hồi: luôn có ngưỡng "coi như 0" và trạng thái tốt nhất để quay về; nhớ trạng thái thất bại để không lặp với sự kiện idle.
- Script kiểm cần chế độ chạy một phần + ghi vết: mỗi lần chạy đủ mất ~25 phút, ghi vết giúp phân biệt lỗi thật / giới hạn thật nhanh hơn đoán.

### File cần GM hỏi người dùng (trùng chức năng sau khi gộp – chưa xoá)
- `src/la-ban/vung-trong.ts`, `src/la-ban/vung-trong.test.ts`: bản cũ của Q1, nay thay bằng `src/giao-dien/vung-trong.ts` (không còn ai import).
  - 03/12: GM báo người dùng đồng ý xoá. Phiên Q1 thử `git rm` nhưng bị bộ duyệt quyền tự động của phiên chặn (đồng ý chỉ được chuyển qua GM). **Chưa xoá**: cần người dùng duyệt trực tiếp trong phiên Q1, hoặc GM/người dùng tự xoá. Đã sửa comment tham chiếu trong `src/giao-dien/vung-trong.test.ts`.

### Quyết định
- Không tự thu nhỏ bản đồ (theo lệnh). Vì vậy khi người dùng tự **mở** bảng trên màn rất chật và đoạn A–B dài hơn chỗ trống, không thể lộ cả A, B, con trỏ:
  bộ điều phối giữ theo thứ tự con trỏ + A → con trỏ + B → con trỏ; script ghi "GIỚI HẠN CHỖ" kèm số đo (bộ điều phối tự báo không vừa, zoom không giảm).

