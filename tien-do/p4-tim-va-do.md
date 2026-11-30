# Sổ phiên con P4 – Tìm & đo

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** tìm địa điểm (B2) và hiện cao độ tại điểm (B8).
- **Model:** Sonnet. **Nhánh:** `claude/p4-tim-va-do` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (B2, B8, B9, B13), `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** P2 (giao diện, nhánh `claude/p2-giao-dien`). P2 sẽ ghi khe cắm bố cục cho ô tìm kiếm + ô cao độ vào
  `docs/hop-dong-tich-hop.md` trên nhánh của P2 — đọc bằng `git fetch origin claude/p2-giao-dien` + `git show`. Chưa có thì
  làm logic + giao diện tối thiểu dùng token sẵn có, để ráp sau.
- Chỉ làm trong `src/tim-kiem/` (+ test) và 1 dòng gọi khởi tạo trong `src/main.ts`. Dùng hàm đọc cao độ dùng chung ở `src/cao-do/` (không sửa).
  File chung (`trang-thai.ts`, `nguon.ts`): chỉ **thêm**, ghi lại trong sổ.

### Phạm vi
1. **Tìm theo tên (B2):** Nominatim, chỉ gửi khi bấm Enter/nút Tìm (không gợi ý khi gõ), ≤ 1 yêu cầu/giây, ghi nguồn OSM/Nominatim;
   tiếng Việt có dấu và không dấu ("Đà Lạt", "da lat"); nhiều kết quả thì cho chọn; lỗi mạng báo rõ.
2. **Tìm theo tọa độ (B2):** số thập phân ("22.3033, 103.775") và độ-phút-giây có N/S/E/W; báo lỗi rõ khi sai phạm vi; chạy không cần mạng.
   Tách hàm phân tích tọa độ thuần + test đầy đủ (thứ tự lat/lng, bán cầu, giới hạn, định dạng sai).
3. **Cao độ tại điểm (B8):** chạm (tablet) hoặc rê chuột (máy tính) hiện cao độ (m) + tọa độ; dùng hàm đọc cao độ dùng chung
   (không nhân phóng đại, chạy cả 2D); vùng không có dữ liệu hiện rõ "không có dữ liệu". Chạm không được cản kéo/xoay bản đồ.
4. Màu/kích thước chỉ dùng token (B13); vùng chạm ≥ 44 px (B9).

### Tiêu chuẩn đầu ra
- Đạt B2, B8 (ngưỡng: ≤ 30 m vùng thoải, ≤ 50 m đỉnh nhọn; Fansipan là đỉnh nhọn).
- Test cho phân tích tọa độ và tìm kiếm (giả lập Nominatim, không gọi mạng trong test).
- `npm run build` + `npm test` sạch; ảnh chụp tìm "da lat" và chạm hiện cao độ ở Fansipan lưu `docs/anh/`.
- Không xoá file khi chưa báo GM.

### Báo cáo
Cập nhật sổ thường xuyên, commit + push. Xong ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái và nhắn GM (send_message tới phiên cha).

## Trạng thái
**ĐÃ XONG – chờ GM chấm** (30/11/2026, nhánh `claude/p4-tim-va-do`)

### Đã làm (toàn bộ trong `src/tim-kiem/` + 1 dòng `khoiTaoTimKiem(map)` trong `src/main.ts`)
| File | Việc |
|---|---|
| `toa-do.ts` (+test) | Phân tích tọa độ thuần: thập phân (dấu chấm/phẩy thập phân), có chữ N/S/E/W (tiền/hậu tố, thứ tự tự do), độ-phút-giây (° ′ ″ và dạng gõ điện thoại), số âm = Nam/Tây. Lỗi nói rõ: vĩ độ ngoài ±85,05°, kinh độ ngoài ±180°, phút/giây ≥ 60, thiếu/thừa chữ hướng, gợi ý khi nhập ngược thứ tự. Chuỗi không giống tọa độ ("Quốc lộ 6", "da lat") trả `khong-phai` → tìm tên. |
| `nominatim.ts` (+test) | Gọi Nominatim (`accept-language=vi`, tối đa 8 kết quả); xếp hàng, cách nhau ≥ 1,1 s kể cả gọi đồng thời; huỷ khi tìm mới; báo rõ lỗi mạng / 429 / 5xx / dữ liệu hỏng; lỗi không làm tắc hàng. Test dùng `fetch` giả, không gọi mạng. |
| `cao-do-diem.ts`, `doc-moi-nhat.ts` (+test) | Ô cao độ: rê chuột (`mousemove`) hoặc chạm/nhấp (`click`, MapLibre không bắn khi kéo/xoay nên không cản kéo bản đồ). Gọi `docCaoDo` chung. Bộ đọc "bản mới nhất thắng" (rê nhanh không dồn ứ). Không có dữ liệu → "Không có dữ liệu cao độ". |
| `tim-kiem.ts` + `tim-kiem.css` | Giao diện: ô nhập + nút Tìm (form, chỉ gửi khi Enter/Tìm; Enter khi đang gõ Telex không gửi), danh sách chọn khi nhiều kết quả, ghi nguồn Nominatim/OSM, một dấu chấm đánh dấu điểm vừa tìm/chạm, `fitBounds`/`flyTo`. Chỉ dùng token; vùng chạm ≥ 44 px. |

### Kết quả kiểm
- `npm test` (27 test, trong đó 19 của P4) và `npm run build` sạch; B13: grep mã màu/px ngoài `token.css` rỗng.
- Thật trên trình duyệt (Nominatim thật): "da lat" → Đà Lạt, cao độ 1.480,2 m. DMS `22°18'11"N 103°46'31"E` → đúng đỉnh Fansipan.
- **Fansipan (B8):** chạm/rê tại 22.30306°N 103.77528°E đọc **3.106,8–3.107,0 m** (chính thức 3.143 m): lệch ~36 m ≤ 50 m (đỉnh nhọn, đúng ngưỡng đã duyệt). Ở 3D phóng đại 3× số đọc vẫn ≈ 3.101–3.107 m (không nhân phóng đại).
- Cảm ứng giả lập 375 px: chạm đọc đúng, không tràn ngang, nút/ô nhập cao 44 px.
- Ảnh: `docs/anh/tim-da-lat.png`, `docs/anh/cham-cao-do-fansipan.png`.

### Chưa làm / lưu ý cho GM
- Nhánh `claude/p2-giao-dien` chưa có trên remote lúc làm → **chưa ráp khe cắm bố cục của P2**. `khoiTaoTimKiem(map, khung?)` nhận khung tuỳ ý (mặc định chèn vào `#khu-tren` của P1); khi P2 có khe cắm chỉ cần truyền phần tử khác.
- Chưa thử trên MatePad thật (G0.4) và chưa đo sai lệch ở 5 điểm đối chiếu còn lại (Đà Lạt, Hà Nội, ĐBSCL, ven biển miền Trung) — chỉ có Fansipan + Đà Lạt (đọc 1.480 m, hợp lý).
- Không sửa file chung nào (`trang-thai.ts`, `nguon.ts`, `token.css` giữ nguyên). Không thêm trường trạng thái (YAGNI: điểm chọn chưa có nơi nào khác cần).

### Cập nhật theo khe cắm P2 (30/11/2026, sau tin GM)
- `khoiTaoTimKiem(map)` gắn vào `#khe-tim-kiem` và `#khe-cao-do` nếu có (hợp đồng mục 10, nhánh P2); không có thì dùng `#khu-tren` (khung P1 trên `main`).
- Markup dùng đúng tên lớp dùng chung của P2: `.o-nhap`, `.the`, `.chu-phu`, `.chu-loi`, `.nut`; token `--mau-loi`, `--ban-do-diem-chon(-vien)`, `--rong-o-tim-kiem`, `--cao-ds-ket-qua` đọc bằng `var(--x, dự-phòng)` (dự phòng là token P1 sẵn có). Không định nghĩa lại token nào.
- **Phụ thuộc:** các lớp/token trên lúc này CHƯA có code trên nhánh P2 (mới có tài liệu); chưa kiểm ráp thật. Sau khi gộp P2: xoá phần trùng trong `src/tim-kiem/tim-kiem.css` (giữ phần bố cục `tk-*`) rồi chạy `scripts/kiem-bo-cuc.mjs`.
- Hiển thị tọa độ hiện là `22.30306°N 103.77528°E` (cùng kiểu ô nhập); ví dụ hợp đồng ghi `° B, ° Đ`. Chưa đổi vì "N" ở ô nhập là North, dễ lẫn với Nam; GM quyết nếu muốn kiểu B/Đ.

## Sửa lỗi vòng 1 (30/11/2026, sau chấm 2 fresher + Codex)
Trạng thái: **ĐÃ XONG VÒNG 1 – chờ GM chấm lại**. Test 44/44 (`npm test`), build sạch, B13 grep rỗng.
Kiểm trên trình duyệt: `node scripts/kiem-cham-3d.mjs` (20 lần chạm sát đỉnh Fansipan ở 3D ×3, nghiêng 60°/75°, 4 mức zoom + danh sách 375 px: **0 lỗi**) và `node scripts/kiem-tim-kiem.mjs` (13 kiểm hành vi: **0 lỗi**). Hai script mới nằm ở `scripts/` (thêm mới, không sửa file cũ).

| # | Lỗi | Đã sửa thế nào |
|---|---|---|
| 1 | Ghi nguồn chỉ hiện khi có danh sách | `Nominatim · © OpenStreetMap` hiện sau **mọi** lần tìm tên (kể cả 1 kết quả tự bay tới, kể cả không có kết quả); tắt khi tìm tọa độ hoặc Esc. |
| 2 | Phân tích tọa độ nhận chuỗi hỏng | Viết lại bằng ngữ pháp chặt: mỗi nửa phải khớp `độ[°] [phút['] [giây["]]`, số phải bắt đầu bằng chữ số. `.5, .5`, `22..3, 103`, ` ,22, 103`, ký hiệu sai thứ tự đều báo lỗi. `10,5` / `22,103` (một dấu phẩy, không khoảng trắng, không dấu chấm) báo "không rõ là một số thập phân hay hai số". Thông báo riêng cho `N22 103E` (trộn kiểu chữ hướng) và `1e3, 5` (ký hiệu khoa học). +4 nhóm test. |
| 3 | Chạm sát đỉnh ở 3D đọc điểm sau đỉnh (~7,6 km) | Tái hiện được: chạm lệch 6 px trên đỉnh thì tia nhìn lướt qua đỉnh. Nay chạm dò thêm 3 vòng × 8 hướng (tới nửa vùng chạm); nếu điểm chạm chính rơi xa hơn ngưỡng so với nhóm điểm gần camera thì lấy điểm của nhóm gần **sát ngón tay nhất** và hiện cảnh báo "Chạm sát đường chân núi (3D) nên đã lấy điểm gần hơn…". Chạm đúng đỉnh vẫn đọc chính xác (3.107 m), không cảnh báo. Logic thuần ở `chon-diem.ts` (+test). Kết quả script: mọi ca cách đỉnh ≤ 0,4 km. Bắt buộc dùng cảnh báo vì không thể biết ý ngón tay 100 %. |
| 4 | Fetch không hạn giờ; Esc/chạm không huỷ; hàng đợi theo đối tượng | `AbortSignal.timeout(10 s)` gộp với tín hiệu huỷ; báo "không phản hồi quá 10 giây", hàng đợi vẫn chạy tiếp. Esc, chạm bản đồ, tìm mới đều huỷ yêu cầu; kết quả về muộn bị bỏ (kiểm thật với route giả chậm 2,5 s). Hàng đợi 1 yêu cầu/giây là `timTheoTen` ở cấp module (một thể hiện duy nhất); `taoTimTheoTen` chỉ dùng cho test. |
| 5 | Ô cao độ | Có nhãn ("Cao độ tại con trỏ" / "…tại điểm đã chọn") và nút đóng (×, vùng chạm 44 px; đóng rồi rê chuột không tự mở lại, bỏ luôn dấu điểm). Tìm mới (kể cả tìm lỗi / ra danh sách) xoá số và dấu cũ. Phân biệt "Không tải được dữ liệu (lỗi mạng)" / "Không có dữ liệu tại điểm này" / "Ngoài phạm vi" (`KetQuaDoc`, bọc `taoBoDocCaoDo` + nguồn DEM chung để bắt lỗi tải ô). Rê liên tục: mọi lần đọc xong đều hiện kèm tọa độ riêng nên không bao giờ trống; điểm đã chọn không bị rê chuột chen; lần đọc treo quá 20 s coi là lỗi tải. Số và tọa độ luôn cùng một lần đọc; nhãn nói rõ là số của con trỏ hay của điểm đã chọn (dấu điểm chỉ đánh dấu điểm đã chọn). Bỏ qua mousemove do trình duyệt tự sinh sau khi chạm. |
| 6 | Tên dài sát mép ở 375 px | Mục danh sách xuống dòng, đệm `--khoang-2`/`--khoang-3`, không cuộn ngang (kiểm 375 px: đệm 12 px hai bên, không tràn). Ô cao độ cũng giới hạn bề rộng để không che bản đồ. |

Lưu ý cho GM:
- Hàm cao độ chung `docCaoDo` không phân biệt "lỗi tải ô" với "không có dữ liệu" (đều trả `null`). P4 tự bọc `taoBoDocCaoDo` (cùng logic, cùng nguồn/bộ đệm DEM `nguonDem`) để phân biệt. Nếu muốn dùng thẳng `docCaoDo`, cần đổi hợp đồng để hàm này tách hai trường hợp.
- `map.transform` không có ở bản MapLibre 6.18 chạy thật; thuật toán chọn điểm dùng `map.getBearing()` thay vì vị trí camera.
- Ảnh mới: `docs/anh/o-cao-do-nut-dong.png`.

## Việc 7: nút định vị "vị trí của tôi" (GM giao thêm 30/11/2026)
Trạng thái: **ĐÃ XONG VÒNG 1 + ĐỊNH VỊ – chờ GM chấm vòng 2**. `npm test` 46/46; `node scripts/kiem-dinh-vi.mjs`: 15 kiểm, **0 lỗi** (Playwright `geolocation` + `permissions`).
- `src/tim-kiem/dinh-vi.ts`: dùng `GeolocateControl` của MapLibre (nút 44 px, chấm vị trí, vòng sai số, bay về vị trí, zoom tối đa 16), đặt `top-right` ngay dưới nhóm nút zoom/la bàn; định vị một lần mỗi lần bấm (`trackUserLocation: false`, không giữ GPS chạy nền → tiết kiệm pin). Hạn giờ 15 s.
- `src/tim-kiem/dinh-vi-chu.ts` (+test): câu lỗi tiếng Việt theo mã (1 từ chối quyền · 2 không có vị trí/GPS · 3 hết giờ) và dòng sai số (luôn hiện "±N m"; > 100 m thì cảnh báo "có thể chỉ định vị bằng WiFi/mạng di động, không có GPS, chỉ mang tính tham khảo").
- Có vị trí → ô cao độ tự hiện cao độ + tọa độ + sai số (nhãn "Cao độ tại vị trí của tôi"). Chạm vào chấm vị trí → hiện lại đúng cao độ của vị trí đó (không đọc điểm lệch theo ngón tay), không đặt dấu điểm thứ hai.
- Quyền đã bị chặn sẵn: MapLibre mặc định **khoá nút** với nhãn tiếng Anh "Location not available" (bấm không thấy gì). P4 dịch nhãn sang tiếng Việt, mở khoá nút, và khi bấm thì báo "Bạn đã từ chối quyền vị trí…" kèm cách bật lại (theo dõi trạng thái quyền, tự cập nhật khi người dùng đổi).
- Kiểm bố cục 375/768/1280 px: nút không chồng lấn nút/ô khác, không tràn, nằm trong màn.
- Chấm vị trí dùng màu mặc định của MapLibre (xanh), chưa có token màu riêng cho "vị trí của tôi" trong `token.css` (P2 sở hữu); nếu muốn đồng bộ bộ thiết kế, nhờ P2 thêm token.
- Cũng đã ghi vào `docs/hop-dong-tich-hop.md` mục 5: P4 bọc `taoBoDocCaoDo` + `nguonDem` (điều kiện P5 phải giữ khi đổi nguồn DEM sang FABDEM).

## Quyết định đã chốt
- Tọa độ không chữ hướng: luôn vĩ trước kinh sau; dấu phẩy thập phân chỉ hiểu khi phân tách bằng `;` hoặc khoảng trắng/", ".
- Giới hạn vĩ độ lấy `VI_DO_TOI_DA` (85,05°) của hàm cao độ chung, không phải 90°, vì bản đồ và DEM không phủ cực.
- Tìm không dấu: giao cho Nominatim (đã kiểm "da lat" ra Đà Lạt), không tự bỏ dấu phía ứng dụng.
- Một dấu điểm duy nhất dùng chung cho kết quả tìm và điểm chạm.
- Tránh cú pháp TypeScript không "xoá kiểu được" (parameter property) vì `node --test` chạy thẳng file .ts.

## Vướng mắc
- Đã ráp khe cắm P2 (xem mục Cập nhật); chưa kiểm ráp thật vì code CSS/token của P2 chưa có.

## Bài học
- Ô tải ở trình duyệt có thể **treo vô hạn** (fetch không hạn giờ, tile DEM): mọi hàng đợi "một việc mỗi lúc" phải có hạn giờ, nếu không một việc treo làm chết cả hàng.
- Chạm sát đường chân núi ở 3D là điều kiện khó: số đo đúng "điểm ảnh bị chạm" nhưng sai ý người chạm. Luôn kiểm bằng chạm lệch vài điểm ảnh quanh đỉnh, không chỉ chạm đúng tâm.
- `AbortSignal.timeout` không giữ tiến trình Node sống: test cần bộ hẹn giờ giữ sống.
- `node --test` chạy TS ở chế độ strip-only: không dùng `constructor(readonly x)`, enum, namespace.
- Script ở `scripts/` import playwright theo đường dẫn repo; muốn chạy kịch bản thử ngoài repo phải import tuyệt đối từ `node_modules`.
