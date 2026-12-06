# GOAL: Tianliyan, website mô phỏng địa hình cho phong thủy sư

> Trạng thái: **v2 – ĐÃ DUYỆT** (30/11/2026). Đã qua Codex soi.

## Mục tiêu
Xem thế đất (cao độ, dáng núi, đường đồng mức) và thế nước (sông, suối, hồ) ở bất kỳ đâu trên
trái đất mà không cần đến tận nơi; có chế độ 2D và 3D, đồng mức hiện ở cả hai chế độ.

## Phạm vi sử dụng
- Trước mắt: **dùng cá nhân**. Sau có thể chia sẻ cho người khác xem.
- Thuê bao trả phí: **chưa làm**. Khi làm phải xét lại giấy phép ảnh vệ tinh và chuyển khỏi
  GitHub Pages (GitHub Pages không cho chạy dịch vụ thương mại).

## Quyết định đã chốt
| Mục | Chốt | Lý do ngắn |
|---|---|---|
| Thư viện bản đồ | MapLibre GL JS (khóa cứng phiên bản) | Miễn phí; 2D/3D chung một bản đồ; nhẹ trên tablet |
| Cao độ | Mapterhorn (terrarium, nền Copernicus GLO-30) | Miễn phí, không cần khóa |
| Đồng mức | `maplibre-contour` chạy trong web worker, dùng chung ô cao độ với lớp 3D | Không cần máy chủ, không tải dữ liệu hai lần |
| Nguồn nước | OpenStreetMap qua OpenFreeMap | Miễn phí, có suối nhỏ |
| Ảnh vệ tinh | Esri World Imagery **có xác thực** (khóa ArcGIS giới hạn theo tên miền); dự phòng EOX | Đủ nét thấy nhà, đường, suối; đúng điều khoản |
| Tìm địa điểm | Nominatim: tìm khi bấm Enter (không gợi ý khi gõ), ≤ 1 lần/giây; tìm theo tọa độ chạy không cần mạng ngoài | Đúng chính sách Nominatim |
| Hosting | GitHub Pages (repo công khai) | Miễn phí |
| La bàn 24 sơn | Hệ **Tam Hợp** | Người dùng chọn |
| Khung kỹ thuật | Vite + TypeScript, web tĩnh | YAGNI |

## Điểm đối chiếu dùng để chấm
- **Đỉnh Fansipan** (cao chính thức 3.143 m), **Đà Lạt**, **Hà Nội**, **một điểm ở đồng bằng sông Cửu Long**,
  **một điểm ven biển miền Trung**.
- **Thiết bị:** Huawei MatePad 11.5S (người dùng thử tay) + Chrome máy tính giả lập CPU chậm 4× (đo tự động).

## Tiêu chuẩn đầu ra: Giai đoạn 1

### Cổng 0: Bản thử nền tảng (phải đạt trước khi chia việc song song)
- [ ] **G0.1** Link GitHub Pages chạy được, hiện mã commit đang chạy.
- [ ] **G0.2** Có đủ chồng lớp thật: địa hình 3D + đồng mức + nước + ảnh vệ tinh.
- [ ] **G0.3** (sửa 30/11/2026, người dùng duyệt) Container cloud không có GPU nên **không dùng số đo tự động làm tiêu chí đạt**;
  đo tự động chỉ để tham khảo/so sánh. Đạt khi người dùng thử trên MatePad (G0.4): bản đồ dùng được trong ≤ 5 giây,
  kéo/xoay 3D bật mọi lớp không giật khó chịu, không mất bản đồ (mất ngữ cảnh WebGL).
- [ ] **G0.4** Người dùng mở trên MatePad, xoay ngang/dọc, kéo 5 phút không treo, không giật khó chịu.
- [ ] **G0.5** Có tài liệu "hợp đồng tích hợp" (`docs/hop-dong-tich-hop.md`): tên nguồn dữ liệu, thứ tự lớp,
  hàm đọc cao độ dùng chung, trạng thái giao diện dùng chung.

### Bắt buộc
- [ ] **B1. Mở được** trên MatePad và máy tính (đo theo G0.3, G0.4).
- [ ] **B2. Tìm địa điểm:**
  - Theo tên tiếng Việt, có dấu và không dấu (ví dụ "Đà Lạt" và "da lat" đều ra Đà Lạt).
  - Theo tọa độ thập phân và độ-phút-giây (có N/S/E/W).
  - Tọa độ sai phạm vi thì báo lỗi rõ ràng.
  - Tìm theo tọa độ vẫn chạy khi dịch vụ tìm tên bị lỗi.
- [ ] **B3. Chuyển 2D ↔ 3D** bằng một nút; ở 3D nghiêng/xoay bằng hai ngón; phóng đại chiều cao 1×–3×.
- [ ] **B4. Đổ bóng địa hình**, bật/tắt được.
- [ ] **B5. Đường đồng mức:**
  - Hiện ở cả 2D và 3D.
  - Ở 3D bám mặt địa hình khi nghiêng tối đa và phóng đại 3× (ảnh chụp tại 5 điểm đối chiếu, không có đoạn lơ lửng hay chìm thấy rõ).
  - Chọn khoảng cao đều 5 / 10 / 20 / 50 m hoặc tự động theo zoom.
  - Cứ 5 đường có 1 đường cái đậm hơn kèm nhãn số mét.
- [ ] **B6. Lớp nguồn nước** (sông, suối, kênh, hồ, ao): bật/tắt, hiện ở cả 2D và 3D; có ghi chú
  "bản đồ không vẽ suối ≠ không có suối".
- [ ] **B7. Ảnh vệ tinh**: bật/tắt bằng một nút; phủ lên cả 2D và 3D; dùng nguồn có xác thực đúng điều khoản.
- [ ] **B8. Cao độ tại điểm**:
  - Chạm (tablet) hoặc rê chuột hiện cao độ (m) + tọa độ.
  - Lấy từ dữ liệu gốc, **không bị nhân theo độ phóng đại**, chạy cả ở 2D.
  - Sai lệch so với cao độ chính thức: ≤ 30 m ở vùng thoải; ≤ 50 m ở đỉnh nhọn (giới hạn dữ liệu DEM 30 m, người dùng duyệt 30/11/2026). Fansipan (3.143 m) là ca đỉnh nhọn.
- [ ] **B9. Dùng tốt trên tablet**: nút ≥ 44 px; không tràn ngang ở 375–1280 px; mọi chức năng dùng được bằng chạm.
- [ ] **B10. Ghi nguồn dữ liệu** (Copernicus/Mapterhorn, OpenStreetMap, Esri) luôn hiện và đúng theo lớp đang bật.
- [ ] **B11. Không tốn phí** ở mức dùng cá nhân:
  - Khóa ArcGIS chỉ có quyền đọc bản đồ nền và giới hạn theo tên miền.
  - Hết hạn mức thì tự chuyển sang ảnh EOX kèm thông báo.
- [ ] **B12. Tự triển khai**: mỗi lần `main` đổi, GitHub Pages tự cập nhật (G0.1).
- [ ] **B13. Bộ thiết kế chung**:
  - Mọi màu, cỡ chữ, khoảng cách lấy từ biến token trong một file.
  - Không có mã màu viết cứng ngoài file token (kiểm bằng tìm kiếm trong mã).

### Nên có
- [ ] N1. Chế độ sáng/tối.
- [ ] N2. Nhớ vị trí, chế độ và các lớp lần trước (lưu trên máy).
- [ ] N3. Cài lên màn hình tablet như app (PWA, chỉ lưu sẵn phần giao diện).
- [ ] N4. Thanh tỷ lệ và mũi tên chỉ Bắc.

> **Giai đoạn 1: ĐÃ NGHIỆM THU 01/12/2026** (người dùng thử MatePad OK). Kèm thêm: đường giao thông, khối nhà 3D OSM, định vị, mặt đất trần FABDEM cho Việt Nam.

## Tiêu chuẩn đầu ra: Giai đoạn 2 – Công cụ phong thủy (v1 – ĐÃ DUYỆT 02/12/2026; C4/C5 thêm lô đất 06/12)

Người dùng đã chốt (01/12/2026): la bàn có 3 vòng 24 sơn (Địa bàn chính châm, Nhân bàn trung châm, Thiên bàn phùng châm);
bắc từ và bắc thật có nút chuyển; điểm khảo sát lưu trên máy (có xuất/nhập tệp); xuất ảnh PNG và báo cáo PDF;
**bản xuất cho thân chủ chỉ dùng nguồn được phép thương mại** (phương án a). Đã gộp góp ý Codex soi.

### Bắt buộc
- [ ] **C1. La bàn 24 sơn Tam Hợp**
  - Đặt tại điểm bất kỳ (chạm giữ hoặc nút "Đặt la bàn"), kéo được tâm; hiện ở cả 2D và 3D (nằm trên mặt đất).
  - 3 vòng: Địa bàn chính châm (Tý ở giữa 0°), Nhân bàn trung châm (lệch −7,5°), Thiên bàn phùng châm (lệch +7,5°); bật/tắt từng vòng.
  - Tên 24 sơn tiếng Việt đúng thứ tự (Nhâm, Tý, Quý, Sửu, Cấn, Dần, Giáp, Mão, Ất, Thìn, Tốn, Tỵ, Bính, Ngọ, Đinh, Mùi, Khôn, Thân, Canh, Dậu, Tân, Tuất, Càn, Hợi), mỗi sơn 15°.
  - Kéo một tia hướng từ tâm: hiện góc (độ, 1 số lẻ), tên sơn ở cả 3 vòng, và sơn tọa (đối 180°).
  - Ranh giới: nửa khoảng [a, b); phân loại theo góc gốc trước khi làm tròn hiển thị; có test hai phía mọi ranh giới ở cả 3 vòng, góc 0°/360°, góc âm.
  - Đọc góc không đổi khi xoay/nghiêng bản đồ (có test).
- [ ] **C1b. Bắc từ / bắc thật**
  - Nút chuyển; độ lệch từ theo **WMM2025** tại vị trí và ngày, hiện số độ lệch (đông dương; bắc thật = bắc từ + độ lệch); có test đối chiếu giá trị NOAA tại ≥ 3 điểm.
  - Cảnh báo ngắn: la bàn thật có thể lệch do nhiễu từ tại thực địa.
- [ ] **C2. Mặt cắt địa hình** giữa 2 điểm: biểu đồ cao độ theo khoảng cách (nguồn cao độ chung: FABDEM ở Việt Nam),
  hiện tổng khoảng cách, cao nhất/thấp nhất, chênh cao; chạm biểu đồ thì đánh dấu điểm tương ứng trên bản đồ.
- [ ] **C3. Độ dốc và hướng sườn**: lớp tô màu bật/tắt (độ dốc theo bậc độ; hướng sườn theo 8 hướng), có chú giải.
- [ ] **C4. Điểm khảo sát**
  - Lưu tên, ghi chú, tọa độ, cao độ, hướng la bàn (nếu có, kèm loại bắc, độ lệch, ngày, phiên bản WMM), **lô đất (nếu có, các góc + tâm)**, mặt cắt gần nhất (nếu có), ngày tạo.
  - Danh sách, bay tới, sửa, xoá (có hỏi lại); lưu trên máy.
  - Xuất/nhập tệp JSON có số phiên bản; nhập tệp hỏng báo lỗi rõ, không mất dữ liệu cũ; điểm trùng hỏi giữ/ghi đè.
  - Nhắc sao lưu (dữ liệu trình duyệt có thể bị xoá).
- [ ] **C5. Xuất PNG và PDF**
  - PNG: khung bản đồ hiện tại + la bàn + tọa độ + ghi nguồn.
  - PDF A4 tiếng Việt (phông đủ dấu): ảnh 2D và 3D, tọa độ, cao độ, hướng ở 3 vòng (kèm loại bắc, độ lệch), **lô đất + tâm lô nếu có**, mặt cắt nếu có, ghi chú, ghi nguồn và giấy phép.
  - **Giấy phép (phương án a):** bản xuất **không** chứa FABDEM, EOX. Cao độ/đồng mức/3D/mặt cắt trong bản xuất lấy từ Copernicus (qua Mapterhorn; phiên con kiểm nguồn Mapterhorn ở Việt Nam là Copernicus). Đang dùng EOX thì ảnh vệ tinh bị bỏ khỏi bản xuất kèm ghi chú.
  - **Esri trong bản xuất (được phép, điều khoản đã kiểm 01/12):** ảnh tĩnh, không giao ô ảnh gốc; ghi "Powered by Esri" và nguồn ảnh đọc từ dữ liệu Esri (hiện là "Esri, Vantor, Earthstar Geographics, and the GIS User Community"), không bị che.
  - Ghi nguồn Copernicus đúng mẫu giấy phép ("produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved") và © OpenStreetMap contributors.
  - Chạy được trên MatePad (lưu/chia sẻ tệp); thiếu ảnh hoặc ghi nguồn thì báo lỗi rõ, không xuất bản thiếu.
- [ ] **C7. Lô đất** (người dùng yêu cầu 04/12/2026)
  - Công cụ "Lô đất": chạm lần lượt các góc lô trên bản đồ (2D và 3D) để vẽ đa giác; kéo chỉnh từng góc; xoá góc vừa đặt; đóng lô; xoá lô (có hỏi lại).
  - Hiện viền + nền mờ của lô ở 2D và 3D (bám mặt đất).
  - Tính **tâm lô** (trọng tâm đa giác, đúng cả lô lõm); nút "Đặt la bàn vào tâm lô" đặt la bàn 24 sơn đúng tâm.
  - Dùng chung cơ chế chạm và bộ giữ vùng trống của GĐ2 (không giẫm la bàn, mặt cắt, ô cao độ); nhớ lô trên máy.
  - Nút/góc kéo ≥ 44 px; token; không hồi quy.
- [ ] **C6.** Đạt lại B9 (tablet, ≥ 44 px, không chồng lấn), B13 (token), không hồi quy giai đoạn 1.

### Nên có
- [ ] D1. La bàn hiện thêm vạch 4 hướng chính/8 quẻ ở vòng trong.
- [ ] D2. Nhiều mặt cắt lưu kèm điểm khảo sát.
- [ ] D3. Người dùng đối chiếu la bàn web với la bàn thật tại 1 điểm (thử tay).

## Giai đoạn sau (chưa viết tiêu chuẩn chi tiết)
- **Giai đoạn 2 – Công cụ phong thủy:**
  - La bàn 24 sơn Tam Hợp tại điểm bất kỳ (hiệu chỉnh độ lệch từ, có bộ ca kiểm tra ranh giới sơn).
  - Mặt cắt địa hình.
  - Độ dốc và hướng sườn.
  - Lưu điểm khảo sát.
  - Xuất ảnh/PDF (kiểm lại điều khoản ảnh vệ tinh khi xuất).
- **Giai đoạn 3 – Phân tích thủy:**
  - Hướng nước chảy D8 (giới hạn vùng tính, xử lý vùng trũng/phẳng, đối chiếu với sông thật).
  - Nước mặt theo mùa (JRC).
  - Đường đi mặt trời.
  - Vùng nhìn thấy.

## Hạn chế dữ liệu đã biết
- Copernicus đo **bề mặt** (tính cả nhà, cây), độ phân giải khoảng 30 m → đồng mức 5 m chỉ mang tính tham khảo,
  nhất là dưới rừng và vùng phẳng.
- Mapterhorn ghép nhiều nguồn; cần kiểm vùng Việt Nam có khoảng trống không. Vùng thiếu dữ liệu phải hiện rõ.
