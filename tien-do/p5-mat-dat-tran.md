# Sổ phiên con P5 – Mặt đất trần (FABDEM)

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** địa hình, đồng mức và cao độ khi chạm ở **Việt Nam** dùng **mặt đất trần FABDEM** (đã gỡ nhà và rừng) thay cho
  Copernicus bề mặt; ngoài Việt Nam vẫn dùng Mapterhorn. Người dùng đã chọn FABDEM (giấy phép CC BY-NC-SA 4.0, chỉ phi thương mại: hợp
  với dùng cá nhân).
- **Model:** Opus. **Nhánh:** `claude/p5-mat-dat-tran` (tạo từ `main`). Chỉ push nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md`, `lessons.md`, `docs/hop-dong-tich-hop.md`, file này.
- **Song song với:** P2, P3, P4. P5 làm trong `src/cao-do/`, `src/cau-hinh/nguon.ts` (phần DEM), `scripts/` và workflow dữ liệu mới.
  Đổi nguồn DEM phải giữ nguyên API hàm đọc cao độ dùng chung và id nguồn để P3/P4 không phải sửa.

### Giai đoạn A – Làm thử và đề xuất (DỪNG, báo GM trước khi làm cả nước)
1. Xác minh nguồn tải FABDEM V1-2 (data.bris.ac.uk hoặc bản sao hợp lệ), giấy phép, dòng ghi nguồn bắt buộc
   (gồm "produced using Copernicus WorldDEM-30 © DLR e.V.").
2. Làm thử 1 vùng: **Hà Nội** (đô thị) + **một vùng núi có rừng** (ví dụ quanh Tam Đảo hoặc Ba Vì). Chuyển sang ô terrarium (WebP/PNG,
   512 px, z tối đa phù hợp 30 m) cùng định dạng Mapterhorn đang dùng; so sánh trước/sau (ảnh + số đo tại vài điểm) để chứng minh nhà/rừng đã bị gỡ.
3. Ước lượng **dung lượng cả Việt Nam** (đo thật từ vùng thử, nhân theo diện tích), số ô, thời gian xử lý.
4. Đề xuất **chỗ lưu + cách phục vụ**: người dùng đang tạo **Cloudflare R2**. So sánh 1–2 phương án (thư mục ô rời vs một file PMTiles đọc theo
   khoảng byte; r2.dev công khai vs tên miền riêng), CORS, chi phí ở mức dùng cá nhân. Xử lý dữ liệu nên chạy trong **GitHub Actions**
   (khóa R2 để ở GitHub Secrets, không bao giờ qua chat/log). Nêu rõ khóa/secret nào người dùng cần tạo.
5. Ghi kết quả vào `docs/mat-dat-tran.md` + sổ này, push, nhắn GM "XONG GIAI ĐOẠN A – chờ duyệt". **Không** tải/xử lý cả nước trước khi GM báo duyệt.

### Giai đoạn B – Làm cả nước (GM chuyển duyệt của người dùng, 30/11/2026 15:14)
- Phạm vi: **Việt Nam + lề 0,1°** (≈ 0,64 GB), **có Hoàng Sa và Trường Sa** (thêm ô FABDEM ở đó).
- Ô rời z8–z12 trên R2 bucket `tianliyan-dem`, đọc qua r2.dev `https://pub-87543be5f7af48bcadf8eae3110bb974.r2.dev`
  (không bí mật, đặt trong `src/cau-hinh/nguon.ts`).
- Worker bọc thay `fetch` (giữ nguyên API `nguonDem` / `taoBoDocCaoDo`).
- Workflow `du-lieu-fabdem.yml` chỉ chạy tay; khóa chỉ lấy từ secrets + `::add-mask::`. Chạy workflow khi GM báo secrets xong.
- Ghi nguồn FABDEM (CC BY-NC-SA 4.0, dòng "produced using Copernicus WorldDEM-30 © DLR e.V.") hiện khi xem vùng có FABDEM.
- Xử lý vết nối biên giới và ven biển (FABDEM ghi biển 0 m); vùng không có FABDEM dùng Mapterhorn.
- **Tiêu chuẩn đầu ra B:** ảnh trước/sau ở Hà Nội, Tam Đảo, một điểm ven biển, một điểm biên giới; đồng mức và cao độ khi chạm
  lấy theo FABDEM ở Việt Nam; B8 Fansipan vẫn đạt; không hồi quy P1–P4; build/test sạch; không có khóa trong repo/log.
  Xong báo GM "ĐÃ XONG – chờ GM chấm".

### Tiêu chuẩn đầu ra giai đoạn A
- Có ảnh + số đo so sánh trước/sau ở Hà Nội và vùng rừng; nguồn/giấy phép đã xác minh có link; ước lượng dung lượng có cách tính;
  phương án lưu trữ có so sánh và chi phí; không có khóa nào trong repo/log.
- Không xoá file khi chưa báo GM.

## Trạng thái
- **30/11/2026 15:20 – BẮT ĐẦU GIAI ĐOẠN B.** Viết pipeline dữ liệu + mã app.
- 15:28 Workflow thử N21E105 ĐẠT (run 46450188069; r2.dev 200, image/webp, CORS đúng; log không lộ khóa). 15:28 chạy cả nước (run 46450786112).
- Dựng thử cả vùng trong container: 6.618 ô, 664 MB, 16 phút. Ảnh trước/sau 4 khu ở docs/anh/fabdem-truoc-sau-*.png.
- 15:54 Workflow cả nước ĐẠT (6.618 ô, 664 MB, 26 phút). kiem-fabdem với R2 thật: tất cả ĐẠT (B8 38,6 m). kiem-bo-cuc 0 lỗi.
- **ĐÃ XONG GIAI ĐOẠN B – chờ GM chấm.**
- Gộp thử: P2, P4 không xung đột; P3 xung đột kiểu "cả hai cùng thêm" ở tao-ban-do.ts, nguon.ts, hop-dong → giữ cả hai, `ghi-nguon-fabdem` cuối THU_TU_LOP.
- **30/11/2026 – XONG GIAI ĐOẠN A, chờ duyệt.** Kết quả: `docs/mat-dat-tran.md` (+ ảnh `docs/anh/fabdem-so-sanh-*.png`,
  số liệu `docs/fabdem-so-sanh.json`, script `scripts/fabdem/`). Chưa sửa mã app, chưa tạo workflow, chưa tải cả nước.
- Đã xong: xác minh nguồn/giấy phép; làm thử Hà Nội + Tam Đảo + Ba Vì (+ Fansipan, ven biển); ước lượng 0,55–0,64 GB;
  đề xuất R2 (ô rời + r2.dev), danh sách secret người dùng cần tạo.
- Tiếp theo (khi GM báo duyệt): giai đoạn B – workflow `du-lieu-fabdem.yml`, ghép nguồn trong app, ghi nguồn, đo lại B8.

## Sửa lỗi vòng 1 (GM chấm bc6741d: 2 fresher + Codex)
1. [Cao] Chạy thử (chi_o) ghi đè vung-phu.json → **sửa:** chạy thử tải lên `thu/<phiên bản>/`, app không đọc. Kiểm: trước lần
   thử, `fabdem-v1-2-r2/vung-phu.json` = 404; sau lần thử vẫn 404, chỉ `thu/…` có.
2. [TB] Thiếu đảo ven bờ → **sửa:** thêm 3 khung nhóm (Quảng Ninh–Hải Phòng, Kiên Giang, Côn Đảo) + 9 đảo lẻ (Bạch Long Vĩ,
   Hòn Mê, Cồn Cỏ, Cù Lao Chàm, Lý Sơn, Cù Lao Xanh, Phú Quý, Hòn Khoai, Hải Tặc); `tao_vung.py` tự dừng nếu khung chạm đất
   nước láng giềng. Pipeline in số ô z12 mỗi khung. Bạch Long Vĩ, Thổ Chu, Nam Du, Lý Sơn, Cồn Cỏ, Cô Tô, Phú Quý, Côn Đảo,
   Cát Bà, Sinh Tồn, Trường Sa Lớn đều có ô z8, z10, z12. Sinh Tồn vốn đã có z12 (12/3348/1934). Đá Tây: FABDEM gốc toàn 0 m
   (không có đất) → ô bỏ → app dùng Mapterhorn (có đá cao 2 m) – đúng thiết kế. Ô z12 chỉ bị bỏ khi **toàn bộ** là 0.
3. [TB] Phản hồi không phải WebP → **sửa:** kiểm content-type `image/webp` + chữ ký RIFF…WEBP, sai thì Mapterhorn;
   vung-phu.json có hạn chờ 5 s và nghỉ 30 s sau lỗi rồi mới thử lại. Ảnh WebP hỏng bên trong (chữ ký đúng) không bắt được
   ở tầng fetch (giải mã nằm trong thư viện) – ghi nhận, rủi ro thấp (R2 trả đúng file đã tải lên).
4. [TB] Chỗ thiếu thành 0 m → **sửa:** điểm FABDEM thiếu dữ liệu (ngoài vùng tải, ô 1° biển) lấy từ Mapterhorn cùng z/x/y; điểm
   FABDEM = 0 m mà Mapterhorn > 0 cũng lấy Mapterhorn (đảo nhỏ FABDEM xoá). Không còn chỗ thiếu bị đặt 0. Còn lại: viền 1–2 điểm
   ảnh quanh đảo đá vôi Hạ Long nơi FABDEM nội suy < 0,25 m (làm tròn 0) còn Mapterhorn ≥ 2 m – 73% sát đất FABDEM, cụm rời lớn
   nhất 45 điểm ảnh (~1,4 ha); chấp nhận (thay bằng Mapterhorn sẽ đưa lại cây/nhà).
5. [Thấp] Thiếu ô z8 vùng biên → **sửa nhờ mục 4** (z8: 25 → 51 ô; 8/202/110, 8/201/111, 8/205/116, 8/201/120 đều có). Bước kiểm
   sau tải lên giờ **bắt buộc** 200 + content-type + `Access-Control-Allow-Origin` (vung-phu.json, LICENSE.txt, ô z8/z10/z12).
6. [Thấp] CORS chỉ 3 nguồn → **sửa:** ghi rõ trong docs/mat-dat-tran.md mục 8.4 (người chấm dùng `npm run preview`, cổng 4173);
   console in cảnh báo `[Tianliyan] Không tải được …/vung-phu.json …` khi bị chặn.
- Thư mục phiên bản mới **`fabdem-v1-2-r2`** (ô cũ có Cache-Control 30 ngày). `fabdem-v1-2/` cũ vẫn trên R2 – xoá hay giữ: chờ GM hỏi người dùng.
- Workflow đổi → GM cần cập nhật bản trên main cho giống nhánh.
- 21:27 Workflow cả nước lần dựng 2 ĐẠT (run 46510627006, 6.733 ô, 675 MB). kiem-fabdem với R2 thật: tất cả ĐẠT. **ĐÃ XONG VÒNG 1.**
- 01/12 Người dùng đồng ý xoá `fabdem-v1-2/` và `thu/` trên R2 (qua GM). Bước 1 – kiểm bản mới `fabdem-v1-2-r2` qua r2.dev: vung-phu.json, LICENSE.txt, ô z12 Bạch Long Vĩ 12/3273/1814, Thổ Chu 12/3225/1941, Nam Du 12/3235/1937, Lý Sơn 12/3289/1870, Cồn Cỏ 12/3269/1849, Hà Nội 12/3252/1803, Fansipan 12/3228/1787 → tất cả 200, đúng content-type, ACAO đúng. App nhánh đọc `fabdem-v1-2-r2` (kiem-fabdem ĐẠT). Bước 2 – workflow `xoa-du-lieu-r2.yml` (chạy tay, gõ tên 2 lần, chỉ `fabdem-v1-2`/`thu`, chặn thư mục app đang dùng, kiểm bản mới 200 trước khi xoá, mặc định chạy khô). GM đã đưa lên main.
- 01/12 Bước 2 – xoá qua workflow (ref claude/p5-mat-dat-tran): chạy khô fabdem-v1-2 run 46557426081 (6.620 đối tượng) → xoá thật run 46557516988 (còn 0) → chạy khô thu run 46557972002 (73) → xoá thật run 46558047256 (còn 0). Sau mỗi lần: thư mục app `fabdem-v1-2-r2/` vẫn 6.735 đối tượng.
- Bước 3 – kiểm qua r2.dev: `fabdem-v1-2/` (vung-phu.json, 12/3252/1803, 12/3228/1787) và `thu/` → 404; `fabdem-v1-2-r2/` (vung-phu.json, LICENSE.txt, Hà Nội, Fansipan, Bạch Long Vĩ, 8/202/110) → 200. kiem-fabdem với R2 thật: tất cả ĐẠT. **ĐÃ XONG VÒNG 1 (gồm dọn R2).**
- 01/12 **GM nghiệm thu P5 (vòng 2 ĐẠT).** Dọn nhỏ theo GM:
  1. xoa-du-lieu-r2.yml: liệt kê lỗi (có stderr) → dừng, không xoá; thư mục rỗng → không gọi rm; kiểm thư mục app bằng
     vung-phu.json (application/json) + ô 12/3252/1803 (image/webp). Đã thử với `aws` giả: rỗng, lỗi quyền, có ô, lẫn ô app × chạy khô/thật.
  2. chon-nguon.ts: content-type phải đúng `image/webp` (bỏ tham số sau `;`, không phân biệt hoa thường; chặn `image/webp-invalid`);
     vung-phu.json sai cấu trúc (`{}`, mảng, thiếu o) = lỗi → Mapterhorn, nghỉ rồi thử lại (`vungPhuHopLe`, có test).
  3. ghi-nguon-fabdem.ts: tải vung-phu lỗi → nghỉ 30 s, thử lại ở lần kéo bản đồ sau; cảnh báo console chỉ in một lần.
  4. xay_ca_nuoc.py: o_mapterhorn bắt lỗi giải mã PIL (xoá bản đệm hỏng, báo như lỗi tải). docs: bỏ câu cũ về CORS.
  5. docs: ghi giới hạn đồng mức ven biển lệch 50–150 m (DEM 30 m).
  - npm test 19/19, build sạch, kiem-fabdem với R2 thật: tất cả ĐẠT. **ĐÃ XONG DỌN.**

## Quyết định đã chốt
- Định dạng ô giống hệt Mapterhorn: terrarium, WebP lossless, 512 px, z12 làm tròn 0,5 m, z ≤ 11 làm tròn 1 m.
- Rút từng ô 1° bằng HTTP Range từ zip data.bris (zip "stored") → tải 1,16 GB thay vì 5,1 GB.
- (Đề xuất, chờ duyệt) ô rời z/x/y trên R2, r2.dev; phạm vi VN + lề 0,1°, z8–z12.

- (Đề xuất, theo lưu ý của GM) giữ nguyên `nguonDem` và `taoBoDocCaoDo`; chuyển nguồn bằng worker bọc `fetch` (`mlcontour.workerUrl`), dự phòng Cloudflare Worker.

## Vướng mắc
- Trang giới thiệu data.bris (`/data/dataset/...`) quá thời gian từ container; thư mục tải `/datasets/...` dùng bình thường.
- r2.dev: tài liệu Cloudflare không nói rõ có hỗ trợ HTTP Range → một lý do chọn ô rời thay vì PMTiles.

## Bài học
- **workflow_dispatch chỉ chạy được khi file workflow có trên nhánh mặc định** → nêu sớm trong đề xuất; GM đưa riêng file lên main.
- maplibre-contour không nhận hàm tải ô riêng nhưng cho đổi `workerUrl` → bọc worker (thay `fetch` rồi `importScripts` worker gốc)
  giữ được nguyên API. Hàm chạy trong worker phải tự chứa (dùng `toString()`).
- **Toạ độ "điểm mẫu" tự nhớ có thể sai:** "giữa Hồ Tây" (21.0555, 105.8205) thực ra rơi vào bán đảo có cây (chênh 6 m).
  → Đối chứng mặt nước bằng **trung vị cả vùng hồ**, không bằng một điểm toạ độ tự đoán.
- Copernicus (radar) gần như không ghi được nhà chọc trời ở Hà Nội → đừng hứa "gỡ nhà" sẽ đổi lớn ở đô thị; lợi ích lớn là dưới rừng.
- data.bris đôi khi đóng kết nối ở lệnh HEAD → mọi lệnh mạng trong script cần thử lại có giãn cách.
