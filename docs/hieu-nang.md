# Đo hiệu năng (GOAL G0.3)

> P1 Nền tảng. Đo lại vòng 2 ngày 30/11/2026 với mốc "dùng được" đã sửa (theo góp ý GM vòng 1 và vòng 2).
> Kết quả gốc: [`hieu-nang-ket-qua.json`](hieu-nang-ket-qua.json). Script: `scripts/do-hieu-nang.mjs`.

## Kết luận nhanh

| Tiêu chí G0.3 | Ngưỡng | Đo được (container, SwiftShader, CPU 4×) | Kết quả |
|---|---|---|---|
| Bản đồ dùng được: địa hình 3D đã bật + mọi ô DEM khung nhìn đầu tiên đã tải (trung vị 10 lần) | ≤ 5 s | **17,0 s** (15,5–18,6 s) | **Chưa đạt trong container** |
| Khung hình p95 khi kéo/xoay 30 s ở 3D, mọi lớp | ≤ 50 ms | 1.867 ms | **Chưa đo được đúng**: không có GPU |
| Không mất ngữ cảnh WebGL | 0 lần | 0 lần | **Đạt** |

## Mốc "dùng được" đã sửa hai lần

| Vòng | Mốc | Vì sao sai |
|---|---|---|
| 0 | Sự kiện `load` của MapLibre (3,17 s) | `load` bắn **trước** khi ô địa hình tải xong |
| 1 | `getTerrain()` + `isSourceLoaded()` của 2 nguồn DEM (14,7 s, "hai cụm") | Ngay sau `setTerrain`, `isSourceLoaded()` trả **true khi nguồn chưa có ô nào** (chưa kịp xin ô). Cụm "3,3 s" là báo sớm giả |
| **2 (hiện tại)** | Như vòng 1 **và** mỗi nguồn (`dem-dia-hinh`, `dem-do-bong`) đã có ít nhất một ô tải về (`sourcedata` có `tile`); hỏi mỗi 20 ms | Kết quả ổn định, không còn hai cụm |

Ví dụ đời thường: hỏi "đã dọn xong bàn chưa?" khi còn chưa ai bắt đầu dọn. Bàn trống nên câu trả lời là "xong", nhưng là "xong" giả.

## Thời gian đi đâu (dòng thời gian một lần tải, CPU 4×)

- 0,7 s: bắt đầu xin 18 ô DEM đầu tiên (9 ô z12 + 9 ô z11). Ô cuối về lúc **1,2 s**.
- Sau đó MapLibre xin thêm từng đợt ô ở xa và mép (z10, z5, vài ô z12) lúc **3,6 → 5,1 → 7,8 → 10,7 → 14,2 s**.
  Đợt cuối về lúc ~15,1 s. Có đoạn nối tiếp từng ô (ô sau xin đúng lúc ô trước về).
- Cả 16 giây đầu chỉ vẽ được **31 khung** (~2 khung/giây, SwiftShader).
- Mốc `load` (người dùng đã thấy địa hình gần và thao tác được): trung vị **3,3 s**.

## Thử nghiệm đối chứng (mốc vòng 2)

| Biến thể | Số lần | Dùng được (trung vị) | Nhận xét |
|---|---|---|---|
| Mặc định, CPU 4×, 1280×800 | 10 | **17,0 s** | Kết quả chính thức |
| Mặc định, CPU 4×, 1280×800 (lần chạy thử) | 4 | 16,4 s | Ổn định, không có cụm nhanh |
| Không giả lập CPU (1×) | 3 | 14,2 s | CPU chậm chỉ góp ~2–3 s |
| Tắt đồng mức lúc mở | 3 | **10,6 s** | Đồng mức góp ~6 s (sinh đường đồng mức trong worker, tranh CPU) |
| Ô DEM tải thẳng từ Mapterhorn (không qua maplibre-contour) | 3 | 16,5 s | Không đổi → đường tải chung không phải nguyên nhân |
| Khung nhìn nhỏ 400×250 | 3 | 9,2 s | Ít ô hơn và vẽ mỗi khung nhanh hơn: hai yếu tố lẫn nhau, chưa tách được |

**Đã chắc:** đồng mức làm chậm ~6 s; đường tải ô chung không phải nguyên nhân; CPU chậm 4× chỉ góp phần nhỏ.

**Chưa chắc (giả thuyết):** phần còn lại (~10 s khi tắt đồng mức) là chuỗi "vẽ một khung → tính lại vùng nhìn theo
độ cao địa hình → xin thêm ô ở xa". Mỗi lần vẽ, SwiftShader mất ~0,5–1 s nên chuỗi kéo dài; trên GPU thật một khung
~16 ms thì chuỗi sẽ ngắn hơn nhiều. **Chưa chứng minh được trong container**: cần đo trên máy có GPU (lệnh cuối trang)
và người dùng thử trên MatePad (G0.4).

Hướng giảm thời gian nếu đo trên GPU thật vẫn chậm (để GM quyết, chưa làm): bật đồng mức sau khi địa hình tải
xong; giảm vùng xa (`maxPitch`, độ phân giải nguồn ở xa); hoặc mở mặc định ở 2D.

## Vì sao khung hình chưa đo được đúng

Container không có card đồ hoạ. WebGL được vẽ bằng **SwiftShader**, tức CPU đóng vai GPU: kể cả không giả lập CPU
chậm cũng chỉ ~1–2 khung/giây. Giống thử tốc độ xe đua bằng cách cho người đẩy. Số này **không đại diện** cho MatePad
hay máy tính thật.

## Điều kiện đo

| Mục | Giá trị |
|---|---|
| Trình duyệt | Chromium 158.0.8127.36 (Playwright 1.63.0), không giao diện |
| WebGL | ANGLE – Vulkan – **SwiftShader** (vẽ bằng phần mềm) |
| CPU | Giả lập chậm **4×** (`Emulation.setCPUThrottlingRate`), máy chủ 4 nhân |
| Khung nhìn | 1280 × 800, tỉ lệ điểm ảnh 1 |
| Bộ đệm | Tắt (mỗi lần tải là một ngữ cảnh mới, không cache HTTP) |
| Vị trí | Fansipan `#12.5/22.3031/103.7753/0/45`, chế độ 3D, góc nghiêng mở mặc định 45° |
| Lớp khi tải | Địa hình 3D + đổ bóng + đồng mức + nước (vệ tinh tắt, đúng mặc định) |
| Lớp khi kéo/xoay | Thêm ảnh vệ tinh (EOX, vì máy đo không có khóa Esri) |
| Mạng | Internet thật qua proxy của container |

## Số liệu chi tiết (CPU 4×, 10 lần)

| Lần | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Trung vị |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Dùng được** (ms) | 17391 | 16905 | 16740 | 18091 | 18305 | 16336 | 15491 | 16731 | 17036 | 18633 | **16971** |
| `load` (ms, tham khảo) | 3388 | 3652 | 2868 | 3062 | 3554 | 3449 | 3049 | 3191 | 3243 | 3346 | 3295 |
| Xong hẳn: `idle` (ms) | 20187 | 18702 | 19252 | 20146 | 21094 | 19093 | 17962 | 19071 | 19579 | 19907 | 19415 |

Kéo/xoay 30 s: 33 khung (1,1 khung/s), p50 933 ms, p95 1.867 ms, tối đa 1.900 ms; mất ngữ cảnh WebGL 0 lần.

Góc nghiêng mở 3D giữ **45°**. Vòng 0 thử 60° thì mốc `load` lên 5,3 s.

## Cách chạy lại

```bash
npm ci
npm run build
npm run do-hieu-nang                 # mặc định: 10 lần tải + 30 s kéo, CPU chậm 4×, SwiftShader
# Tuỳ chọn: SO_LAN=10 GIAY_KEO=30 CPU=4 KHUNG=1280x800 VI_TRI='#12.5/22.3031/103.7753/0/45'
#           BO_KEO=1 (chỉ đo tải, bỏ phần kéo/xoay)
```

**Đo trên máy có GPU thật** (máy tính cá nhân có màn hình):

```bash
npx playwright install chromium      # chỉ lần đầu
GPU_THAT=1 npm run do-hieu-nang      # mở cửa sổ Chromium thật, dùng GPU của máy
```

Dòng `webgl` trong kết quả phải là tên card đồ hoạ thật (không phải SwiftShader) thì số liệu mới có giá trị.

## P3: bật đồng mức sau khi địa hình tải (30/11/2026)

Cách làm: nguồn đồng mức không có trong style lúc mở; `src/lop/ap-dung-lop.ts` chỉ thêm nó khi ô DEM của khung nhìn đầu
đã tải xong (hoặc bản đồ `idle`, tối đa 15 s). Ví dụ đời thường: dọn bàn ăn trước, bày món phụ sau.

Đo bằng `SO_LAN=6 BO_KEO=1 node scripts/do-hieu-nang.mjs` (container, SwiftShader, CPU 4×, 1280×800, Fansipan 3D),
cùng máy, chạy liền nhau: "trước" = bản `main` (fafd4d5), "sau" = nhánh P3.

| Mốc (trung vị 6 lần) | Trước | Sau | Đổi |
|---|---|---|---|
| Dùng được (địa hình 3D + ô DEM khung đầu) | 16,1 s | **10,5 s** | −5,6 s |
| `load` của MapLibre | 3,1 s | 2,0 s | −1,1 s |
| Xong hết (kể cả đồng mức, ô xa) | 18,8 s | 17,5 s | −1,3 s |

Từng lần (dùng được): trước 16,7 · 16,2 · 16,0 · 15,7 · 15,0 · 18,2 s; sau 11,2 · 10,0 · 12,1 · 10,5 · 10,4 · 10,5 s.
Đánh đổi: đường đồng mức hiện muộn hơn địa hình vài giây (trên máy thật có GPU khoảng cách này ngắn hơn).

Vòng 1 sửa lỗi (bỏ hẹn giờ 15 s, đo độ dốc khung nhìn trước khi thêm đồng mức), đo lại `SO_LAN=3`: dùng được trung vị
**10,2 s** (không hồi quy). Lưu ý: mốc "xong" (sự kiện `idle` đầu tiên) nay bắn **trước** khi nguồn đồng mức được thêm,
nên con số "xong" của nhánh P3 không còn tính phần đồng mức; không so trực tiếp với cột "xong" của bản cũ.
