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
**ĐÃ XONG VÒNG 1 – chờ GM chấm lại** (30/11/2026).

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
- Bảng khoảng đồng mức chỉ theo zoom không đủ: núi dốc và đồng bằng cần khoảng khác nhau ở cùng zoom → tính theo độ dốc thực.
- Bài thử "không lộ khóa" phải bắt cả **đối tượng lỗi** trong console (không chỉ chữ), và tách dòng do trình duyệt tự ghi.
- `text-max-angle` nhỏ (25°) làm nhãn đồng mức gần như biến mất khi nghiêng mạnh ở 3D (góc cong trên màn hình lớn) → đo bằng
  `queryRenderedFeatures` đếm nhãn trước khi chọn giá trị.
- Lớp ẩn (`visibility: none`) không làm nguồn tải ô (MapLibre chỉ tải nguồn có lớp đang hiện) → khối nhà ở 2D không tốn mạng.
