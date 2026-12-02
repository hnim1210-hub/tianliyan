# Sổ phiên con Q1 – La bàn 24 sơn

## Lệnh giao việc (GM ca 2, 02/12/2026)
- **Mục tiêu:** la bàn 24 sơn Tam Hợp 3 vòng + bắc từ/bắc thật (GOAL.md **C1, C1b**; giữ **C6**).
- **Model:** Opus. **Nhánh:** `claude/q1-la-ban` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (Giai đoạn 2 + B9, B13), `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** Q2 (mặt cắt + độ dốc, nhánh `claude/q2-mat-cat-do-doc`). Sau Q1 sẽ có Q3 (điểm khảo sát + xuất) dùng dữ liệu hướng của Q1.
- **Phạm vi file:** làm trong `src/la-ban/` (+ test). Gắn vào giao diện qua `src/main.ts` / thanh công cụ (`src/giao-dien/thanh-cong-cu.ts`): chỉ **thêm**, ghi lại trong sổ.
  File chung (`trang-thai`, `cau-hinh/nguon.ts`, `token.css`): chỉ thêm. Token mới thêm vào file token, không viết cứng màu/cỡ.
  Không xoá file khi chưa báo GM.

### Phạm vi
1. **Hàm thuần (tách riêng, test đầy đủ):** góc → sơn ở 3 vòng (Địa bàn 0°, Nhân bàn −7,5°, Thiên bàn +7,5°); nửa khoảng [a, b);
   phân loại theo góc gốc trước khi làm tròn; chuẩn hoá góc âm / ≥ 360°; sơn tọa = hướng + 180°.
   Test hai phía mọi ranh giới ở cả 3 vòng (24 × 3 × 2), 0°/360°, góc âm.
2. **Độ lệch từ WMM2025:** tính tại vị trí + ngày (thư viện có sẵn khoá cứng phiên bản, hoặc tự cài hệ số WMM2025 chính thức – ghi nguồn).
   Đông dương; bắc thật = bắc từ + độ lệch. Test đối chiếu giá trị NOAA (máy tính WMM) tại ≥ 3 điểm (gợi ý: Hà Nội, Đà Lạt, Fansipan), sai ≤ 0,1°.
   Lưu ý mô hình hết hạn 31/12/2029. Hiện cảnh báo ngắn về nhiễu từ thực địa.
3. **Giao diện:** đặt la bàn (chạm giữ hoặc nút "Đặt la bàn"), kéo tâm; nằm trên mặt đất ở cả 2D và 3D; bật/tắt từng vòng;
   nút chuyển bắc từ / bắc thật + hiện số độ lệch; kéo tia hướng từ tâm → hiện góc (1 số lẻ), tên sơn 3 vòng, sơn tọa.
   Góc đọc không đổi khi xoay/nghiêng bản đồ (có test).
4. **Dữ liệu cho Q3:** xuất một kiểu dữ liệu "kết quả đo hướng" (góc, loại bắc, độ lệch, ngày, phiên bản WMM, sơn 3 vòng, sơn tọa)
   và ghi vào `docs/hop-dong-tich-hop.md` (mục La bàn) để Q3 dùng lưu điểm và xuất PDF.

### Tiêu chuẩn đầu ra
- Đạt C1, C1b; không hồi quy giai đoạn 1 (C6: nút ≥ 44 px, không tràn 375–1280 px, token).
- `npm run build` + `npm test` sạch.
- Ảnh chụp lưu `docs/anh/`: la bàn ở 2D, ở 3D nghiêng, màn 375 px; tia hướng hiện đủ 3 vòng.

### Báo cáo
Cập nhật sổ thường xuyên (đã xong / đang làm / quyết định / bài học), commit + push. Xong: ghi "ĐÃ XONG – chờ GM chấm" đầu mục Trạng thái
và nhắn GM (send_message tới phiên cha). Cần ý tưởng/ảnh từ Codex/Gemini thì báo GM.

## Trạng thái
**Đang làm** (02/12/2026): giao diện la bàn.

### Đã xong
- Hàm thuần 24 sơn `src/la-ban/son.ts` + test `son.test.ts` (24 ranh × 3 vòng × 2 phía, 0°/360°, góc âm, làm tròn sau phân loại, sơn tọa).
- WMM2025 `src/la-ban/wmm.ts` tự cài (hệ số chính thức NOAA chép nguyên trong `he-so-wmm2025.ts`, ghi nguồn + sha256).
  Test `wmm.test.ts`: khớp **100 ca kiểm chính thức NOAA** (≤ 0,005°) + máy tính NOAA tại Hà Nội, Đà Lạt, Fansipan (≤ 0,005°).

### Quyết định đã chốt
- **Tự cài WMM2025, không dùng thư viện npm:** gói `geomagnetism` chỉ có tới WMM2020; tự cài ~100 dòng, kiểm bằng 100 ca chính thức của NOAA.
  Ví dụ đời thường: thay vì mua máy tính bỏ túi lạ, tự bấm theo đúng công thức sách giáo khoa rồi dò đáp án cuối sách.
- **Ngày tính độ lệch = ngày theo lịch của máy** (không theo UTC), để 6 giờ sáng ở Việt Nam không bị ghi thành hôm trước.
- Quá 31/12/2029 (hết hạn WMM2025) vẫn tính nhưng đánh dấu `ngoaiHan` để giao diện cảnh báo.

