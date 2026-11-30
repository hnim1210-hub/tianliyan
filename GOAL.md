# GOAL: Tianliyan, website mô phỏng địa hình cho phong thủy sư

> Trạng thái: **BẢN NHÁP, chờ người dùng duyệt** (30/11/2026). Chưa duyệt thì chưa giao phiên con.

## Mục tiêu
Xem thế đất (cao độ, dáng núi, đường đồng mức) và thế nước (sông, suối, hồ) ở bất kỳ đâu trên
trái đất mà không cần đến tận nơi; có chế độ 2D và 3D, đồng mức hiện ở cả hai chế độ.

## Phạm vi sử dụng
- Trước mắt: **dùng cá nhân**. Sau có thể chia sẻ cho người khác xem.
- Thuê bao trả phí cho người khác: **chưa làm**, tính sau (khi đó phải xét lại giấy phép dữ liệu).

## Quyết định đã chốt
| Mục | Chốt | Lý do ngắn |
|---|---|---|
| Thư viện bản đồ | MapLibre GL JS | Miễn phí; 2D/3D chung một bản đồ; đồng mức một nguồn cho cả 2D lẫn 3D; nhẹ trên tablet |
| Cao độ | Mapterhorn (Copernicus GLO-30, 30 m) | Miễn phí, không cần khóa |
| Đồng mức | `maplibre-contour` (tính trên trình duyệt) | Không cần máy chủ |
| Nguồn nước | OpenStreetMap (qua bản đồ nền OpenFreeMap) | Miễn phí, có suối nhỏ |
| Ảnh vệ tinh | Esri World Imagery (dự phòng: EOX Sentinel-2 cloudless) | Đủ nét để thấy nhà, đường, suối |
| La bàn 24 sơn | Hệ **Tam Hợp** | Người dùng chọn |
| Khung kỹ thuật | Vite + TypeScript, web tĩnh, chưa có máy chủ | YAGNI |

## Tiêu chuẩn đầu ra: Giai đoạn 1 (bản tối thiểu dùng được)

### Bắt buộc
- [ ] **B1. Mở được** trên trình duyệt tablet (MatePad 11.5S) và máy tính; bản đồ hiện dưới 5 giây với mạng ổn định.
- [ ] **B2. Tìm địa điểm** theo tên (có tiếng Việt) và theo tọa độ (số thập phân và độ-phút-giây).
- [ ] **B3. Chuyển 2D ↔ 3D** bằng một nút; ở 3D nghiêng/xoay được bằng chạm hai ngón; chỉnh độ phóng đại chiều cao 1×–3×.
- [ ] **B4. Đổ bóng địa hình**, bật/tắt được.
- [ ] **B5. Đường đồng mức** hiện ở **cả 2D và 3D**; ở 3D bám sát mặt địa hình (không lơ lửng, không chìm); chọn khoảng cao đều 5 / 10 / 20 / 50 m hoặc tự động theo mức zoom; cứ 5 đường có 1 đường cái đậm hơn kèm nhãn số mét.
- [ ] **B6. Lớp nguồn nước** (sông, suối, kênh, hồ, ao) màu nổi bật, bật/tắt được, hiện ở cả 2D và 3D.
- [ ] **B7. Ảnh vệ tinh** bật/tắt bằng một nút, phủ được lên cả 2D và địa hình 3D.
- [ ] **B8. Cao độ tại điểm**: chạm (tablet) hoặc rê chuột (máy tính) hiện cao độ (mét) kèm tọa độ.
- [ ] **B9. Dùng tốt trên tablet**: nút bấm ≥ 44 px, không tràn ngang ở bề rộng 375–1280 px, mọi chức năng dùng được bằng chạm.
- [ ] **B10. Ghi nguồn dữ liệu** đúng giấy phép (Copernicus, OpenStreetMap, Esri…), luôn hiện trên bản đồ.
- [ ] **B11. Không tốn phí** ở mức dùng cá nhân; khóa API (nếu có) được giới hạn theo tên miền, không chứa bí mật trong mã nguồn.
- [ ] **B12. Có link truy cập** được tự cập nhật khi `main` thay đổi.
- [ ] **B13. Một bộ thiết kế chung** (màu, chữ, khoảng cách, nút) dùng cho mọi phần giao diện; không có kiểu nút/màu lạc loài.

### Nên có
- [ ] N1. Chế độ sáng/tối.
- [ ] N2. Nhớ vị trí, chế độ và các lớp đang bật lần trước.
- [ ] N3. Cài lên màn hình tablet như app (PWA).
- [ ] N4. Thanh tỷ lệ và mũi tên chỉ Bắc.

## Giai đoạn sau (chưa viết tiêu chuẩn chi tiết)
- **Giai đoạn 2 – Công cụ phong thủy:** la bàn 24 sơn Tam Hợp đặt tại điểm bất kỳ (hiệu chỉnh độ lệch từ),
  mặt cắt địa hình giữa 2 điểm, tô màu độ dốc và hướng sườn, lưu điểm khảo sát kèm ghi chú, xuất ảnh/PDF.
- **Giai đoạn 3 – Phân tích thủy:** hướng nước chảy tính từ địa hình (D8), nước mặt theo mùa (JRC),
  đường đi mặt trời, vùng nhìn thấy.

## Hạn chế dữ liệu đã biết
- Copernicus đo **bề mặt** (tính cả nhà, cây), sai số vài mét → không vẽ đồng mức dưới 5 m.
- Vài vùng Copernicus chưa công bố dữ liệu 30 m; cần kiểm tra vùng Việt Nam.
