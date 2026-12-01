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
