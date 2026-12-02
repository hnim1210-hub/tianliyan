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
**ĐÃ XONG vòng 3 – chờ GM chấm** (02/12/2026).

Tự kiểm vòng 3: `npm run build` sạch; `npm test` 106/106; B13 grep rỗng; `kiem-mat-cat` 54 mục đạt (thêm: 5 cỡ màn × 3D nghiêng 60° xoay 70°,
dời con trỏ, phím mũi tên 265 m Hà Nội, chênh cao khớp tuyệt đối); `kiem-bo-cuc` 3 lần liền 88/88 (sau khi sửa lỗi chập chờn: bộ giữ
khu trên tính ngay trong ResizeObserver); `kiem-ban-phim-ghi-nguon`, `kiem-pwa`, `kiem-cham-3d`, `kiem-tim-kiem`, `kiem-nho-trang-thai` đạt.
Ảnh mới: `docs/anh/q2-mat-cat-{375-nghieng,812-ngang,1280-nghieng,375,768,1280}.png`.

### Vòng 2 – lỗi GM chấm (fresher F + Codex + Gemini) và cách sửa
| # | Lỗi | Nguyên nhân gốc | Sửa |
|---|---|---|---|
| 1 | Mũi tên đứng yên trên mặt cắt ngắn (265 m Hà Nội) | Bước = tổng/100 m < nửa khoảng mẫu → `diemGanNhat` bật về chỗ cũ | `chiSoSauPhim()` (thuần, test): nhảy theo CHỈ SỐ mẫu, ≥ 1 mẫu (~1 % số mẫu); Home/End về hai đầu. Script: 265 m, 5 lần phải đi tiếp, trái lùi đúng 1 mẫu. |
| 2 | A/B bị che/ra ngoài màn sau xoay/nghiêng, không hiện lại | Chỉ kiểm khi có kết quả/lớp phủ đổi cỡ; con trỏ được giữ riêng (có thể đẩy A/B vào dưới lớp phủ); panBy theo điểm ảnh lệch khi nghiêng 3D | A, B, con trỏ là MỘT nhóm điểm (`diemCanThay`); kiểm bắt buộc sau `rotateend`/`pitchend`/`resize`; `giuDiemTrongVungTrong` dịch xong đo lại (tối đa 4 lần); vẫn không vừa (màn chật + nghiêng) → tự thu gọn bảng về một dòng rồi đo lại (người dùng bấm "Mở" thì không tự thu nữa). Dấu bị sườn núi che ở 3D giữ độ đục `--ban-do-do-mo-dau-khuat` (MapLibre mặc định 0,2). Script: 5 cỡ màn × 3D nghiêng 60° xoay 70° + dời con trỏ, đo `elementsFromPoint`. |
| 3 | Việc thứ hai đã vào worker vẫn tính dù đã huỷ | Worker nhận và tính tuần tự, không có cách báo huỷ | `HangDoiHuyDuoc` (thuần, test); luồng chính gửi `{ huy: id }` khi ô bị bỏ; worker nhường lượt (`setTimeout 0`) giữa các ô để nhận tin huỷ, ô bị huỷ trả `daHuy`. |
| 4 | Chênh cao lệch 1 m so với số hiện | Làm tròn hiệu số thay vì hiệu của số đã làm tròn | `chenhCao`, `chenhAB` = hiệu hai số mét đã làm tròn (đúng số đang hiện); test 3106,4/2008,6 → 1 097; script so khớp tuyệt đối. |
| 5 | Số cứng | – | `ANH_MAT_CAT_MAC_DINH` (800×300, ×2); hằng có tên trong script (`VUNG_CHAM`, `CAO_FANSIPAN`, `SAI_SO_DINH_NHON`, `CO_MAN_XOAY`…). |
| 6 | Dòng cuối chú giải bị cắt nửa khi khu trên cuộn | Khu trên chạm trần → cuộn; mép cắt ngang chữ trông như lỗi | Gộp "dưới 5° không tô" vào tiêu đề chú giải (bớt một dòng), rút ghi chú biểu đồ; khu trên còn nội dung khuất thì mép dưới mờ dần (`data-con-duoi`, token `--cao-mo-cuon`). |
| 7 | Nhãn đồng mức "2900 m" | Không phải Q2: `src/lop/nhan-met.ts` (P3, GĐ1) đã chèn U+202F và font OpenFreeMap có glyph này (đã kiểm tệp glyph 8192–8447) → chỉ là khoảng rất hẹp ở cỡ 12 px | Không sửa, báo GM. |
| 8 | `kiem-bo-cuc` thỉnh thoảng sập / chập chờn | (a) Chromium phần mềm chạy lâu một trình duyệt cho cả 8 khung → sập trang; (b) bộ giữ khu trên tính lại ở khung hình KẾ, ở 3D máy yếu trễ hơn thời gian chờ → đo lúc bảng còn chồng ghi nguồn (641×800) | (a) Mỗi khung một trình duyệt riêng, sập thì chạy lại khung đó (tối đa 3 lần); (b) tính ngay trong callback ResizeObserver. 3 lần liền 88/88. |

### Vòng 1 – lỗi GM chấm (fresher D + Codex + Gemini) và cách sửa
| # | Lỗi | Sửa |
|---|---|---|
| 1 | Bảng/chú giải che A, B, dấu con trỏ (375/768/1280) | Module chung `src/giao-dien/vung-trong.ts`: `timDichChuyen`, `phongQuanh` chép nguyên từ Q1 (`src/la-ban/vung-trong.ts`, nhánh q1 @1775ede) + `layVatCan()` (đo lớp phủ thật, khu trên đo từng thẻ con, bỏ phần đã cuộn khuất) + `giuDiemTrongVungTrong(map, diem, {banKinh, thuNho})` (dịch ít nhất, không vừa thì thu nhỏ từng nấc ×0,8). Gọi khi có kết quả, khi lớp phủ đổi cỡ (chỉ khi A, B đang trên màn), khi dấu con trỏ bị che. **GM gộp:** Q1 nên import `timDichChuyen/phongQuanh/HinhChuNhat` từ module này (giữ `chonCoVaDichChuyen` của mình), có thể dùng luôn `layVatCan()` thay `LOP_PHU`. Kiểm bằng `elementFromPoint` tại tâm A, B, dấu con trỏ. |
| 2 | Bảng chiếm ~300 px khi chưa chọn điểm | Chưa có kết quả: chỉ một dòng hướng dẫn + × (46 px). Có kết quả: nút "Gọn/Mở" thu về một dòng tóm tắt. Bật mặt cắt ở màn nhỏ thì tự thu "Công cụ". |
| 3 | Con trỏ trong biểu đồ không hiện | Bật/tắt bằng lớp `.hien` (CSS), không dùng style inline. Script kiểm `display` thật + ảnh. |
| 4 | Viền ô Horn kẹp → đường nối giả | `themVien(o, layKe)` ghép viền 1 điểm ảnh từ 8 ô kề (thiếu ô thì ngoại suy tuyến tính); test địa hình cong qua ranh 4 ô khớp hệt lưới liền. |
| 5 | Ô đã bỏ vẫn được tính | Hàng đợi LIFO ở luồng chính, tối đa 2 ô trong worker; ô bị huỷ bỏ khỏi hàng trước khi gửi; huỷ được kiểm sau khi lấy ô DEM và sau khi tính. |
| 6 | Khoảng cách, qua kinh tuyến 180° | Lấy mẫu theo đường tròn lớn (nội suy cầu), tổng = haversine; 179° Đ→179° T ở vĩ độ 20 ≈ 209 km (test). Đường vẽ = chính các điểm mẫu, kinh độ liền mạch. |
| 7 | Trục Y thiếu "m"; nhãn con trỏ đè trục; dấu ngăn nghìn | Mốc trên cùng ghi "… m"; hàng trên cùng của biểu đồ dành cho nhãn con trỏ; dùng `dinhDangSoCaoDo`/`soNguyenNhomNghin` của GĐ1 (khoảng trắng hẹp). Thêm: chọn bước mốc gần 3 mốc nhất (lỗi cũ có lúc chỉ 1 mốc). |
| 8 | Thang độ dốc khó phân biệt | Bước độ sáng ~0,10 OKLab (cũ ~0,07), độ đục lớp 0,6 → 0,75; vẫn PASS kiểm mù màu. |
| 9 | Số cứng | Token `--net-luoi-bieu-do`, `--dai-vach-bieu-do`, `--net-vien-diem-bieu-do`, `--vach-dut-con-tro`; test màu đọc từ token.css. |
| 10 | Tuyến Fansipan | Đi đúng qua đỉnh (A, B đối xứng qua 22.30306, 103.77528); ngưỡng 3 093–3 193 m → đo được 3 106 m. |
| 11 | Nút × | Hàng đầu không còn lề âm đè lên dòng dưới; kiểm 44×44 + điểm mép 4 cạnh + tâm trúng nút (góc bo tròn thì trình duyệt không nhận chạm ở đúng góc). |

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
- Đo vùng chạm bằng `elementFromPoint` sát góc nút bo tròn luôn trượt (góc nằm ngoài hình nút) → đo ở mép giữa 4 cạnh.
- Hàm chọn bước mốc trục "làm tròn lên" có thể chỉ còn 1 mốc → chọn bước cho số mốc gần mong muốn nhất; test nhiều khoảng.
- Kiểm "không bị che" chỉ sau khi chọn điểm là chưa đủ: thao tác sau đó (xoay, nghiêng, đổi cỡ, dời con trỏ) cũng phải kiểm; và các điểm cần thấy phải giữ CÙNG LÚC, giữ riêng từng cái sẽ đẩy cái kia vào dưới lớp phủ.
- Kịch bản tự động nghiêng/xoay ngay trong lúc hiệu ứng chuyển 3D đang chạy thì bị chính hiệu ứng cắt ngang → chờ chuyển xong rồi mới thao tác.
- Worker nhận tin theo thứ tự: muốn huỷ được việc đã gửi thì worker phải nhường lượt giữa các việc.
