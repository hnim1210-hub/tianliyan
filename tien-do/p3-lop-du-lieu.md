# Sổ phiên con P3 – Lớp dữ liệu

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** hoàn thiện các lớp dữ liệu để xem thế đất, thế nước: B5, B6, B7, B10 trong `GOAL.md`, cộng thêm lớp đường giao thông và khối nhà 3D.
- **Model:** Opus. **Nhánh:** `claude/p3-lop-du-lieu` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md`, `lessons.md`, `docs/hop-dong-tich-hop.md`, `HANDOFF.md` mục "Tồn đọng" (P3), file này.
- **Song song với:** P2 Giao diện (`src/giao-dien/`, thanh công cụ), P4 Tìm & đo (`src/tim-kiem/`), P5 Mặt đất trần (nguồn DEM FABDEM).
  P3 làm trong `src/lop/` và phần liên quan vệ tinh trong `src/ban-do/tao-ban-do.ts`. Nút bật/tắt lớp mới: chỉ thêm trường trạng thái
  (file chung: chỉ thêm, ghi lại trong sổ) để P2 gắn nút; trong lúc chờ có thể thêm nút tạm theo kiểu thanh công cụ hiện có.
  Nguồn DEM đổi sang FABDEM là việc của P5: P3 chỉ dùng id nguồn DEM qua `src/cau-hinh/nguon.ts`, không phụ thuộc URL cụ thể.

### Phạm vi
1. **Đồng mức (B5):** chọn khoảng cao đều 5/10/20/50 m hoặc tự động theo zoom; cứ 5 đường có 1 đường cái đậm kèm nhãn số mét;
   nhãn dễ đọc ở 3D nghiêng (không méo, không chìm); bám mặt địa hình. Giảm thời gian tải: chỉ bật/tính đồng mức sau khi địa hình
   khung nhìn đầu đã tải (đo trước/sau bằng `scripts/do-hieu-nang.mjs`, ghi `docs/hieu-nang.md`).
2. **Nước (B6):** phân biệt sông / suối / kênh / hồ / ao bằng màu + độ đậm (token); ghi chú "bản đồ không vẽ suối ≠ không có suối".
3. **Vệ tinh (B7):** khi bật vệ tinh, làm nhạt đổ bóng/đồng mức để ảnh không bệt. Sửa tồn đọng: ô Esri trả 200 nhưng không phải ảnh
   (lỗi token dạng JSON) phải tính là lỗi → chuyển EOX (`tao-ban-do.ts` ~139: chỉ OK khi content-type image/*); giữ mã HTTP/cache ô nếu được.
4. **Đường giao thông (mới):** lớp `transportation` (+ tên đường nếu hợp lý) từ OpenFreeMap, phân cấp cao tốc / quốc lộ / tỉnh lộ / đường nhỏ,
   bật/tắt được, hiện ở cả 2D và 3D, không che đồng mức và nước.
5. **Khối nhà 3D (mới, người dùng chọn OSM):** lớp `building` OpenFreeMap dùng `fill-extrusion` theo `render_height`/`render_min_height`,
   chỉ ở 3D và zoom ≥ 15, bật/tắt được, màu theo token, nhà thiếu chiều cao dùng mặc định hợp lý; khối nhà đứng đúng trên mặt địa hình.
6. **Ghi chú dữ liệu:** dòng ngắn trong app: cao độ hiện là bề mặt (gồm nhà và cây) cho tới khi có lớp mặt đất trần của P5.
7. **Ghi nguồn (B10):** đúng theo lớp đang bật. Độ rộng nét và màu lớp bản đồ lấy từ token (hết số cứng `cac-lop.ts:76,87,105`).

### Tiêu chuẩn đầu ra
- Đạt B5, B6, B7, B10 + mục 4, 5, 6 ở trên; B13 không hồi quy (không số cứng ngoài file token).
- Ảnh chụp ở 5 điểm đối chiếu (Fansipan, Đà Lạt, Hà Nội, một điểm ĐBSCL, một điểm ven biển miền Trung): 2D và 3D, có đồng mức, nước,
  đường, khối nhà (Hà Nội), vệ tinh bật — lưu `docs/anh/`.
- `npm run build` + `npm test` sạch; `scripts/kiem-bo-cuc.mjs` không lỗi.
- Không xoá file khi chưa báo GM.

### Báo cáo
Cập nhật sổ thường xuyên, commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" và nhắn GM (send_message, session_id "@parent").

## Trạng thái
**GM ĐÃ NGHIỆM THU (vòng 4). ĐÃ XONG DỌN** – chờ GM gộp với P2, P4, P5 (01/12/2026).

### Sửa sau tích hợp (01/12/2026, trên nhánh đã gộp `claude/p2-giao-dien` 294a365)
- Ca 2 thu-dong-muc: Hội An z13 không có nét là **đúng thực tế**: mặt đất trần FABDEM ở đây cao nhất ~6,5 m (đo lưới 12×12),
  thấp hơn khoảng 10 m, và nét ≤ 0 m bị ẩn. Sửa phép thử: 2a Hội An chỉ kiểm không có nét ≤ 0 m + thứ tự lớp; thêm 2b Ngũ Hành
  Sơn z13,5 (đồi sát biển, có sông): 15 nét, 0 nét ≤ 0 m.
- Ca 6b (và ca 1 làm trễ ô): script chỉ chặn/đếm ô Mapterhorn, nay ô Việt Nam lấy từ FABDEM trên R2 (P5) → chặn cả hai nguồn,
  chỉ đếm file ô `/{z}/{x}/{y}.webp` (không tính `vung-phu.json`).
- Kết quả: thu-dong-muc **19/19 ĐẠT**, thu-du-phong-esri 6/6 ĐẠT, test 70/70. Không sửa mã `src/lop/`.

### Dọn sau nghiệm thu (GM đọc diff, không chấm vòng)
| # | Việc | Đã làm | Chứng minh (`thu-dong-muc.mjs`, 18/18 ĐẠT) |
|---|---|---|---|
| 1 | 3D nghiêng: phần gần camera dùng ô zoom cao hơn nên vẽ dày hơn số trên nút | Chọn cách "nút nói đúng điều người dùng thấy" mà không phải tải lại đồng mức mỗi khi qua mức zoom: sau mỗi lần bản đồ vẽ xong (`idle`), đo bước thực của các nét ở 1/3 dưới màn hình; dày hơn tâm thì nút ghi thêm "gần hơn: X m", aria-label nói rõ | 10a: Fansipan z12,9 nghiêng 70°, 1920 px → "Đồng mức 100 m (tự động; gần hơn: 50 m)", phần gần thực vẽ 50 m |
| 2 | Lần đo đang chờ có thể thay nguồn sau khi đã di chuyển/tắt | Tăng số phiên đo ngay khi `movestart` và khi tắt đồng mức | Mục 1 (race) và 6b vẫn đạt |
| 3 | Bảng "Lớp ▾" | Chạm ra ngoài thì đóng; Esc đóng và trả focus về nút; nút đổi màu khi mở (`aria-expanded`); trình nghe `keydown`/`pointerdown` chỉ gắn khi bảng mở, gỡ khi đóng | 10b |
| 4 | Chữ | "Bản đồ không vẽ suối không có nghĩa là không có suối."; "(đã chọn 5 m – phóng to để thấy)", "(đã chọn 5 m, núi dốc)" | 9, 10d |
| 5 | Khối nhà đặc màu be che ảnh vệ tinh | Bật vệ tinh: `--ban-do-do-mo-nha-anh` 0,45 (thường 0,85). Nước giữ đặc | 10c |

Kiểm chung: test 18/18, kiem-bo-cuc 0 lỗi, grep B13 rỗng, 10 ảnh docs/anh/ chụp lại.

### Sửa lỗi vòng 3 (GM chấm trên 29a6525; người dùng duyệt thêm vòng 4, 3 việc)
Script chứng minh: `node scripts/thu-dong-muc.mjs` thêm mục 7, 8, 9 → **14/14 ĐẠT** trên bản mới. Đối chứng trên bản cũ 29a6525:
mục 7 KHÔNG ĐẠT đúng chỗ GM thấy (Fansipan lần 2: nút 50 m, thực vẽ 10 m), 8a KHÔNG ĐẠT, 9 không chạy được (chưa có nút gộp).

| # | Lỗi | Nguyên nhân thật / cách sửa | Chứng minh |
|---|---|---|---|
| 1 | Nét đang vẽ không khớp nút sau khi đổi chỗ | **Nguyên nhân (đọc mã MapLibre 6.18):** `setTiles()` → `reload(true)`; ô nào đang ở trạng thái `loading` (đang sinh theo ngưỡng cũ) thì MapLibre chỉ đặt `reloadPromise`; khi ô tải xong, lần "tải lại" gửi lệnh `RT` = xử lý lại **dữ liệu ô cũ đã nhận** (`reloadTile` dùng `workerTile.vectorTile` có sẵn), không xin ô mới → ô giữ ngưỡng cũ mãi. Quay lại Fansipan: ô được xin ngay với ngưỡng Hội An (phẳng) trước khi đo xong độ dốc → dính 10 m. **Sửa:** đổi ngưỡng thì gỡ hẳn nguồn + 2 lớp đồng mức rồi thêm lại (mọi ô cũ bị huỷ). Thêm: điểm đo có cao độ ≤ 0 m (biển) tính dốc 0 → Hội An z12 không còn báo 100 m | Mục 7: chuỗi Fansipan → Hội An → Fansipan → Hà Nội → Đà Lạt, đo **bước thực** bằng queryRenderedFeatures (khoảng nhỏ nhất giữa các mức): 50/5/50/5/5 m, đúng bằng số trên nút |
| 2 | Tim sông lộ qua vùng nước mờ | MapLibre không "khoét" được phần tim nằm trong vùng sông, và dữ liệu OSM không cho biết sông nào có vùng. Cách gọn, không làm mất sông nhỏ: **vùng nước vẽ đặc** (độ mờ 1) ở cả bản đồ và vệ tinh; tim sông nằm dưới nên bị che hẳn; sông/suối chỉ có dạng đường vẫn hiện. Bỏ token `--ban-do-do-mo-nuoc-vung-anh` (làm nhạt nước khi bật vệ tinh vốn do tôi tự thêm, lệnh giao chỉ yêu cầu làm nhạt đổ bóng/đồng mức) | Mục 8a/8b + ảnh Long Biên z15 và Thu Bồn khi bật vệ tinh: không còn vạch giữa sông, Đà Lạt vẫn 61 nét suối |
| 3 | Chữ nút đồng mức | Bỏ "Cao đều" và "→". Nút: "Đồng mức 50 m (tự động)", "Đồng mức 5 m", "Đồng mức 50 m (chọn 5 m, núi dốc)" / "(… nhìn xa)", "Đồng mức 5 m (đang tắt)", "Đồng mức tự động (phóng to để thấy)". aria-label đủ khoảng đang vẽ + lý do. **Thanh công cụ 1 dòng ở 800 px:** nút sẵn có đã chiếm 688/728 px nên 3 nút tạm P3 (Đường, Nhà 3D, đồng mức) gộp vào một nút "Lớp ▾" mở bảng nhỏ ngay dưới (đóng bằng nút hoặc Esc) | Mục 9: 800 px 1 dòng; 1024, 1280 px cũng 1 dòng |

Kiểm chung: build sạch, test 18/18, kiem-bo-cuc 0 lỗi, grep B13 rỗng, thu-du-phong-esri 6/6, dùng được 11,0 s (3 lần, như cũ), 10 ảnh docs/anh/ chụp lại.

### Sửa lỗi vòng 2 (GM chấm trên 062ca9e)
Script chứng minh: `node scripts/thu-dong-muc.mjs` (6/6 ĐẠT trên bản mới; **đối chứng trên bản cũ 062ca9e: 1, 2, 5, 6a, 6b KHÔNG ĐẠT**,
riêng mục 3 bản cũ cũng đạt vì không tái hiện được) và `scripts/thu-du-phong-esri.mjs` (6/6). Ảnh trước/sau: `docs/anh/vong2-*`.

| # | Lỗi | Nguyên nhân / cách sửa | Chứng minh |
|---|---|---|---|
| 1 | Lần đo độ dốc cũ về muộn ghi đè khung nhìn hiện tại | Đánh số phiên đo; kết quả của phiên không còn mới nhất bị bỏ | thu-dong-muc mục 1: ô DEM Fansipan trễ 7 s, Hà Nội → Fansipan → Hà Nội: bản cũ cuối **50 m**, bản mới **10 m** |
| 2 | Đồng mức đè mặt nước, viền gai bờ biển, nhãn "0 m" | Không vẽ đồng mức ≤ 0 m **và** vùng nước nằm trên đường đồng mức (đổi THU_TU_LOP, đã ghi hợp đồng). Chọn cả hai vì: lọc ≤ 0 m bỏ viền biển/nhãn 0 m; nước che phần > 0 m cắt ngang sông, đầm, hồ (mặt nước phẳng nên đó là nhiễu) | mục 2: Hội An z13 có 0 nét ≤ 0 m, thứ tự đúng (bản cũ: 6 nét ≤ 0 m). Ảnh `vong2-hoi-an-2d-truoc/sau.png` |
| 3 | Bật vệ tinh thì đồng mức dày (nhãn bội 50/100) | Không tái hiện được trong luồng thường (bật vệ tinh không chạm khoảng đồng mức). Nhãn bội 50/100 khớp bảng **độ dốc = 0** → lần đo bị hỏng (ô DEM chưa về/hết giờ, `docCaoDo` trả null, cũ coi là phẳng) hoặc kết quả cũ ghi đè (lỗi 1). Sửa: đo hỏng > 40 % điểm thì **không tin**, giữ khoảng cũ, thử lại tối đa 3 lần sau 2 s; cộng sửa lỗi 1 | mục 3: Fansipan 3D ×3 bật → tắt vệ tinh: 50 → 50 → 50 m. Test đơn vị `ketQuaDoDoc` |
| 4 | Câu chữ kỹ thuật | Nút: "Cao đều: tự động → đang vẽ 50 m"; chọn tay bị giãn: "Cao đều: 5 m → đang vẽ 50 m (núi dốc, 5 m sẽ dính thành mảng)" hoặc "(đang nhìn xa, …)". Hàm dùng chung `moTaKhoangDongMuc(map)` cho P2. Ghi chú: "Khối nhà tạm ẩn khi phóng đại chiều cao trên ×1,5 vì nhà sẽ chìm vào sườn núi khi phóng đại." Số 1,5 lấy từ `PHONG_DAI_TOI_DA_KHOI_NHA` | Ảnh nút trong docs/anh |
| 5 | Nhãn đồng mức lộn ngược ở 3D | Ở 3D nhãn nằm ngang theo màn hình (`text-rotation-alignment: viewport`) → không thể lộn ngược; 2D vẫn chạy dọc đường. Thêm được nhiều nhãn hơn (39 so với ~30) | mục 5 + ảnh `vong2-fansipan-3d-nhan-truoc/sau.png` (hướng 100°, nghiêng 70°) |
| 6 | Đo khi đồng mức tắt; chớp tắt khi đổi ngưỡng | Tắt đồng mức: không đo (không đọc ô DEM), bật lại thì đo. Ngưỡng trễ: độ dốc đổi ≤ 25 % giữ số cũ → không `setTiles`; chỉ `setTiles` khi URL thật sự đổi; vẫn chờ đứng yên 400 ms | mục 6a: kéo nhẹ 3 lần, đổi 0 lần (bản cũ 2 lần). 6b: tắt đồng mức + đổ bóng, nhảy Đà Lạt: 0 ô DEM (bản cũ 4) |
| 7 | Tim sông đè giữa sông rộng | Đường sông (waterway) nằm dưới vùng nước: sông rộng có vùng thì tim bị che, suối nhỏ vẫn hiện. Gọn, không cần lọc theo zoom | Ảnh Hội An sau |
| 8 (GM bổ sung) | Nhãn đồng mức "2,600 m"/"2.750 m" | Thống nhất với ô cao độ P4 (người dùng chốt): số mét nguyên, ngăn nghìn bằng U+202F, ví dụ "2 600 m". MapLibre `number-format` không chọn được dấu ngăn → `src/lop/nhan-met.ts` tự ghép bằng biểu thức. Đã kiểm font OpenFreeMap có glyph U+202F (rộng 4/24 em, hẹp đúng nghĩa) | Test `nhan-met.test.ts` chạy biểu thức bằng bộ diễn giải của MapLibre (`@maplibre/maplibre-gl-style-spec`, gói đi kèm maplibre-gl): 5 → "5 m", 2600 → "2 600 m", 3005 → "3 005 m", 3143,4 → "3 143 m". Ảnh chụp ở độ nét 2× thấy khoảng hẹp |
| Esri | Codex: thêm ca 403 xen kẽ 200, kiểm "token=" | Ca F (403/200 xen kẽ → giữ Esri); mọi ca kiểm cả khóa và chuỗi `token=` | 6/6 ĐẠT, 0 dòng lộ |

Kiểm chung: build sạch, test 18/18, kiem-bo-cuc 0 lỗi, grep B13 rỗng, dùng được 10,8 s (3 lần, như cũ), 10 ảnh docs/anh/ chụp lại.

### Sửa lỗi vòng 1 (GM chấm trên 99d26cc)
| # | Lỗi | Đã sửa | Kiểm |
|---|---|---|---|
| 1 | Khóa Esri có thể lộ ở console qua `AJAXError(r.url)` | Lỗi ô dùng URL đã bỏ `token` (`boKhoa`), không kèm nội dung phản hồi | `thu-du-phong-esri.mjs` thêm ca E (403) + bắt console (chữ và đối tượng lỗi): 5/5 ĐẠT, 0 dòng lộ khóa. Ghi chú: dòng "Failed to load resource" do **trình duyệt** tự ghi URL tài nguyên lỗi, mã trang không chặn được (khóa vốn nằm trong JS build, an toàn nhờ giới hạn tên miền + quyền) nên không tính. Trên Chromium không giao diện, bản cũ không tái hiện được dòng lỗi MapLibre in khóa |
| 2 | Cầu bị lớp nước che; hầm vẽ như phần nổi | Tách lớp `duong-cau` (brunnel=bridge) nằm trên nước; đoạn hầm/cống của đường và sông suối vẽ mờ (`--ban-do-do-mo-ham` 0,35) | Ảnh Long Biên – Chương Dương: cầu hiện trên sông |
| 3 | Biển và sông vùng gần cùng màu | `--ban-do-nuoc-bien` #7aaed6 → #2f6aa3 (xanh đậm) | Ảnh Hội An: biển tách rõ khỏi sông, đầm |
| 4 | Đồng mức quá dày ở núi dốc; nút báo khác tiền cảnh; hẹn giờ 15 s | Khoảng tự giãn theo **độ dốc** khung nhìn (lưới 7×7 điểm, mỗi điểm đo dốc qua 60 m, lấy phân vị 80) để 2 đường liền kề cách ≥ 5 px ở mỗi zoom ô (áp cho cả tiền cảnh); đo lại sau khi bản đồ đứng yên 400 ms, chỉ tải lại ô khi ngưỡng đổi. Nút ghi "(tâm: … m)". **Bỏ hẹn giờ 15 s** (Codex đúng: có thể bật đồng mức khi ô DEM còn chờ); chỉ còn điều kiện ô DEM tải xong hoặc `idle` | Test mới (15/15). Fansipan z13,5: tự động → 50 m, đọc được; ĐBSCL vẫn 5–10 m. Dùng được 10,2 s (không hồi quy) |
| 5 | Đường nhỏ cùng tông nâu với đồng mức | `--ban-do-duong-nho` #9c9285 → #8b8fa0 (xám xanh) | Ảnh Đà Lạt 2D tách bạch |
| 6 | Khối nhà nửa chìm ở sườn dốc khi ×3 | **Đề xuất (chờ GM duyệt):** ẩn khối nhà khi phóng đại > ×1,5 (`PHONG_DAI_TOI_DA_KHOI_NHA`), ghi chú dữ liệu báo "Khối nhà tạm ẩn khi phóng đại chiều cao trên ×1.5." | Ảnh Fansipan ×3 có dòng ghi chú; Hà Nội ×1,5 vẫn có nhà |
| 7 | Số viết thẳng | Token mới: `--ban-do-khoang-nhan-dong-muc` 320px, `--ban-do-goc-cong-nhan-toi-da` 45deg (dùng cho nhãn đồng mức và tên đường), `--ban-do-cach-dong-muc-toi-thieu` 5px, `--ban-do-do-mo-ham` | Grep B13 rỗng |

Ảnh docs/anh/ chụp lại bằng bản này. kiem-bo-cuc 0 lỗi.

### Việc thêm từ GM (30/11/2026, đã xong)
- Thông báo vệ tinh bỏ chữ kỹ thuật: "Đang dùng ảnh vệ tinh dự phòng (độ nét thấp hơn)." (thiếu khóa);
  "Ảnh vệ tinh chính tạm không tải được – đang dùng ảnh dự phòng (độ nét thấp hơn)." (style lỗi);
  "Ảnh vệ tinh chính bị lỗi – đã tự chuyển sang ảnh dự phòng (độ nét thấp hơn)." (ô lỗi liên tiếp).
  Tên nguồn (Esri / EOX) vẫn hiện đúng trong ghi nguồn. Ảnh docs/anh/ chụp lại.

### Tự kiểm
| Mục | Kết quả |
|---|---|
| `npm run build` | sạch |
| `npm test` | 12/12 đạt (thêm 4 test khoảng đồng mức) |
| `scripts/kiem-bo-cuc.mjs` (đã thêm ghi chú dữ liệu vào danh sách kiểm chồng lấn) | 0 lỗi, 375–1280 px |
| `scripts/thu-du-phong-esri.mjs` (khóa giả) | 4/4 đạt, gồm ca mới D: 200 + JSON lỗi token → EOX |
| Kiểm B13 (grep mã màu/px ngoài token.css) | rỗng |
| Hiệu năng "dùng được" (trung vị 6 lần, CPU 4×) | 16,1 s → **10,5 s** (`docs/hieu-nang.md`, mục P3) |
| Ảnh 5 điểm × 2D/3D, bật mọi lớp + vệ tinh | `docs/anh/` (10 ảnh; vệ tinh là EOX vì container không có khóa) |

### Đã xong
- Đồng mức: chọn 5/10/20/50 m hoặc tự động (`trangThai.khoangDongMuc`, đổi bằng `setTiles` không dựng lại lớp);
  đường cái = 5 × đường con, có nhãn số mét (định dạng `vi`: "2.500 m"); nhãn `text-pitch-alignment: viewport` +
  `text-max-angle 45` cho 3D; **nguồn đồng mức chỉ thêm sau khi ô DEM khung nhìn đầu tải xong** (hoặc `idle`, tối đa 15 s).
- Nước phân loại (OpenMapTiles): vùng biển / sông / hồ / ao (pond, swimming_pool); đường sông / suối / kênh / mương (ditch, drain);
  nước theo mùa (`intermittent`) mờ hơn. Ghi chú "bản đồ không vẽ suối ≠ không có suối" hiện khi bật lớp nước.
- Vệ tinh: bật ảnh thì làm nhạt đổ bóng (0,45 → 0,12), nước vùng (0,85 → 0,35), đồng mức đổi màu sáng, độ đậm 0,75 → 0,45, viền chữ tối.
  Sửa tồn đọng: ô Esri 200 nhưng không phải `image/*` tính là lỗi → chuyển EOX (thêm ca D trong `thu-du-phong-esri.mjs`, 4/4 ĐẠT);
  giữ `cache-control`/`expires`; lỗi HTTP ném `AJAXError` kèm mã.
- Đường giao thông (`duong`, `duong-ten`): cao tốc / quốc lộ (trunk, primary) / tỉnh lộ (secondary) / đường nhỏ / đường sắt; đường nhỏ hiện dần theo zoom;
  nằm dưới nước và đồng mức. Tên đường từ zoom 14.
- Khối nhà 3D (`khoi-nha`): fill-extrusion theo `render_height`/`render_min_height` (OpenMapTiles đã điền mặc định; lưới an toàn 6 m), bỏ `hide_3d`,
  chỉ ở 3D và zoom ≥ 15.
- Ghi chú dữ liệu: "Cao độ là mặt trên cùng (gồm nhà, cây), chưa phải mặt đất trần." luôn hiện.
- Ghi nguồn: theo nguồn đang dùng (MapLibre chỉ ghi nguồn của lớp đang hiện); số cứng độ rộng nét/độ mờ chuyển hết sang token.

### File chung đã sửa (chỉ thêm, cần GM duyệt khi gộp)
- `src/trang-thai/trang-thai.ts`: thêm `khoangDongMuc`, `duong`, `khoiNha` (+ kiểu `KhoangDongMuc`).
- `src/cau-hinh/nguon.ts`: thêm `duong`, `khoi-nha`, `duong-ten` vào `THU_TU_LOP`.
- `src/giao-dien/token.css` (P2): thêm token `--ban-do-*` cho nước, đường, nhà, độ rộng nét, độ mờ, màu khi bật vệ tinh;
  `--co-chu-nhan-dong-muc` 11 → 12 px, thêm `--co-chu-nhan-duong`.
- `src/ban-do/tao-ban-do.ts`: gọi `khoiTaoLop`/`apDungLop`; sửa `taiOEsri` (phần vệ tinh).
- `src/main.ts`: 1 dòng gọi `taoNutTamP3` (nút tạm: Cao đều, Đường, Nhà 3D) – P2 thay thì bỏ.
- `docs/hop-dong-tich-hop.md`: cập nhật mục 3, 4, 6, 7 theo các thay đổi trên.
- `scripts/chup-anh.mjs` (5 điểm), `scripts/kiem-bo-cuc.mjs` (thêm `.ghi-chu-du-lieu`), `scripts/thu-du-phong-esri.mjs` (ca D), `docs/hieu-nang.md` (mục P3).

## Quyết định đã chốt
- Khoảng chọn tay chỉ áp dụng khi không dày hơn 2 lần mức tự động của zoom đó (ví dụ chọn 5 m thì từ zoom 13 mới là 5 m,
  xa hơn dùng 20/50/100 m) để không sinh hàng nghìn đường làm treo tablet. `khoangHieuLuc()` cho biết khoảng đang hiện.
- Phân cấp đường theo thẻ OSM ở Việt Nam: cao tốc = motorway; quốc lộ = trunk + primary; tỉnh lộ = secondary; còn lại là đường nhỏ.
- Đường nằm dưới nước (vùng nước che cầu) vì yêu cầu "không che đồng mức và nước".
- Điểm chụp ĐBSCL: Cái Răng (Cần Thơ); ven biển miền Trung: Quy Nhơn (có núi sát biển, thấy được đồng mức + biển).

## Vướng mắc
- Container không có khóa Esri → ảnh chụp dùng EOX (tối đa z15, mờ ở Hà Nội z16). Bản Pages có khóa sẽ dùng Esri.

## Bài học
- `setTiles()` của MapLibre không đảm bảo thay ô đang tải dở (ô xử lý lại dữ liệu cũ) → đổi tham số sinh ô thì gỡ và thêm lại nguồn.
- Kiểm "nét khớp nút" phải đo **thứ đang vẽ** (queryRenderedFeatures), không chỉ đọc cấu hình (URL).
- Bài thử phải chạy **đối chứng trên bản cũ** để chắc nó bắt được lỗi: lần đầu bài thử race đạt cả trên bản cũ vì tính sai hàng ô (y) cần làm trễ.
- Phép đo bất đồng bộ phải có số phiên; kết quả "không đo được" không được mặc định thành 0.
- Bảng khoảng đồng mức chỉ theo zoom không đủ: núi dốc và đồng bằng cần khoảng khác nhau ở cùng zoom → tính theo độ dốc thực.
- Bài thử "không lộ khóa" phải bắt cả **đối tượng lỗi** trong console (không chỉ chữ), và tách dòng do trình duyệt tự ghi.
- `text-max-angle` nhỏ (25°) làm nhãn đồng mức gần như biến mất khi nghiêng mạnh ở 3D (góc cong trên màn hình lớn) → đo bằng
  `queryRenderedFeatures` đếm nhãn trước khi chọn giá trị.
- Lớp ẩn (`visibility: none`) không làm nguồn tải ô (MapLibre chỉ tải nguồn có lớp đang hiện) → khối nhà ở 2D không tốn mạng.
