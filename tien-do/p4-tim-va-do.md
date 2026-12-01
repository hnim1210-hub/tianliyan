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

## Sửa lỗi vòng 2 (30/11/2026, vòng sửa cuối theo GM)
Trạng thái: **ĐÃ XONG VÒNG 2 – chờ GM chấm**. `npm test` 53/53, build sạch, B13 rỗng.
Script chứng minh: `node scripts/kiem-vong-2.mjs` (23 kiểm, **0 lỗi**: mục 1, 3, 4, 5, 6, 7, 8) + test đơn vị (mục 2, 9 trong `toa-do.test.ts`; mục 3–4 logic trong `chon-diem.test.ts`). Chạy lại các script cũ sau khi sửa: `kiem-dinh-vi` (0 lỗi), `kiem-tim-kiem` (0 lỗi), `kiem-cham-3d` (0 lỗi).

| # | Lỗi | Đã sửa thế nào / bằng chứng |
|---|---|---|
| 1 | Vòng sai số lớn nuốt mọi cú chạm | `chamVaoChamViTri` chỉ tính phần tử **chấm** hoặc bán kính 22 px quanh chấm; bỏ vòng sai số. Script: sai số 6 km (vòng phủ ~800×800 px), chạm cách chấm 4,1 km → đo điểm khác; chạm đúng chấm → đo vị trí của tôi. |
| 2 | "22.3031-103.7753" thành kinh độ Tây | Dấu "-" dính sau số/ký hiệu hoặc "- " cách rồi tới số → lỗi rõ ("chỉ dùng làm dấu trừ đứng ngay trước số âm"). Hợp lệ vẫn nhận: `22.3, -103.7`, `22.3 -103.7`, `-22.3,-103.7`. Test: 22.3031-103.7753, 22.3-103.7, 22-103, "22.3 - 103.7", DMS có "-"… |
| 3 | Chạm bầu trời ở 3D đọc điểm sau camera | Phát hiện bằng chiếu ngược: `project(unproject(chạm))` lệch > 2 bán kính dò (thực đo trời: lệch 1.400–1.600 px; mặt đất: 0–1 px). Chạm trời → "Chạm vào mặt đất để đo…", không số, bỏ dấu điểm. Rê chuột lên trời cũng không hiện số (hiện câu hướng dẫn). Script: nghiêng 80°/85°, 11 cú chạm mỗi góc từ trời xuống đất: không ca nào có số sai. |
| 4 | Cảnh báo "chân núi" sai chữ/sai chỗ | Chữ mới: "Điểm chạm sát đường viền núi trên nền trời – đã chọn điểm gần nhất trên sườn núi." Chỉ dời + báo khi **có vật che cao hơn** phía trước (≥ 25 m theo `queryTerrainElevation`) và điểm được chọn lệch ≥ 100 m. Đất phẳng sát chân trời: không dời; đọc đúng điểm tia nhìn và (từ nghiêng ≥ 70°) báo "Nghiêng quá nhiều… giảm góc nghiêng hoặc chuyển 2D"; điểm cách tâm bản đồ > 10× cạnh màn hình cũng báo như vậy. Script: chạm ngay đỉnh Fansipan (3D ×3, 60°): không cảnh báo, 3 107 m; lệch 6 px: dời 0,07 km kèm chữ mới; 85°/80°: mọi cú chạm hoặc báo trời, hoặc báo "nghiêng quá nhiều", hoặc đọc đúng chỗ chạm (chiếu ngược ≤ 25 px). |
| 5 | Không có `navigator.geolocation` | Bấm nút → "Thiết bị hoặc trình duyệt này không hỗ trợ định vị…"; nhãn nút nói rõ. Script: giả lập bỏ `navigator.geolocation`. |
| 6 | Esc cần focus; kết quả đọc về muộn ghi đè | Esc nghe ở `document` (chỉ làm gì khi có yêu cầu/danh sách/ghi nguồn đang mở). Ô cao độ có "phiên": mỗi lần chọn/xoá/đóng/báo tin tăng phiên; số điểm chọn chỉ hiện nếu vẫn là điểm đang chọn; số rê chuột chỉ hiện nếu cùng phiên, không có điểm chọn đang chờ và không đang hiện thông báo. Script với **trễ giả 3 s** cho ô DEM: (a) đóng ô rồi số về → ô vẫn đóng; (b) chọn P1 rồi P2 → ô là P2; (c) tìm tọa độ khi số điểm chạm chưa về → chỉ hiện điểm mới; (d) lỗi định vị không bị rê chuột ghi đè; Esc khi ô nhập mất focus huỷ yêu cầu chậm và đóng danh sách. |
| 7 | UX nút định vị | Bấm nút → đóng danh sách, dòng nguồn, yêu cầu tìm đang chạy; hiện "Đang định vị…"; lỗi định vị xoá dấu điểm tìm trước. Script đủ 3 ý. |
| 8 | Định dạng | Tọa độ 4 số thập phân `22.3031°N 103.7753°E`; số trong lỗi tọa độ dùng dấu chấm (`86.5°`, `−85.05° đến 85.05°`); cao độ số mét nguyên ngăn nghìn bằng U+202F (`3 107 m`); "Sai số ±1 850 m" cùng kiểu. Hàm thuần mới `dinh-dang.ts`. |
| 9 | "22,3 103" báo sai chỗ | Dấu phẩy nằm giữa hai chữ số mà vẫn còn khoảng trắng → báo "dấu phẩy vừa có thể là dấu thập phân, vừa có thể là dấu tách…" (không còn "phút phải nhỏ hơn 60"). Hợp lệ giữ nguyên: `22,3033 103,775` (hai dấu phẩy thập phân), `22.3, 103.7`, `22 ,103`. |

## Sửa lỗi vòng 3 (vòng 4 theo GM, cách đơn giản hoá – 1/12/2026)
Trạng thái: **ĐÃ XONG VÒNG 4 – chờ GM chấm**. `npm test` 53/53, build sạch, B13 rỗng. Script: `kiem-cham-3d` (0 lỗi), `kiem-vong-2`, `kiem-dinh-vi` (0 lỗi), `kiem-tim-kiem` (0 lỗi).
1. **Bỏ suy đoán "viền núi"**: không dò vòng quanh ngón tay, không dời điểm. Đo đúng điểm MapLibre chiếu ra (`e.lngLat`), sau khi loại bầu trời (như vòng 2). Cảnh báo "viền núi/nghiêng quá nhiều" bị bỏ.
2. **Dòng nhắc nhẹ** "Đo chính xác nhất ở chế độ 2D." dưới số khi ở 3D mà nghiêng ≥ 60° hoặc phóng đại > 1.5 (chạm và rê chuột; không áp cho kết quả tìm kiếm/định vị vì tọa độ đó chính xác). 2D thì không có.
3. **Quá xa**: điểm chiếu ra cách tâm bản đồ > 5 lần bán kính khung nhìn → "Điểm này quá xa để đo chính xác – hãy giảm góc nghiêng hoặc chuyển 2D.", không số, không dấu (cả chạm lẫn rê chuột). Hệ số 5 chọn từ đo thực: đáy màn hình ngang 60° ≈ 2,5 và dọc ≈ 4,1 (không bị chặn); dải sát chân trời từ 70° ≈ 17–45 (bị chặn).
4. Lỗi nhỏ: định vị về muộn bị bỏ nếu người dùng đã chạm bản đồ/tìm mới/đóng ô từ lúc bấm nút (số thứ tự hành động); chạm chấm vị trí → xoá dấu điểm cũ; định vị xong → xoá chữ trong ô tìm; thống nhất "tọa độ"; "22 ,3 103" (cùng "22,3 103", "22 103,5"…) báo lỗi lẫn dấu phẩy; `0.0000°N 0.0000°E` (không S/W cho số 0, kể cả −0 và −0.00001).
5. Dọn code: `cao-do-diem.ts` hết phần dò vòng/dời điểm. Người dùng đã đồng ý (qua GM, 1/12/2026) → đã `git rm` đúng 2 file `src/tim-kiem/chon-diem.ts` và `chon-diem.test.ts`; build và test vẫn sạch (còn 42 test).
Kết quả thực đo (script `kiem-cham-3d`): chạm lên mặt đỉnh Fansipan 6–10 điểm ảnh dưới chóp ở 3D ×3, nghiêng 60/70/80°, 4 hướng → luôn ≈ 3 075–3 107 m + dòng nhắc. Chạm đúng điểm ảnh của **chóp** (nằm trên đường viền) đôi khi MapLibre trả mặt đất phía sau đỉnh (ví dụ 1 360 m): đây là giới hạn của cách "đo đúng điểm chiếu ra"; dòng nhắc 2D là biện pháp cho trường hợp này.

## Dọn sau nghiệm thu vòng 4 (1/12/2026)
Trạng thái: **ĐÃ XONG DỌN**. Script: `kiem-cham-3d` (0 lỗi), `kiem-vong-2` (32 kiểm, 0 lỗi), `kiem-dinh-vi`, `kiem-tim-kiem` (0 lỗi); `npm test` 42/42.
1. **GPS về muộn**: không còn để `GeolocateControl` tự hỏi vị trí. Nút tự gọi `getCurrentPosition`; chỉ khi kết quả về mà người dùng chưa chạm/tìm/đóng ô từ lúc bấm nút thì mới gọi `control.trigger()` (nhận lại vị trí từ bộ nhớ đệm 60 s) để bay camera + vẽ chấm/vòng sai số + hiện số. Việc khác đã xảy ra thì bỏ hẳn: không bay, không chấm muộn (script: trễ giả 2 s, bản đồ vẫn ở chỗ cũ, 0 chấm).
2. **Ngưỡng "quá xa"**: đổi từ khoảng cách tới tâm sang **độ phủ điểm ảnh** (mỗi điểm ảnh rộng bao nhiêu lần so với nhìn thẳng từ trên xuống, lấy phía nhỏ hơn trong ±2 điểm ảnh) > 40, cộng chặn phòng hờ khi cách tâm > 15 lần bán kính khung nhìn. Đo thực ở đồng bằng: 70° dải 10–50 % chiều cao màn hình có độ phủ 3–34 (cho đo); sát chân trời 57–15 000 (chặn). Script: Fansipan ×3 nghiêng 70°, chạm ở 25/30/40/50/65 % chiều cao màn hình → đều ra số + dòng nhắc; đồng bằng 80°/85° vẫn chặn đúng dải chân trời (không số, không dấu).
3. **Dòng nhắc 2D** cập nhật ngay khi đổi chế độ/nghiêng/phóng đại (nghe `theoDoi` và sự kiện `pitch`): script hạ nghiêng 30° + ×1 → biến mất; ×3 → hiện lại; 2D → biến mất.

## Sửa tích hợp (1/12/2026, sau khi P2 ráp 4 phần)
Trạng thái: **ĐÃ XONG SỬA TÍCH HỢP**. Đã merge `origin/claude/p2-giao-dien` (294a365) vào nhánh P4 (không xung đột). `npm test` 70/70, build sạch; `kiem-cham-3d`, `kiem-vong-2`, `kiem-tim-kiem`, `kiem-dinh-vi` đều 0 lỗi trên bản đã gộp.
- **Nguyên nhân báo "3 m" sai chỗ ở đồng bằng nghiêng 80–85°: lỗi của script kiểm, không phải của ứng dụng.** Ở bản gộp, thanh ghi nguồn (P2) rộng ra và phủ lên điểm chạm (640, 750) của script: cú chạm không tới bản đồ (không có sự kiện `click`), ô cao độ không đổi; script chỉ ẩn ô và xoá `data-lng` nhưng để lại `data-lat` và chữ cũ, rồi đọc `innerText` của ô ẩn → nhận lại số của lần chạm trước (3 m tại 9.5534°N = điểm chạm ở y=650). Đã kiểm trực tiếp: `unproject`→`project` ở y=750 lệch 0,0 px (đúng chỗ), FABDEM/Mapterhorn không liên quan, ngưỡng "quá xa" không liên quan.
- Đã sửa script: bỏ qua cú chạm bị giao diện che (`elementFromPoint` ≠ canvas, ghi số ca "che"), xoá cả `data-lat` khi làm sạch ô.
- Siết thêm phía ứng dụng cho chắc: dung sai nhận diện "bầu trời" hạ 32 → 12 điểm ảnh (mặt đất thật lệch chiếu ngược 0–1 px, trời lệch hàng nghìn), nên điểm đọc luôn khớp chỗ chạm trong ≤ 12 px hoặc không có số.

## Quyết định đã chốt
- Tọa độ không chữ hướng: luôn vĩ trước kinh sau; dấu phẩy thập phân chỉ hiểu khi phân tách bằng `;` hoặc khoảng trắng/", ".
- Giới hạn vĩ độ lấy `VI_DO_TOI_DA` (85,05°) của hàm cao độ chung, không phải 90°, vì bản đồ và DEM không phủ cực.
- Tìm không dấu: giao cho Nominatim (đã kiểm "da lat" ra Đà Lạt), không tự bỏ dấu phía ứng dụng.
- Một dấu điểm duy nhất dùng chung cho kết quả tìm và điểm chạm.
- Tránh cú pháp TypeScript không "xoá kiểu được" (parameter property) vì `node --test` chạy thẳng file .ts.

## Vướng mắc
- Đã ráp khe cắm P2 (xem mục Cập nhật); chưa kiểm ráp thật vì code CSS/token của P2 chưa có.

## Bài học
- Chạm vòng sai số: một phần tử "phủ cả màn hình" không được dùng để quyết định cú chạm nào thuộc về nó; luôn kiểm bằng ca cực đoan (sai số 6 km).
- Điểm chạm lệch xa chưa chắc là đường viền núi: phải kiểm có **vật che cao hơn** phía trước hay không; đất phẳng sát chân trời chỉ cần nói thẳng "nghiêng quá nhiều".
- Mọi thao tác bất đồng bộ có thể bị người dùng thay đổi giữa chừng (xoá, chọn chỗ khác) cần mã "phiên"; kiểm bằng trễ giả (route trễ ô DEM 3 s), không chỉ chạy ở tốc độ thường.
- Script kiểm: `innerText` đổi U+202F thành khoảng trắng thường nếu chuẩn hoá `\s`; so khớp ký tự đặc biệt qua `textContent`.
- Ô tải ở trình duyệt có thể **treo vô hạn** (fetch không hạn giờ, tile DEM): mọi hàng đợi "một việc mỗi lúc" phải có hạn giờ, nếu không một việc treo làm chết cả hàng.
- Chạm sát đường chân núi ở 3D là điều kiện khó: số đo đúng "điểm ảnh bị chạm" nhưng sai ý người chạm. Luôn kiểm bằng chạm lệch vài điểm ảnh quanh đỉnh, không chỉ chạm đúng tâm.
- `AbortSignal.timeout` không giữ tiến trình Node sống: test cần bộ hẹn giờ giữ sống.
- `node --test` chạy TS ở chế độ strip-only: không dùng `constructor(readonly x)`, enum, namespace.
- Script ở `scripts/` import playwright theo đường dẫn repo; muốn chạy kịch bản thử ngoài repo phải import tuyệt đối từ `node_modules`.
