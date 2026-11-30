# Đo hiệu năng (GOAL G0.3)

> P1 Nền tảng. Đo lại vòng 1 ngày 30/11/2026 với định nghĩa "dùng được" chặt hơn (theo góp ý GM).
> Kết quả gốc: [`hieu-nang-ket-qua.json`](hieu-nang-ket-qua.json). Script: `scripts/do-hieu-nang.mjs`.

## Kết luận nhanh

| Tiêu chí G0.3 | Ngưỡng | Đo được (container, SwiftShader, CPU 4×) | Kết quả |
|---|---|---|---|
| Bản đồ dùng được: địa hình 3D đã bật + mọi ô DEM khung nhìn đầu tiên đã tải (trung vị 10 lần) | ≤ 5 s | **14,7 s** (hai cụm: 3,2–3,4 s ×4 lần; 14,3–17,9 s ×6 lần) | **Chưa đạt trong container** |
| Khung hình p95 khi kéo/xoay 30 s ở 3D, mọi lớp | ≤ 50 ms | 1.517 ms | **Chưa đo được đúng** – không có GPU |
| Không mất ngữ cảnh WebGL | 0 lần | 0 lần | **Đạt** |

**Sửa so với vòng trước:** vòng trước lấy mốc là sự kiện `load` của MapLibre (3,1 s). Mốc này bắn **trước** khi
ô địa hình tải xong, nên số 3,17 s đo sai (GM chỉ ra, đã kiểm lại và đúng). Vòng này lấy mốc: `getTerrain()` đã có **và**
`isSourceLoaded` của cả `dem-dia-hinh` lẫn `dem-do-bong` (hỏi mỗi 20 ms). Lần thử đầu kiểm theo sự kiện `render`
cho số quá chậm vì bản đồ đứng yên thì không vẽ lại; đã đổi sang hỏi định kỳ.

## Vì sao "dùng được" chia hai cụm (chưa rõ nguyên nhân gốc)

Ví dụ đời thường: dọn bàn ăn xong mới phát hiện thiếu một cái thìa, chạy đi lấy; lấy về lại thấy thiếu đĩa…
Bữa ăn "xong" phụ thuộc vào món cuối cùng được mang ra.

- Ở lần **nhanh**: 18 ô DEM (z12 + z11) xin cùng lúc ~0,8 s, về hết trước ~1,6 s → dùng được ~3,2 s.
- Ở lần **chậm**: cùng 18 ô đó về hết trước ~1,8 s, **sau đó** MapLibre xin thêm từng đợt ô ở xa (z10, z5, vài ô z12
  ở mép) vào lúc 3,5 s → 4,9 s → 7,2 s → 9,9 s → 14 s; ô cuối xong lúc ~14,5 s.
- Đã loại trừ: **không do CPU chậm** (không giả lập 1× vẫn hai cụm: 2,3 s và 12–14 s); **không do đồng mức** (tắt đồng
  mức vẫn hai cụm); **không do đường tải chung của maplibre-contour** (cho ô DEM tải thẳng từ Mapterhorn vẫn hai cụm).
- Giả thuyết (chưa chứng minh): sau khi có địa hình, camera đổi độ cao → MapLibre tính lại vùng nhìn và xin thêm ô ở
  xa; mỗi lần tính lại chờ một khung hình, mà SwiftShader vẽ một khung mất ~0,8 s, nên chuỗi kéo dài. Trên GPU thật
  mỗi khung ~16 ms thì chuỗi này sẽ ngắn hơn nhiều – **cần đo trên máy có GPU để xác nhận**.
- Mốc tham khảo `load` (người dùng đã thấy địa hình gần và thao tác được): trung vị **3,08 s**.

## Vì sao khung hình chưa đo được đúng

Container không có card đồ hoạ, WebGL được vẽ bằng **SwiftShader** (CPU giả làm GPU): kể cả không giả lập CPU chậm
chỉ ~1,6 khung/giây. Ví dụ đời thường: thử tốc độ xe đua bằng cách cho người đẩy. Số này **không đại diện** cho
MatePad hay máy tính thật.

## Điều kiện đo

| Mục | Giá trị |
|---|---|
| Trình duyệt | Chromium 158.0.8127.36 (Playwright 1.63.0), không giao diện |
| WebGL | ANGLE – Vulkan – **SwiftShader** (vẽ bằng phần mềm) |
| CPU | Giả lập chậm **4×** (`Emulation.setCPUThrottlingRate`), máy chủ 4 nhân |
| Khung nhìn | 1280 × 800, tỉ lệ điểm ảnh 1 |
| Bộ đệm | Tắt (mỗi lần tải là một ngữ cảnh mới, không cache HTTP) |
| Vị trí | Fansipan `#12.5/22.3031/103.7753/0/45`, chế độ 3D, góc nghiêng mở mặc định 45° |
| Lớp khi tải | địa hình 3D + đổ bóng + đồng mức + nước (vệ tinh tắt – mặc định) |
| Lớp khi kéo/xoay | thêm ảnh vệ tinh (EOX, vì máy đo không có khóa Esri) |
| Mạng | Internet thật qua proxy của container |

## Số liệu chi tiết (CPU 4×, 10 lần)

| Lần | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Trung vị |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Dùng được** (ms) | 3390 | 15582 | 3318 | 3162 | 17913 | 14255 | 17104 | 15108 | 3339 | 15710 | **14682** |
| `load` (ms, tham khảo) | 3101 | 3132 | 3058 | 2955 | 3647 | 2833 | 2788 | 3093 | 3112 | 2943 | 3076 |
| Xong hẳn – `idle` (ms) | 19101 | 18013 | 17849 | 18951 | 19326 | 17016 | 18106 | 17333 | 18472 | 17893 | 18059 |

Kéo/xoay 30 s: 37 khung (1,2 khung/s), p50 833 ms, p95 1.517 ms, tối đa 1.767 ms; mất ngữ cảnh WebGL 0 lần.

## Thử nghiệm đối chứng

| Biến thể (mốc "dùng được" mới, hỏi định kỳ) | Số lần | Kết quả |
|---|---|---|
| Mặc định, CPU 4× | 10 | trung vị 14,7 s; nhanh 3,2–3,4 s / chậm 14,3–17,9 s |
| Mặc định, CPU 1× | 5 | trung vị 12,0 s; nhanh 2,3–2,6 s / chậm 12,0–14,3 s |
| Ô DEM tải thẳng (không qua maplibre-contour), CPU 4× | 5 | trung vị 2,9 s; vẫn 2/5 lần chậm (14,8–16,6 s) |
| Tắt đồng mức lúc mở, CPU 4× | 5 | trung vị 3,5 s; vẫn 2/5 lần chậm (9,7–10,3 s) |
| Đo tay, không giả lập, không tắt cache | 1 | 2,16 s; 18 ô DEM về hết lúc 0,79 s |

Góc nghiêng mở 3D vẫn giữ **45°** (vòng trước: 60° làm mốc `load` lên 5,3 s).

## Cách chạy lại

```bash
npm ci
npm run build
npm run do-hieu-nang                 # mặc định: 10 lần tải + 30 s kéo, CPU chậm 4×, SwiftShader
# Tuỳ chọn: SO_LAN=10 GIAY_KEO=30 CPU=4 VI_TRI='#12.5/22.3031/103.7753/0/45' BO_KEO=1 (chỉ đo tải)
```

**Đo trên máy có GPU thật** (máy tính cá nhân có màn hình):

```bash
npx playwright install chromium      # chỉ lần đầu
GPU_THAT=1 npm run do-hieu-nang      # mở cửa sổ Chromium thật, dùng GPU của máy
```

Dòng `webgl` trong kết quả phải là tên card đồ hoạ thật (không phải SwiftShader) thì số liệu mới có giá trị.
