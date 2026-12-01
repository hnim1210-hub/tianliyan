# Mặt đất trần FABDEM cho Việt Nam – Giai đoạn A (làm thử + đề xuất)

> P5, 30/11/2026. Trạng thái: **giai đoạn A đã duyệt; giai đoạn B đã làm – xem mục 8** (ở cuối).

## Kết luận nhanh

| Câu hỏi | Trả lời |
|---|---|
| Nguồn, giấy phép dùng được không? | **Được** cho dùng cá nhân/phi thương mại: FABDEM V1-2, CC BY-NC-SA 4.0, tải trực tiếp từ Đại học Bristol. |
| Gỡ cây có thật không? | **Có, rõ.** Rừng Tam Đảo, Ba Vì hạ trung bình **7,6–9,8 m**. |
| Gỡ nhà ở Hà Nội? | **Có nhưng ít:** nội đô hạ trung bình **3,3 m**. Copernicus vốn không "thấy" nhà chọc trời (Landmark 72 chỉ nhô ~2 m), nên lợi ích chính ở đô thị là mặt đất **mịn, hết lấm tấm**. |
| Có làm lệch cao độ chung không? | **Không.** Cùng hệ cao độ EGM2008; mặt nước Hồ Tây hai nguồn đều 7,5 m; chênh lệch hay gặp nhất toàn vùng = 0 m. |
| Fansipan (tiêu chí B8) còn đạt? | **Còn:** FABDEM 3.111,5 m (Mapterhorn 3.109,5 m), sai 31,5 m < 50 m. |
| Dung lượng cả nước | **≈ 0,55 GB** (5.944 ô z8–z12); có lề 0,1° quanh biên giới ≈ 0,64 GB. |
| Thời gian xử lý | Tải ~1,2 GB + tạo ô ~30 phút 1 nhân → **< 1 giờ** trên GitHub Actions. |
| Chi phí R2 | **0 đồng** ở mức dùng cá nhân (xa dưới hạn mức miễn phí). |
| Đề xuất lưu trữ | **Thư mục ô rời `z/x/y.webp` trên R2**, mở qua **r2.dev** lúc đầu; khi chia sẻ rộng thì gắn tên miền riêng. |

Ví dụ đời thường: Copernicus giống đo chiều cao "mặt trên cùng" của khu đất – nóc nhà, tán cây; FABDEM là bản đã
"cạo" tán cây và mái nhà đi để còn mặt đất. Ở rừng lớp "tóc" dày ~8–10 m nên cạo thấy rõ; ở phố Hà Nội lớp này mỏng hơn.

## 1. Nguồn và giấy phép (đã xác minh 30/11/2026)

- **Thư mục tải chính thức** (Đại học Bristol, data.bris – đã mở được, đọc `readme.txt`, `license.txt`):
  <https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn/>. Trang giới thiệu bộ dữ liệu
  <https://data.bris.ac.uk/data/dataset/s5hqmjcdj8yo2ibzi9b4ew3sn> bị quá thời gian khi mở từ container (không ảnh hưởng tải).
  Cấu trúc: zip 10°×10°, bên trong là GeoTIFF 1°×1°
  (COG, float32, 3600×3600, nodata −9999), **zip để "stored" (không nén lại)** và máy chủ hỗ trợ HTTP Range.
- **Bài báo:** Hawker và cộng sự (2022), *A 30 m global map of elevation with forests and buildings removed*, Environmental
  Research Letters 17(2) 024016.
- **Giấy phép:** `license.txt` trong thư mục tải = **CC BY-NC-SA 4.0** (<https://creativecommons.org/licenses/by-nc-sa/4.0/>).
  Thẻ trong GeoTIFF ghi: "freely available for non-commercial use … For commercial use queries, please contact fabdem@fathom.global".
  - **NC (phi thương mại):** hợp với dùng cá nhân. Nếu sau này làm thuê bao trả phí → phải bỏ FABDEM hoặc mua giấy phép Fathom.
  - **SA (chia sẻ tương tự):** ô terrarium ta tạo ra là "tác phẩm phái sinh" → phải để cùng giấy phép CC BY-NC-SA 4.0
    (ghi rõ trong bucket và trong dòng ghi nguồn). Đưa ô lên R2 công khai là được phép.
- **Dòng ghi nguồn bắt buộc** (nguyên văn từ `readme.txt`):
  > FABDEM is produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018
  > provided under COPERNICUS by the European Union and ESA; all rights reserved.
  > The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30

  Đề xuất hiện trong app (giai đoạn B): `FABDEM V1-2 (Univ. Bristol/Fathom, CC BY-NC-SA 4.0) · produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA` – nối tới một trang ghi đủ câu miễn trừ.
- **Hệ tọa độ:** ngang WGS84 (EPSG:4326), **cao độ EGM2008** – giống Copernicus/Mapterhorn (đã kiểm bằng số đo, mục 3).
- Bản sao khác (AWS, source.coop…): không cần – nguồn gốc tải được từng ô nhờ Range, nhanh và đúng gốc.

## 2. Cách làm thử

1. `scripts/fabdem/zip_tu_xa.py`: đọc mục lục ở cuối zip qua HTTP Range rồi rút **đúng ô 1° cần** (không tải cả zip 2,9 GB).
   Đã rút N21E105, N20E105 (Hà Nội, Tam Đảo, Ba Vì), N20E106 (ven biển), N22E103 (Fansipan). ~26–32 MB/ô, ~35 giây/ô.
2. `scripts/fabdem/tao_o.py`: chiếu sang Web Mercator, cắt ô **512 px terrarium WebP lossless** đúng lưới z/x/y của Mapterhorn.
   - Đã đo ô Mapterhorn: WebP lossless (VP8L), z12 làm tròn **0,5 m**, z ≤ 11 làm tròn **1 m** → làm y hệt để hai nguồn
     trông như nhau. z12 nội suy song tuyến, z thấp hơn lấy trung bình.
   - Ô thiếu dữ liệu một phần thì bỏ cả ô (để app dùng Mapterhorn cho ô đó).
3. `scripts/fabdem/so_sanh.py`: tải ô Mapterhorn cùng z/x/y, giải mã, so từng điểm ảnh, in số đo, vẽ ảnh đổ bóng.
   Số liệu đầy đủ: `docs/fabdem-so-sanh.json`.

Chạy lại (thư viện ở `scripts/fabdem/requirements.txt`):
```bash
python3 -I scripts/fabdem/zip_tu_xa.py https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn/N20E100-N30E110_FABDEM_V1-2.zip \
  N21E105_FABDEM_V1-2.tif N20E105_FABDEM_V1-2.tif --ra fabdem
python3 -I scripts/fabdem/tao_o.py --vao fabdem/N21E105_FABDEM_V1-2.tif fabdem/N20E105_FABDEM_V1-2.tif \
  --bbox 105.0 20.95 106.0 22.0 --ra o-fabdem --z 12 --zmin 8
# tải ô Mapterhorn cùng z/x/y vào mt/12/<x>/<y>.webp rồi:
python3 -I scripts/fabdem/so_sanh.py --fabdem o-fabdem --mapterhorn mt --ra docs/anh --json docs/fabdem-so-sanh.json
```

## 3. Kết quả so sánh trước (Mapterhorn = Copernicus bề mặt) / sau (FABDEM)

### Theo vùng (chênh lệch = trước − sau; dương = phần nhà/cây đã gỡ)

| Vùng | Trung bình | Trung vị | 90% điểm ≤ | Lớn nhất | Số điểm ảnh |
|---|---:|---:|---:|---:|---:|
| Nội đô Hà Nội (Hoàn Kiếm–Đống Đa–Cầu Giấy) | **3,3 m** | 3,0 m | 6,5 m | 15,0 m | 127.296 |
| Rừng VQG Tam Đảo (sườn > 400 m) | **7,6 m** | 7,5 m | 10,0 m | 59,5 m | 507.163 |
| Rừng VQG Ba Vì (sườn > 400 m) | **9,8 m** | 10,0 m | 12,5 m | 50,0 m | 61.976 |
| Mặt nước Hồ Tây (đối chứng, phải ≈ 0) | 0,6 m | **0,0 m** | 2,5 m | 10,0 m | 8.505 |

- Mực nước Hồ Tây (trung vị): Mapterhorn **7,5 m**, FABDEM **7,5 m** → cùng hệ cao độ, không lệch nền.
- Toàn vùng thử (~1,05°×1°): chênh lệch hay gặp nhất **0 m**; 37% điểm lệch ≤ 1 m (đồng ruộng, mặt nước), phần còn lại là nhà/cây.

### Theo điểm

| Điểm | Mapterhorn | FABDEM | Chính thức | Nhận xét |
|---|---:|---:|---:|---|
| Keangnam Landmark 72 (tòa nhà 336 m) | 7,5 (max 5×5: 9,5) | 7,0 | – | Copernicus không ghi được nhà chọc trời; FABDEM xoá nốt phần nhô ~2 m |
| Lotte Center (tòa nhà 267 m) | 7,5 (max 5×5: 11,5) | 9,5 (max 10,0) | – | như trên |
| Hồ Hoàn Kiếm | 11,0 | 11,0 | – | mặt nước: trùng |
| Đỉnh Tam Đảo Bắc | 1.592,5 | 1.585,5 | 1.592 | FABDEM hạ đỉnh 7 m (đỉnh có rừng) |
| Đỉnh Vua – Ba Vì | 1.272,0 | 1.268,5 | 1.296 | cả hai tù đỉnh (giới hạn 30 m) |
| **Fansipan** | 3.109,5 | **3.111,5** | 3.143 | B8 vẫn đạt (sai 31,5 m ≤ 50 m) |
| Mỏ Núi Pháo (Thái Nguyên) | −181,5 | −182,5 | – | hố âm có sẵn trong Copernicus, không do FABDEM; ghi nhận để biết |

### Ảnh

![Hà Nội trước/sau](anh/fabdem-so-sanh-ha-noi.png)

Hà Nội: bên trái lấm tấm khối nhà; giữa là mặt đất mịn, còn rõ đê sông Hồng và bờ hồ. Bên phải: đỏ = phần đã gỡ (nhà, cây).

![Tam Đảo trước/sau](anh/fabdem-so-sanh-tam-dao.png)

Tam Đảo: cả dải núi rừng đỏ đều ~8–10 m; dáng núi giữ nguyên, đáy thung lũng và ruộng gần như không đổi (trắng).

**Ý nghĩa với phong thủy sư:** đồng mức 5–10 m dưới rừng sẽ bám mặt đất thật thay vì mặt tán cây (trước đây sai đúng bằng
1 khoảng cao đều). Ở đô thị, đồng mức hết "sủi bọt" quanh khu nhà dày.

## 4. Dung lượng, số ô, thời gian cả nước

**Cách tính:** đếm ô z/x/y giao với ranh giới Việt Nam (Natural Earth 1:10m, phần đất liền + đảo ven bờ) × kích thước ô đo
thật ở vùng thử (FABDEM z12 trung bình **92 KB/ô**; cùng 143 ô đó Mapterhorn là 101 KB). Kiểm độ đại diện: 80 ô z12
Mapterhorn chọn ngẫu nhiên khắp Việt Nam trung bình **101 KB** = đúng bằng vùng thử → hệ số 92 KB dùng được cho cả nước
(vùng núi cao như Fansipan ~150 KB/ô, đồng bằng/ven biển nhỏ hơn, bù trừ).

| Phạm vi | z8 | z9 | z10 | z11 | z12 | Tổng ô | Dung lượng |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Ranh giới Việt Nam** | 36 | 107 | 342 | 1.177 | 4.282 | **5.944** | **≈ 0,55 GB** |
| Việt Nam + lề 0,1° (giảm vết nối ở biên giới) | 39 | 123 | 395 | 1.373 | 5.080 | 7.010 | ≈ 0,64 GB |
| Trọn 60 ô 1° FABDEM chạm Việt Nam | 54 | 171 | 608 | 2.187 | 8.455 | 11.475 | ≈ 1,06 GB |

- z < 8 không cần làm (mỗi điểm ảnh > 300 m, nhà/cây không thấy; app dùng Mapterhorn).
- Dữ liệu vào: **60 ô 1°** (đủ cả, không thiếu ô nào) trong 3 zip, tổng **1,16 GB** rút bằng Range (thay vì 5,1 GB nếu tải nguyên zip).
- Thời gian đo thật: rút ô ~0,8 MB/s → ~25 phút (chạy song song 3–4 luồng còn ~10 phút); tạo ô **0,31 giây/ô/nhân** → 5.944 ô
  ≈ 31 phút một nhân, ~8–10 phút trên máy chạy GitHub 4 nhân; tải lên R2 vài phút. **Tổng < 1 giờ**, dưới giới hạn 6 giờ/job.
- Chưa tính quần đảo Hoàng Sa, Trường Sa (Natural Earth không gộp vào Việt Nam). FABDEM có ô ở đó (zip N10E110…, 46 MB);
  thêm được ở giai đoạn B nếu GM/người dùng muốn – vài chục ô, không đáng kể.

## 5. Lưu trữ và phục vụ trên Cloudflare R2

Giá R2 (trang <https://developers.cloudflare.com/r2/pricing/>, cập nhật 30/10/2026): miễn phí mỗi tháng **10 GB lưu trữ**,
**1 triệu thao tác loại A** (ghi: PutObject…), **10 triệu thao tác loại B** (đọc: GetObject, HeadObject); **băng thông ra miễn phí**.

### 5.1 Ô rời hay một file PMTiles?

| | **A. Thư mục ô rời `fabdem/{z}/{x}/{y}.webp`** (đề xuất) | B. Một file `fabdem-vn.pmtiles` đọc theo khoảng byte |
|---|---|---|
| App đọc | URL mẫu `{z}/{x}/{y}` như Mapterhorn, không thêm thư viện | Cần thư viện `pmtiles` + giao thức riêng |
| Phụ thuộc máy chủ | Chỉ cần GET thường | Cần **HTTP Range** + CORS lộ header Range/ETag; trang r2.dev **không nói rõ** có hỗ trợ Range |
| Biết ô nào có | File nhỏ `fabdem/vung-phu.json` (danh sách ô) → app hỏi FABDEM đúng ô có, ô khác hỏi Mapterhorn | Thư mục trong file cho biết sẵn |
| Tải lên | ~6.000 lệnh ghi (0,6% hạn mức loại A miễn phí) | Vài lệnh (multipart) |
| Thay bản mới | Ghi đè từng ô (có thể lẫn cũ/mới vài phút) | Thay một file (gọn) |
| Chi phí | 0 | 0 |

**Chọn A** vì đơn giản nhất (KISS), không thêm thư viện, không phụ thuộc Range trên r2.dev (chưa xác minh được), và trình
duyệt lưu đệm từng ô sẵn. PMTiles chỉ đáng khi số ô lên hàng trăm nghìn (ví dụ làm cả Đông Nam Á).

Ví dụ đời thường: A là tủ hồ sơ mỗi tờ một ngăn có nhãn – lấy tờ nào mở ngăn đó; B là một cuốn sổ dày có mục lục – gọn khi
chuyển nhà nhưng người lấy phải biết lật đúng trang (Range), và thủ thư (r2.dev) chưa chắc cho lật.

### 5.2 r2.dev hay tên miền riêng?

| | **r2.dev** (đề xuất cho bây giờ) | Tên miền riêng (vd `dem.<ten-mien>`) |
|---|---|---|
| Chi phí | 0 | Cần sở hữu một tên miền (mất phí đăng ký năm nếu chưa có), thêm vào Cloudflare cùng tài khoản |
| Cloudflare nói | "intended for non-production traffic", **có giới hạn tốc độ** (không công bố con số), không có bộ đệm CDN | Khuyên dùng cho chạy thật; có bộ đệm CDN, WAF |
| Hợp khi | Một người dùng (hiện tại) | Khi chia sẻ cho nhiều người |

**Đề xuất:** bắt đầu bằng r2.dev (miễn phí, đủ cho một người). App để URL gốc ô FABDEM trong **một hằng** ở `src/cau-hinh/nguon.ts`
→ chuyển sang tên miền riêng sau chỉ đổi một dòng. Nếu r2.dev bị giới hạn (ô lỗi 429) thì app tự rơi về Mapterhorn cho ô đó.

### 5.3 Chi phí ở mức dùng cá nhân

- Lưu trữ 0,55–0,64 GB / 10 GB miễn phí.
- Đọc: một màn hình ~20–40 ô, ô được trình duyệt lưu đệm. Kể cả 1.000 lần mở bản đồ/tháng × 40 ô = 40.000 lần đọc = **0,4%** hạn mức 10 triệu.
- Ghi: ~6.000–7.000 lần mỗi lần dựng lại / 1 triệu.
- → **0 đồng/tháng.** (Vượt hạn mức mới tính: 0,015 USD/GB-tháng; 0,36 USD/triệu lần đọc.)

### 5.4 Quy trình xử lý trên GitHub Actions (giai đoạn B)

Workflow mới `du-lieu-fabdem.yml`, **chỉ chạy tay** (`workflow_dispatch`), không chạy theo mỗi lần push:
1. Cài Python + thư viện (`scripts/fabdem/requirements.txt`).
2. Rút 60 ô 1° từ data.bris bằng Range (`zip_tu_xa.py`), song song vài luồng.
3. Tạo ô z8–z12 (`tao_o.py`, chạy song song theo nhân), sinh `vung-phu.json`, kèm `LICENSE.txt` (CC BY-NC-SA 4.0 + dòng ghi nguồn).
4. Tải lên R2 bằng `aws s3 sync --endpoint-url https://<ACCOUNT_ID>.r2.cloudflarestorage.com` (aws CLI có sẵn trên máy chạy),
   đặt `Content-Type: image/webp`, `Cache-Control: public, max-age=2592000`.
5. Khóa chỉ đọc từ `secrets.*`; thêm `::add-mask::` (bài học khóa Esri). Không in khóa, không in URL có chữ ký.

### 5.5 Người dùng cần tạo (làm trên trang Cloudflare, **không gửi khóa qua chat**)

1. **Bucket R2**, tên gợi ý `tianliyan-dem` (Standard storage, vùng tự động).
2. **Bật r2.dev** cho bucket (Settings → Public Development URL) → cho GM biết **URL công khai** dạng `https://pub-….r2.dev` (URL này không phải bí mật).
3. **CORS** (Settings → CORS Policy → Add, tab JSON):
   ```json
   [{"AllowedOrigins": ["https://hnim1210-hub.github.io", "http://localhost:5173", "http://localhost:4173"],
     "AllowedMethods": ["GET", "HEAD"]}]
   ```
4. **API token R2**: R2 → Manage API Tokens → Create → quyền **Object Read & Write**, **chỉ bucket `tianliyan-dem`**.
   Màn hình hiện Access Key ID + Secret Access Key **một lần duy nhất**.
5. **GitHub Secrets** (repo → Settings → Secrets and variables → Actions → *Secrets*, không dùng *Variables*):

   | Tên secret | Giá trị |
   |---|---|
   | `R2_ACCOUNT_ID` | Account ID Cloudflare (trang R2 Overview) |
   | `R2_ACCESS_KEY_ID` | Access Key ID của token ở bước 4 |
   | `R2_SECRET_ACCESS_KEY` | Secret Access Key của token ở bước 4 |

   Tên bucket và URL r2.dev không bí mật → để trong workflow/mã.

## 6. Việc cần kiểm ở giai đoạn B (rủi ro đã thấy)

1. **Ghép hai nguồn trong app – giữ nguyên hợp đồng.** P4 dùng thẳng `nguonDem` (`getDemTile`, `sharedDemProtocolUrl`,
   `contourProtocolUrl`, `setupMaplibre`) và `taoBoDocCaoDo(layO, maxzoom)`. Đề xuất **không đổi hai API này**:
   `nguonDem` vẫn là một `DemSource` duy nhất, `taoBoDocCaoDo` không đụng tới; chỉ đổi **chỗ ô được tải** bên dưới.
   - Đã đọc mã `maplibre-contour` 0.2.0: `DemSource` không nhận hàm tải ô riêng (`getTile`), ô tải bằng `fetch(url)` trong
     web worker của thư viện; nhưng địa chỉ worker đặt được qua `mlcontour.workerUrl`.
   - **Cách đề xuất (không cần máy chủ):** tạo worker bọc ngoài: đặt `self.fetch` mới rồi `importScripts(<worker gốc>)`.
     `fetch` mới nhận URL ảo `…/dem/{z}/{x}/{y}`: ô nằm trong `vung-phu.json` → tải ô FABDEM từ R2, lỗi thì tải Mapterhorn;
     ô ngoài vùng → Mapterhorn. Mọi thứ đi qua bộ đệm chung như cũ (3D, đổ bóng, đồng mức, `docCaoDo` của P1 và bộ đọc của P4).
     Ví dụ đời thường: giữ nguyên số điện thoại tổng đài, chỉ thêm cô trực tổng đài chuyển máy sang đúng chi nhánh.
   - **Phương án dự phòng** nếu cách trên không chạy: một Cloudflare Worker nhỏ đứng trước R2 làm việc chuyển máy đó
     (miễn phí 100 nghìn lượt/ngày theo gói Workers, cần thêm một bước triển khai) – app chỉ đổi `DEM.url`.
   - Hệ quả cho P4: "lỗi tải" vẫn là lỗi tải (cả hai nguồn đều hỏng mới báo lỗi), "không có dữ liệu" giữ nguyên nghĩa.
     Nếu cần đổi hợp đồng thì sẽ trình GM trước.
2. **Vết nối** ở biên giới và ven biển: FABDEM rừng thấp hơn ~8 m → ô FABDEM cạnh ô Mapterhorn có bậc nhỏ ở đổ bóng/đồng mức.
   Dùng lề 0,1° đẩy vết nối ra ngoài lãnh thổ (+0,09 GB). Biển: FABDEM ghi 0 m (không phải "không dữ liệu") – cần so với
   Mapterhorn ở bờ biển (có thể Mapterhorn có độ sâu đáy biển) rồi chọn cách xử lý.
3. **Ghi nguồn đổi theo vùng:** khi đang xem Việt Nam phải hiện dòng FABDEM (B10).
4. **Tiêu chí B8** cần đo lại 5 điểm đối chiếu với FABDEM (Fansipan đã đạt).

## 7. Đề xuất cho GM duyệt

- Duyệt làm **phạm vi "Việt Nam + lề 0,1°", z8–z12, ô rời trên R2, mở qua r2.dev** (≈ 0,64 GB, 0 đồng/tháng).
- Người dùng làm 5 bước ở mục 5.5; báo GM khi xong (chỉ báo URL r2.dev, không gửi khóa).
- Quyết định có gộp Hoàng Sa, Trường Sa không.

## 8. Giai đoạn B – đã làm (30/11/2026)

Người dùng duyệt: Việt Nam + lề 0,1°, **có Hoàng Sa và Trường Sa**, ô rời z8–z12 trên R2 bucket `tianliyan-dem`, đọc qua r2.dev.

### 8.1 Dữ liệu đã dựng

| Mục | Kết quả |
|---|---|
| Vùng | `scripts/fabdem/vung-viet-nam.geojson` = Việt Nam (Natural Earth 10m v5.1.2) nới 0,1° + khung Hoàng Sa (111,0–113,0°E; 15,6–17,2°N) + khung Trường Sa (111,0–116,0°E; 6,5–12,0°N, cắt để không lấn Palawan, Sabah). Tạo bằng `tao_vung.py`. |
| Ô 1° | 122 ô giao vùng: 82 ô có dữ liệu (tải 1,28 GB bằng HTTP Range từ 5 zip), 40 ô toàn biển (FABDEM không có file) |
| Ô đã tạo | **6.618 ô**: z8 25 · z9 107 · z10 382 · z11 1.314 · z12 4.790 – **664 MB** (ước lượng giai đoạn A: 0,64 GB) |
| Ô bỏ | 5.822 ô toàn biển (app dùng Mapterhorn, cũng 0 m ở biển) · 210 ô chạm vùng chưa tải (mép ngoài lề) |
| Đảo | Hoàng Sa 13 ô z12, Trường Sa 18 ô z12 (chỉ ô có đất) |
| Danh mục | `vung-phu.json` 7 KB (đoạn y liên tiếp theo z/x) |
| Thời gian | GitHub Actions (run 46450786112): tổng 26 phút (dựng 16 phút + tải lên R2). Container 4 nhân: 16 phút |

Quy tắc ở biển và mép (đã kiểm trên số liệu thật):
- **Biển:** FABDEM ghi biển = 0 m; Mapterhorn ở vùng biển Việt Nam cũng = 0 m ở z8, z10, z12 (đã kiểm ô ven biển Thái Bình và
  vịnh Bắc Bộ, 74% điểm là biển, Mapterhorn trung vị 0, P5–P95 = 0) → **không có vết nối ven biển**. Ô toàn biển không tạo.
- **Ô 1° toàn biển** (không có file): chỗ thiếu được lấp 0 m; chỗ thiếu thuộc ô 1° chưa tải (ngoài vùng) → bỏ cả ô → Mapterhorn.
- **Biên giới:** vết nối nằm ở mép lề 0,1° **bên ngoài lãnh thổ**. Đo ở Lào Cai/Hà Khẩu: bậc chênh tại mép trung vị 5 m,
  90% ≤ 8 m (bằng lớp cây đã gỡ). Trên ảnh đổ bóng không thấy rõ (ảnh dưới). Không làm hòa trộn (YAGNI: nằm ngoài Việt Nam).

### 8.2 Ứng dụng

- `src/cao-do/chon-nguon.ts`: bọc worker của maplibre-contour (`mlcontour.workerUrl`), thay `fetch`: ô có trong
  `vung-phu.json` → R2; lỗi → Mapterhorn; ngoài vùng → Mapterhorn. **API `nguonDem`, `docCaoDo`, `taoBoDocCaoDo`, `DEM.url`
  không đổi** → 3D, đổ bóng, đồng mức, cao độ khi chạm (P1, P4) tự lấy FABDEM ở Việt Nam.
- `src/cao-do/ghi-nguon-fabdem.ts`: dòng ghi nguồn FABDEM (CC BY-NC-SA 4.0 + "produced using Copernicus WorldDEM-30 © DLR e.V. …")
  chỉ hiện khi khung nhìn có ô FABDEM; link tới `LICENSE.txt` trên R2 có đủ câu miễn trừ Copernicus.
- Hợp đồng tích hợp: thêm lớp `ghi-nguon-fabdem` cuối `THU_TU_LOP` (GM duyệt) – `docs/hop-dong-tich-hop.md` mục 5a.

### 8.3 Ảnh trước/sau (như app hiển thị)

Tạo bằng `scripts/fabdem/anh_khu.py`; số liệu `docs/fabdem-truoc-sau-khu.json`. Chênh lệch = Copernicus − (FABDEM nơi có, Mapterhorn nơi không).

| Khu | Phần có FABDEM | Chênh TB trên đất | 90% điểm ≤ |
|---|---:|---:|---:|
| Nội đô Hà Nội | 100% | 2,4 m | 5,5 m |
| Tam Đảo (khung rộng gồm cả đồng bằng quanh núi) | 100% | 4,2 m | 8,5 m |
| Ven biển – bán đảo Sơn Trà, Đà Nẵng | 100% | 4,2 m | 9,5 m |
| Biên giới – Lào Cai / Hà Khẩu | 99% | 3,8 m | 7,5 m |

![Hà Nội](anh/fabdem-truoc-sau-ha-noi.png)
![Tam Đảo](anh/fabdem-truoc-sau-tam-dao.png)
![Sơn Trà](anh/fabdem-truoc-sau-ven-bien-son-tra.png)

Sơn Trà: rừng trên bán đảo hạ ~10 m (đỏ), bờ biển và mặt biển không đổi (trắng) → không có vết nối ven biển.

![Lào Cai](anh/fabdem-truoc-sau-bien-gioi-lao-cai.png)

Lào Cai: góc trên bên trái (phía Trung Quốc, ngoài lề 0,1°) là Mapterhorn (chênh = 0); vết nối không thấy được trên đổ bóng.

### 8.4 Chạy lại / cập nhật dữ liệu

Actions → **Du lieu FABDEM** → Run workflow (chọn nhánh chứa script).
- Ô "chạy thử vài ô 1°" (vd `N21E105`): tải lên **thư mục riêng `thu/<phiên bản>/`** trên R2 – app không đọc thư mục này,
  `vung-phu.json` của app không bị ghi đè (sửa lỗi vòng 1). Bỏ chọn "tải lên R2" để chỉ dựng.
- Để trống = cả vùng, tải lên `<phiên bản>/`: ô trước, `vung-phu.json` sau cùng; bước cuối **bắt buộc** đọc được qua r2.dev
  với `Access-Control-Allow-Origin` đúng (vung-phu.json, LICENSE.txt, một ô mỗi z8/z10/z12), sai thì workflow báo lỗi.
- Đổi dữ liệu → đổi `THU_MUC_PHIEN_BAN` trong `scripts/fabdem/xay_ca_nuoc.py` **và** `FABDEM.goc` trong `src/cau-hinh/nguon.ts`
  (test `chon-nguon.test.ts` bắt lệch). Workflow tự đọc tên thư mục từ script. Hiện tại: `fabdem-v1-2-r2` (lần dựng 2).

**Chạy app trên máy:** R2 chỉ cho phép (CORS) `https://hnim1210-hub.github.io`, `http://localhost:5173` (`npm run dev`) và
`http://localhost:4173` (`npm run preview`). Chạy ở cổng/tên miền khác thì trình duyệt chặn → app dùng Mapterhorn khắp nơi
và in cảnh báo `[Tianliyan] Không tải được …/vung-phu.json …` trong console. **Người chấm dùng `npm run preview` (cổng 4173).**

### 8.5 Đã kiểm (30/11/2026, với R2 thật)

| Tiêu chí | Kết quả |
|---|---|
| Ô lên R2 | 6.618 ô + `vung-phu.json` + `LICENSE.txt`; r2.dev trả 200, `image/webp`, `Access-Control-Allow-Origin: https://hnim1210-hub.github.io` (kiểm 3 ô z8/z12 và preflight OPTIONS 204) |
| Đồng mức, đổ bóng, 3D, cao độ khi chạm lấy FABDEM ở Việt Nam | `node scripts/kiem-fabdem.mjs`: Tam Đảo, Hà Nội, Sơn Trà, Lào Cai, Fansipan đều tải ô từ R2; Hà Nội chạm ra 14 m (Mapterhorn 20,5 m) |
| Ngoài vùng dùng Mapterhorn | Bangkok: 0 ô R2, 22 ô Mapterhorn, không có ghi nguồn FABDEM |
| Ghi nguồn FABDEM khi xem vùng có FABDEM | Có ở 5 điểm Việt Nam, không có ở Bangkok |
| B8 Fansipan | `docCaoDo` = 3.104,4 m, lệch 38,6 m ≤ 50 m – ĐẠT |
| Không hồi quy | `npm test` 14/14; `npm run build` sạch; `scripts/kiem-bo-cuc.mjs` TONG LOI 0 (14 cấu hình, có dòng ghi nguồn FABDEM dài); thử gộp với P2, P4 không xung đột; P3 xung đột kiểu "cả hai cùng thêm" (giữ cả hai) |
| Khóa | Không có trong repo; log Actions chỉ có mẫu `${R2_ACCOUNT_ID}`, secret bị che |


### 8.6 Sau sửa lỗi vòng 1 (lần dựng 2, thư mục `fabdem-v1-2-r2`, run 46510627006)

| Mục | Lần dựng 1 | Lần dựng 2 |
|---|---|---|
| Ô | 6.618 (z8 25 · z9 107 · z10 382 · z11 1.314 · z12 4.790), 664 MB | **6.733** (z8 51 · z9 134 · z10 401 · z11 1.330 · z12 4.817), **675 MB** |
| Đảo ven bờ | thiếu Bạch Long Vĩ, Thổ Chu, Nam Du; Lý Sơn, Cồn Cỏ thiếu z12 | đủ z8/z10/z12 (bảng ở sổ P5) |
| Chỗ FABDEM thiếu dữ liệu | đặt 0 m (có thể thành hố giả) / bỏ ô | lấy Mapterhorn cùng z/x/y (1.709 ô có lấp) |
| Chạy thử (chi_o) | ghi đè `vung-phu.json` của app | ghi vào `thu/…`, app không đọc |
| Kiểm sau tải lên | chỉ in, không bắt lỗi | bắt buộc 200 + content-type + CORS |
| Thời gian Actions | 26 phút | 35 phút (thêm tải ô Mapterhorn để lấp) |

Kiểm lại với R2 thật (`node scripts/kiem-fabdem.mjs`): Tam Đảo, Hà Nội, Sơn Trà, Lào Cai, Bạch Long Vĩ, Thổ Chu, Fansipan
đều tải ô FABDEM + ghi nguồn FABDEM; Bangkok không; B8 Fansipan 3.104,4 m (lệch 38,6 m) – **tất cả ĐẠT**. `npm test` 17/17.
Chạy app ở cổng lạ (4199): console in cảnh báo `[Tianliyan] Không tải được …/vung-phu.json …`, app dùng Mapterhorn.

**Dọn R2 (01/12/2026, người dùng đồng ý):** đã xoá `fabdem-v1-2/` (lần dựng 1) và `thu/` bằng workflow `xoa-du-lieu-r2.yml` (chạy tay, chỉ cho phép đúng hai tên này, chặn thư mục app đang dùng). Trên R2 chỉ còn `fabdem-v1-2-r2/` (6.735 đối tượng).

**Giới hạn đã biết (ven biển):** quanh đảo nhỏ và bờ dốc (ví dụ Lý Sơn), đường đồng mức thấp nhất có thể lệch ra biển
50–150 m so với bờ trên ảnh vệ tinh. Nguyên nhân: DEM 30 m (FABDEM/Copernicus) làm mờ mép bờ qua 2–5 điểm ảnh và nội suy
ra ô 512 px. Không sửa được bằng dữ liệu hiện có; coi bờ trên ảnh vệ tinh là chuẩn khi xem sát mép nước.
