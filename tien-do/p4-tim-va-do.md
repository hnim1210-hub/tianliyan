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

## Quyết định đã chốt
- Tọa độ không chữ hướng: luôn vĩ trước kinh sau; dấu phẩy thập phân chỉ hiểu khi phân tách bằng `;` hoặc khoảng trắng/", ".
- Giới hạn vĩ độ lấy `VI_DO_TOI_DA` (85,05°) của hàm cao độ chung, không phải 90°, vì bản đồ và DEM không phủ cực.
- Tìm không dấu: giao cho Nominatim (đã kiểm "da lat" ra Đà Lạt), không tự bỏ dấu phía ứng dụng.
- Một dấu điểm duy nhất dùng chung cho kết quả tìm và điểm chạm.
- Tránh cú pháp TypeScript không "xoá kiểu được" (parameter property) vì `node --test` chạy thẳng file .ts.

## Vướng mắc
- Chưa có nhánh P2 để ráp bố cục (xem trên).

## Bài học
- `node --test` chạy TS ở chế độ strip-only: không dùng `constructor(readonly x)`, enum, namespace.
- Script ở `scripts/` import playwright theo đường dẫn repo; muốn chạy kịch bản thử ngoài repo phải import tuyệt đối từ `node_modules`.
