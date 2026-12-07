# HANDOFF: sổ giao ca GM

_Cập nhật: 02/12/2026_

## Đã xong
- Nghiên cứu công nghệ, chốt MapLibre + Mapterhorn + maplibre-contour + OSM + Esri imagery (xem `GOAL.md`).
- Áp dụng mô hình GM: `CLAUDE.md`, `GOAL.md`, `lessons.md`, `HANDOFF.md`, `.claude/settings.json` (plugin chung).

## Đang làm
- **07/12 – Gộp main sửa ảnh vệ tinh mờ** (claude/ve-tinh-net e54f69f): blankTile=false, phóng to ô tổ tiên thật gần nhất (tới z10), 404/ảnh xám không tính chuyển EOX, xuất dùng chung bộ tải; maxzoom giữ 19. Cần người dùng thử trên web thật (khóa Esri) – chưa kiểm được dịch vụ có khóa có nhận blankTile=false.
- **07/12** – Người dùng báo: ảnh vệ tinh zoom gần bị tải lại bản mờ hơn. GM chẩn đoán: Esri chỉ có ảnh tới z17–18 ở vùng núi (Fansipan, Đà Lạt), quá đó trả ảnh 'chưa có dữ liệu' (200) hoặc 404 → thay ô nét bằng ô trống / 404 đếm lỗi → chuyển EOX mờ. Giao subagent sửa trên nhánh `claude/ve-tinh-net` (blankTile=false, phóng to ô tổ tiên gần nhất, 404 không tính chuyển EOX).
- **06/12 – Gộp main Q3** (444dcf7; C4, C5 đạt sau 3 vòng). Tồn đọng: ghi đè giữa 2 tab; tải phông PDF không hạn giờ; thêm điểm lúc hộp nhập mở; URL cấm có '%' lạc. Chờ người dùng thử MatePad (lưu điểm, xuất PDF/PNG, chia sẻ). Sau đó: đợt dọn tồn đọng GĐ2 → nghiệm thu GĐ2.
- **06/12 ~10:20 UTC – Q3 chấm vòng 2:** fresher N đạt hết; Codex còn Medium (URL cấm phân biệt hoa/thường + redirect, cửa kiểm thử ở production, mở khoá kho khi bấm tải, chụp trạng thái sau await, xác nhận nhập dùng phân loại cũ). Gửi Q3 vòng 3 (cuối).
- **06/12 ~09:30 UTC – Q3 chấm vòng 1:** fresher M (Opus) đạt hết (0 yêu cầu FABDEM/EOX khi xuất, PDF dấu đúng); Codex 4 High độ bền (giao thức Esri chung làm bản đồ đang xem rơi EOX; hàng rào URL không chặn; load không hạn giờ; kho điểm hỏng có thể bị ghi đè) + Medium (trộn khung khi kéo lúc xuất, trùng nhiều dòng, thiếu câu miễn trừ Copernicus). Gửi Q3 vòng 2.
- **06/12** – Q3 hỏi: thêm nút làm thanh công cụ tablet dọc xuống 2 dòng. Người dùng chọn: tablet 640–1023 px dùng menu 'Công cụ ▾' chung (Mặt cắt, Lô đất, Hồ sơ = Điểm + Xuất gộp). Đã báo Q3.
- **06/12** – Người dùng đồng ý tạo **Q3 Điểm khảo sát + Xuất** (lưu/in cả lô đất). GOAL C4/C5 cập nhật. Lệnh giao `tien-do/q3-diem-va-xuat.md`, nhánh `claude/q3-diem-va-xuat`, Opus, phiên mới (Q1 context đã lớn): **session_017MdMefxraJv2T76L8wAei3**.
- **05/12 – Gộp main LÔ ĐẤT** (fc38e86, C7). Tồn đọng Low: lô 3 góc thẳng hàng vẫn ra tâm (tuCat bỏ qua tam giác/cạnh kề); cuộn thẻ lô làm ô tìm kiếm khuất nửa ở 1280; lô lớn hơn màn 375 góc tràn mép; cảnh báo cắt chéo ẩn khi màn thấp ≤ 31,25em; cuộn thẻ lô chưa tính dải mờ. Tiếp: người dùng thử → tạo Q3.
- **04/12 ~10:00 UTC – Lô đất chấm vòng 1:** fresher L 8/8 đạt; Codex: lô tự cắt làm tâm văng (High), giữ góc > 600 ms dời la bàn (Medium); Gemini: dải mờ cắt nút thẻ lô 1280, thẻ đè góc @375. Gửi Q1 vòng 2.
- **04/12** – Người dùng yêu cầu **chế độ lô đất**: chọn chạm vẽ góc lô + tâm lô/đặt la bàn vào tâm (GOAL C7). Giao Q1, nhánh `claude/q1-lo-dat`, sổ `tien-do/q1-lo-dat.md`. Q3 làm sau.
- **04/12 – Gộp main độ mờ la bàn** (0c404ca): viền sáng tia tọa, chữ mờ chậm hơn nền (sàn 0,6), thanh trượt đủ ngang. Tồn đọng Low: @375 ở 30 % chữ vòng giữa/ngoài nhỏ, tia tọa đè chữ Ngọ vòng trong.
- **04/12 ~08:00 UTC – Độ mờ la bàn chấm: đạt 5/5** (fresher K + Gemini). Người dùng chọn sửa 2 ý nhỏ trước khi gộp: viền sáng tia tọa; chữ sơn mờ chậm hơn nền. Đã gửi Q1.
- **04/12** – Người dùng đã thử MatePad bản c33aa65; yêu cầu thêm **chỉnh độ mờ la bàn** (mặt la bàn mờ, tia/tâm/tay nắm rõ). Giao Q1, nhánh `claude/q1-do-mo`, sổ `tien-do/q1-do-mo-la-ban.md`; 1 vòng chấm. Sau đó tạo Q3.
- **04/12 – Người dùng duyệt GỘP MAIN tích hợp GĐ2** (8a331db) + xoá src/la-ban/vung-trong*.ts; build sạch, npm test 147/147. Chờ người dùng thử MatePad. **Tồn đọng → Q3/dọn:** 3D điện thoại (375×812 rê biểu đồ + chú giải; xoay −100°; 812×375→375×812 tạm thời); bấm Mở tay cho 2 thẻ cùng mở ở màn thấp; kết quả mặt cắt trễ giành ưu tiên; worker độ dốc lỗi đồng bộ giữ chỗ; hẹn giờ chạm giữ sau blur; 812×375 nút đáy thẻ la bàn bị mờ cắt; tìm kiếm dài đẩy thanh công cụ; 1280 nghiêng dòng cuối thẻ mặt cắt; chạm giữ đặt la bàn lệch 36–62 px so với ngón tay.
- **03/12 ~15:30 UTC – Tích hợp chấm vòng 3 (cuối):** fresher J đo độc lập 217/220 bước đạt, 2D đạt hết, vẽ khi rảnh 0–1 lần/10 s. Còn 3 bước 3D điện thoại (375×812 rê biểu đồ + chú giải; 375×812 xoay −100°; 812×375→375×812 tạm thời). Codex: 2 thẻ cùng mở khi bấm Mở tay, kết quả mặt cắt trễ giành ưu tiên, worker lỗi đồng bộ giữ chỗ, hẹn giờ chạm giữ sau blur; Gemini: 812×375 nút đáy thẻ la bàn bị mờ cắt. Chờ người dùng quyết gộp main + tồn đọng.
- **03/12 ~12:40 UTC – Tích hợp chấm vòng 2** (fresher I Sonnet đo độc lập + Codex + Gemini): 206/213 bước đạt; lỗi còn ở xoay/đổi cỡ màn trên điện thoại (812×375, 375×812 3D), nghi vòng vẽ khi rảnh (jumpTo thừa), tay nắm la bàn chặn pointerdown, thẻ la bàn chiếm nửa màn 812×375, worker độ dốc không nhả chỗ khi lỗi. Gửi Q1 – vòng 3/3 cuối. GM chấp nhận: bỏ lostpointercapture, không vẽ A–B trên đĩa, giữ lâu dời la bàn.
- **03/12** – Người dùng duyệt 3 cách tiết kiệm hạn mức (ghi CLAUDE.md mục 'Tiết kiệm hạn mức'). Ước tính đã báo: GĐ2 xong ~05–06/12, cả dự án ~12–16/12 (phụ thuộc hạn mức).
- **03/12 ~09:30 UTC – Tích hợp GĐ2 chấm vòng 1** (fresher H + Codex + Gemini): tablet/máy tính đạt; điện thoại trượt – script tránh che không đo SVG la bàn (offsetParent) nên báo nhầm; bộ điều phối ưu tiên sai (chấp nhận mức giảm trước khi thử một công cụ trọn, thu gọn thẻ không bao giờ chạy); 812×375 thanh công cụ bị cắt; lịch retry/bộ nhớ thất bại; cham-ban-do pointerId. GM duyệt 3 điểm của Q1 (zoom 3D ≤0,5; giữ trọn ≥1 công cụ; nút biểu tượng 640–1023). Đã gửi Q1 sửa – vòng 2/3.
- **03/12 06:40 UTC** – Q1 (tích hợp) dừng 13:40 UTC 02/12 vì **hết hạn mức TUẦN** (hồi 17:00 UTC 02/12), còn việc chưa push. Đã nhắc làm tiếp. Nhánh claude/tich-hop-gd2 @8238716: gộp xong, vùng trống chung, chạm chung, sửa tồn đọng; còn script tránh che chung + hồi quy + ảnh. 03/12: người dùng ĐỒNG Ý xoá src/la-ban/vung-trong.ts + .test.ts (phiên Q1 bị bộ duyệt quyền chặn xoá → **GM tự xoá khi gộp nhánh vào main**).
- **02/12 ~10:20 UTC – Người dùng quyết NGHIỆM THU Q2 (0a6fdf2)**, lỗi còn lại sửa chung khi tích hợp. Giao phiên Q1 làm **tích hợp GĐ2** trên nhánh `claude/tich-hop-gd2` (lệnh giao `tien-do/tich-hop-gd2.md`). Q2 chờ (chưa archive).
- **02/12 ~10:15 UTC – Q2 hết 3 vòng (0a6fdf2):** C2, C3 đạt; C6 trượt: High – chuỗi xoay→3D nghiêng→đổi cỡ màn làm bản đồ thu nhỏ ~5 nấc, A/B ra ngoài màn (cơ chế vùng trống không vừa thì cứ zoom out); Medium – 812×375 chú giải độ dốc + bảng bị cắt; moveend giữ toạ độ cũ (Codex); panBy cuối không đo lại. Cùng họ lỗi với Q1 H1 (module vung-trong.ts chung) → đề xuất sửa một lần khi tích hợp. Chờ người dùng quyết.
- **02/12 ~08:30 UTC – Q2 chấm vòng 2:** đạt phần lớn; còn 3 Medium (phím mũi tên mặt cắt ít mẫu, A/B không giữ sau xoay/nghiêng, worker không huỷ việc đang trong worker) + Low. GM bác 'thiếu nút xuất' (việc Q3). Đã gửi Q2 – vòng 3 cuối.
- **02/12 ~07:50 UTC – Người dùng quyết: NGHIỆM THU Q1 (fb875c3)**, 4 lỗi còn lại sửa khi tích hợp Q1+Q2 (H1 tránh che dưới phối cảnh 3D, click không theo pointer id, chuột phải kéo xoay, lostpointercapture; + thước đè ghi nguồn @375). Kế hoạch: Q2 đạt → bước tích hợp (gộp vung-trong.ts chung, gộp mục 11 hop-dong, cơ chế chạm bản đồ chung congCuCham) → chấm tích hợp → gộp main → tạo Q3 (điểm khảo sát + xuất) từ main.
- **02/12 ~07:45 UTC – Q1 hết 3 vòng chấm, chưa đạt hết C6** → GM dừng, hỏi người dùng. Còn: H1 3D ngang 812×375 nghiêng 60 sau kéo + xoay thì tâm bị thẻ che (panBy theo pixel màn hình không đúng dưới phối cảnh, không kiểm lại sau khi pan); Codex: chặn click 300 ms không theo pointer id, chuột phải kéo xoay bị chặn khi trên la bàn, mất pointer capture để kẹt 'dang-keo'; kiem-bo-cuc thước tỉ lệ đè ghi nguồn @375 (có thể có sẵn từ main). Logic/WMM/ranh/đọc chữ/vùng chạm đạt. Q2 vòng 2: Codex+Gemini xong, chờ fresher Claude.
- **02/12 ~07:10 UTC – Q2 chấm vòng 1 xong:** C2, C3 đạt; C6 trượt (bảng/chú giải che A/B + con trỏ). Đã gửi Q2 1 High + 4 Medium + 6 Low. Yêu cầu Q2 dùng chung cơ chế 'vùng trống' với Q1 để GM gộp thành module chung khi tích hợp.
- **02/12 06:40 UTC** – hết hạn mức 5 giờ 03:33→06:40. Q1 dừng giữa lúc sửa vòng 2 → đã nhắc làm tiếp. Q2 xong (49f5587) – đang chấm vòng 1: Codex + Gemini xong (lỗi: khoảng cách theo Mercator không phải đường tròn lớn / qua kinh tuyến 180°, viền ô Horn, hàng đợi worker, con trỏ biểu đồ ẩn, trục Y thiếu đơn vị, A bị cắt @375, bảng che điểm A, dấu ngăn nghìn không thống nhất); fresher D đang chạy tiếp. Lưu ý tích hợp: Q1 và Q2 cùng thêm mục 11 vào hop-dong-tich-hop + cùng xử lý chạm bản đồ (Q2 có congCuCham).
- **02/12 ~04:00 UTC – Q1 chấm vòng 2** (fresher C, Codex, Gemini): logic đạt; còn 1 High (la bàn bị lớp phủ che @375 sau các sự kiện khác) + 3 Medium (vùng chạm màn thấp, sơn tọa không nhất quán ở 1 ulp, chặn click) + Low. Đã gửi Q1 sửa – vòng 3 là vòng cuối.
- **02/12 ~03:20 UTC – Q1 chấm vòng 1** (fresher A logic, B tablet, Codex, Gemini soi ảnh): logic/WMM đạt; gửi Q1 sửa 4 Medium (vùng chạm kéo < 44 px, chạm giữ nuốt click, thẻ che la bàn @375, tương phản vòng) + 6 Low. Bác: 'đĩa không ôm địa hình'. Chờ Q1 sửa → chấm vòng 2 bằng fresher mới.
- **02/12 ~01:48 UTC – Người dùng duyệt tiêu chuẩn GĐ2 (GOAL v1).** Đã tạo Q1 La bàn (Opus, `session_017MdMegz1Jh7nbGyCFuKDiA`, nhánh `claude/q1-la-ban`) và Q2 Mặt cắt + độ dốc (Opus, `session_017MdMefTK4okoRHVsZx8Cpv`, nhánh `claude/q2-mat-cat-do-doc`). Lệnh giao: `tien-do/q1-la-ban.md`, `tien-do/q2-mat-cat-do-doc.md`. Q3 (điểm khảo sát + xuất) tạo sau Q1. Lịch kiểm 03:18 UTC.
- 02/12: người dùng muốn **thêm Gemini vào phân việc khi cần**. Đã cài Antigravity CLI (`agy` 1.5.21) + đăng nhập Google OK (thử `agy -p` chạy). Vai trò ghi trong CLAUDE.md mục Gemini. Đã gắn repo GongGong vào phiên (người dùng yêu cầu).
- **01/12 – GM ca 2 nhận ca.** Người dùng chọn (a): bản xuất chỉ dùng nguồn được phép thương mại. Bước tiếp: kiểm điều khoản Esri xuất ảnh tĩnh → chỉnh C5 → trình duyệt tiêu chuẩn GĐ2 + phiên con.
- **01/12 ~15:00 UTC – ĐỔI CA GM (phiên GM cũ đầy context).** Giai đoạn 1 xong và người dùng nghiệm thu; 5 phiên con P1–P5 đã archive (người dùng đồng ý). Đang: **soạn tiêu chuẩn Giai đoạn 2** (`GOAL.md`, bản nháp + góp ý Codex). Bước tiếp cho GM mới: (1) hỏi người dùng quyết **giấy phép khi xuất cho thân chủ** (xem GOAL mục Góp ý Codex); (2) chỉnh tiêu chuẩn theo góp ý hợp lý; (3) trình người dùng duyệt tiêu chuẩn + phiên con (đề xuất: Q1 La bàn – Opus; Q2 Mặt cắt + độ dốc – Opus; sau đó Q3 Lưu điểm + xuất PNG/PDF; **tối đa 2 phiên chạy cùng lúc**, chấm lần lượt).
- Quy tắc báo cáo ngắn (CLAUDE.md) – báo 1–3 dòng.
- 01/12 ~14:40 UTC: **Giai đoạn 1 (P1–P5) đã gộp vào main** sau vòng chấm tích hợp (2 fresher + Codex, không High; sửa N2 nhớ lớp Đường/Nhà 3D/khoảng đồng mức). Còn ghi nhận: nút định vị 1 lần hết giờ trong máy ảo (cần thử MatePad); ghi nguồn thu gọn < 1024 px (đã chấp nhận); geolocation race nhỏ.
- 01/12 ~08:00 UTC: cả 4 phiên đã nghiệm thu. Bước cuối: P2 tích hợp (giao diện chung), GM chấm 1 vòng tích hợp, rồi gộp main → Pages → người dùng thử.
- 30/11 ~16:00–20:10 UTC: chạm giới hạn dùng 5 giờ → 6 fresher dở (P2-C, P3-D, P4-E, P4-F, P5-A, P5-B), đã cho chạy tiếp 20:12 UTC. Đã có: Codex cho P2v2/P3v2/P4v3/P5; fresher P2-D (UX đạt), P3-C (7/7 đã sửa, còn race đo độ dốc).
- GOAL.md v2 **đã được người dùng duyệt** (30/11/2026).
- Tạo phiên P1 Nền tảng (lệnh giao: `tien-do/p1-nen-tang.md`).
- Khóa Esri **đã kiểm tra OK** (30/11/2026): style 200, ô ảnh 200 image/jpeg từ ibasemaps-api.arcgis.com. Chạy lại: Actions → "Kiem tra khoa Esri" (kết quả = commit status `kiem-tra-khoa-esri`).

## Việc chờ người dùng
- Thử bản web trên MatePad (G0.3/G0.4) ngay khi Pages chạy.
- Tạo **secret** `ESRI_API_KEY` (cùng giá trị biến cũ); xóa biến `vars.ESRI_API_KEY` (hỏi người dùng). Workflow kiểm khóa của GM đã đổi sang secrets (commit cục bộ, push sau khi có secret).
- Bật GitHub Pages: Settings → Pages → Source = GitHub Actions.

## Đã chốt thêm
- 01/12: **người dùng thử MatePad: OK → Giai đoạn 1 NGHIỆM THU** (G0.3/G0.4, B1 đạt).
- 01/12: người dùng đồng ý xoá src/lop/nut-tam.ts (giao P3 xoá). P3, P4 dừng ~10:02 UTC (hạn mức), nhắc chạy tiếp 13:54 UTC.
- 01/12: người dùng đồng ý xoá src/tim-kiem/chon-diem.ts + chon-diem.test.ts (mã đoán viền núi cũ của P4).
- 01/12 (người dùng duyệt): P4 chọn (b) → vòng 4 đơn giản hoá (bỏ suy đoán viền núi, nhắc 'Đo chính xác nhất ở 2D', điểm quá xa không hiện số). P3 thêm vòng 4 (ô đồng mức cũ không thay, tim sông, chữ nút). R2: xoá fabdem-v1-2/ + thu/ SAU khi bản fabdem-v1-2-r2 kiểm tốt (P5 làm qua Actions, chỉ chạy tay).
- GM quyết: link có pitch 0 ghi rõ → mở 2D. Nhãn đồng mức cùng định dạng số với ô cao độ ("2 600 m").
- 30/11: R2 sẵn sàng: bucket tianliyan-dem, r2.dev https://pub-87543be5f7af48bcadf8eae3110bb974.r2.dev, CORS, 3 GitHub Secrets (người dùng báo). P5 chạy workflow dữ liệu.
- GM quyết định dạng số: tọa độ 4 số lẻ kiểu quốc tế (22.3031°N); cao độ số mét nguyên, ngăn nghìn bằng khoảng trắng hẹp (3 104 m); thông báo dùng dấu chấm thập phân.
- GM chấp nhận cho P2: nút đôi [2D|3D], thanh trượt khoá ở 2D, ghi nguồn thu gọn < 1024 px, showCompass:false, bản đồ nền không đổi ở chế độ tối, mã màu trong file tĩnh PWA.
- 30/11: người dùng đã bật **Cloudflare R2** (gói miễn phí, có thẻ). Chưa có bucket/khóa — chờ P5 xong giai đoạn A. Dùng lớp Standard; gợi ý người dùng đặt cảnh báo chi phí.
- 30/11 (người dùng duyệt): MatePad OK → **Cổng 0 đạt**. Dùng **FABDEM** (P5, lưu Cloudflare R2 – người dùng đang tạo tài khoản). P3 thêm **đường giao thông** + **khối nhà 3D từ OSM** (mức A). P4 thêm **nút định vị**. Mức B (Google 3D thật) để sau.
- 30/11: Pages đã bật; **link sống** https://hnim1210-hub.github.io/tianliyan/ (G0.1 đạt; kiểm: bản 319a80d, ô Esri 200). Tọa độ hiển thị kiểu quốc tế "22.3031°N 103.7753°E" (người dùng chọn).
- 30/11: người dùng **giữ khóa Esri cũ** (chép sang Secret), chấp nhận rủi ro khóa trong log cũ; không xoá log.
- 30/11: người dùng bảo triển khai tiếp → GM tạo P2 (Opus) + P4 (Sonnet) song song; **giữ P3 đến khi thử MatePad** (P3 ảnh hưởng hiệu năng: đồng mức ~6 s tải).
- 30/11 (người dùng duyệt): G0.3 = thử thật trên MatePad; B8 đỉnh nhọn ≤ 50 m. P1 đã gộp vào main (b34d875 + test B8). Nhánh mặc định = main. Secret ESRI_API_KEY đã có và kiểm OK.
- Repo đã chuyển công khai → hosting GitHub Pages. Nhánh `main` đã tạo.
- Khóa Esri (Public application, chỉ quyền Basemaps, hạn ~11/2027, referrer: hnim1210-hub.github.io, localhost:5173, localhost:4173) đã lưu ở biến Actions `ESRI_API_KEY` (người dùng báo 30/11/2026). GM không đọc được Actions qua proxy → P1 kiểm qua bản build.

## Kế hoạch phiên con Giai đoạn 1 (chưa tạo)
| Phiên | Việc | Chạy khi | Model gợi ý |
|---|---|---|---|
| P1 Nền tảng | Khung Vite/TS/MapLibre, CI + GitHub Pages, địa hình 3D, 2D/3D, đổ bóng, chồng lớp thử (đồng mức/nước/vệ tinh tối thiểu), đo hiệu năng, viết hợp đồng tích hợp → **Cổng 0** | Ngay | Opus |
| P2 Giao diện | Bộ token thiết kế, khung UI (thanh công cụ, bảng lớp, nút bật/tắt), tablet, sáng/tối | Sau Cổng 0 | Opus |
| P3 Lớp dữ liệu | Hoàn thiện đồng mức (khoảng cao đều, đường cái, nhãn), lớp nước, ảnh vệ tinh Esri/EOX, ghi nguồn | Sau Cổng 0, song song P2 | Opus |
| P4 Tìm & đo | Tìm địa điểm (tên + tọa độ), cao độ tại điểm | Sau Cổng 0, song song P2, P3 | Sonnet |

Giai đoạn 2–3 lập kế hoạch sau khi Giai đoạn 1 nghiệm thu.

## Phiên con đang chạy
| Phiên | ID | Nhánh | Trạng thái | Vòng chấm |
|---|---|---|---|---|
| P1 Nền tảng (Opus) | session_017MdMehkGbH3zsWVMZGUwse | claude/p1-nen-tang | **Vòng 3: GM nghiệm thu có điều kiện** – mọi tiêu chí kỹ thuật/bố cục P1 đạt (fresher 6,7 + Codex). Chờ: người dùng đồng ý merge main + bật Pages (G0.1), thử MatePad (G0.3/G0.4), quyết B8. Phiên P1 chờ, chưa archive | 3 |
| P2 Giao diện (Opus) | session_017MdMeiAvfVEdK8WoqD4Yqd | claude/p2-giao-dien | **NGHIỆM THU**; **TÍCH HỢP xong** (294a365): gộp P3+P4+P5, thanh công cụ thật + bảng 'Lớp ▾', ô tìm/cao độ đúng khe, ghi chú FABDEM; 70 test, mọi script đạt trừ 3 lỗi có sẵn (giao P3: thu-dong-muc ca 2, 6b; P4: kiem-cham-3d đồng bằng 80–85°) | 3 |
| P4 Tìm & đo (Sonnet) | session_017MdMef29UbMp3u9jQdeQ9s | claude/p4-tim-va-do | **NGHIỆM THU**, đã dọn xong (6da6497/7f53e38). Chờ gộp | 4 |
| P3 Lớp dữ liệu (Opus) | session_017MdMegj4dYqLjgjur4KRVx | claude/p3-lop-du-lieu | **NGHIỆM THU**, đã dọn xong (8fab34d). Chờ gộp | 4 |
| P5 Mặt đất trần (Opus) | session_017MdMei8t8gseSJGhg5pjqS | claude/p5-mat-dat-tran | **NGHIỆM THU** vòng 2 (ac57d8c): 2 fresher đạt + Codex không High; R2 dọn xong (fabdem-v1-2/, thu/ xoá; fabdem-v1-2-r2/ 6.735 đối tượng). Đang dọn nhỏ (workflow xoá dừng khi liệt kê lỗi, content-type chặt, vung-phu sai cấu trúc). Chờ gộp chung | 2 |

## Tồn đọng chuyển sang phiên sau (từ chấm P1 vòng 3)
- **P3:** ô Esri trả 200 nhưng không phải ảnh (lỗi token 498 dạng JSON) bị tính là thành công → bản đồ trống khi khóa hết hạn/thu hồi (Medium, `tao-ban-do.ts:139`: chỉ tính OK khi content-type image/*). Đổ bóng + đồng mức làm bệt ảnh vệ tinh. Nhãn đồng mức méo ở 3D. Độ rộng nét lớp bản đồ còn số cứng (`cac-lop.ts:76,87,105`) → token. Đồng mức góp ~6 s thời gian tải → cân nhắc bật sau khi địa hình xong. Giữ mã HTTP/cache của ô Esri (Low).
- **P2:** link "Esri" trong ghi nguồn rộng 21 px; ghi nguồn mở ở 375 px quá cao (line-height 44) → dùng padding/vùng chạm ẩn. Nút chế độ 2D/3D khó hiểu. Vòng focus + bo góc nút MapLibre chưa theo token. Thanh công cụ nhảy 2 px khi đổi 2D/3D. Hash thiếu pitch → 3D phẳng; lưu chế độ.
- **Đo tải trong container 17 s** (không GPU) – chờ số thật trên MatePad.
