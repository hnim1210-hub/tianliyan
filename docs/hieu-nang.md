# Đo hiệu năng (GOAL G0.3)

> P1 Nền tảng, đo ngày 30/11/2026, bản commit trên nhánh `claude/p1-nen-tang`.
> Kết quả gốc: [`hieu-nang-ket-qua.json`](hieu-nang-ket-qua.json). Script: `scripts/do-hieu-nang.mjs`.

## Kết luận nhanh

| Tiêu chí G0.3 | Ngưỡng | Đo được | Kết quả |
|---|---|---|---|
| Bản đồ dùng được (trung vị 10 lần tải) | ≤ 5 s | **3,17 s** (2,97–3,83 s) | **Đạt** |
| Khung hình p95 khi kéo/xoay 30 s ở 3D, mọi lớp | ≤ 50 ms | 1.883 ms | **Chưa đo được đúng** – máy đo không có GPU (xem dưới) |
| Không mất ngữ cảnh WebGL | 0 lần | 0 lần | **Đạt** |

**Vì sao khung hình chưa đo được đúng:** container chạy Chromium không có card đồ hoạ, WebGL được vẽ bằng
**SwiftShader** (CPU giả làm GPU). Đo đối chứng **không** giả lập CPU chậm vẫn chỉ ~1,6 khung/giây
(p95 1.467 ms) → nút cổ chai là SwiftShader, không phải mã app. Ví dụ đời thường: thử tốc độ xe đua bằng cách
cho người đẩy – chậm là do "động cơ" đẩy tay, không nói được gì về xe. Số này **không đại diện** cho MatePad
hay máy tính thật. Cần đo lại trên máy có GPU (hướng dẫn cuối trang) và người dùng thử G0.4 trên MatePad.

## Điều kiện đo

| Mục | Giá trị |
|---|---|
| Trình duyệt | Chromium 158.0.8127.36 (Playwright 1.63.0), không giao diện |
| WebGL | ANGLE – Vulkan – **SwiftShader** (vẽ bằng phần mềm) |
| CPU | Giả lập chậm **4×** (`Emulation.setCPUThrottlingRate`), máy chủ 4 nhân |
| Khung nhìn | 1280 × 800, tỉ lệ điểm ảnh 1 |
| Bộ đệm | Tắt (mỗi lần tải là một ngữ cảnh mới, không cache HTTP) |
| Vị trí | Fansipan `#12.5/22.3031/103.7753/0/45` – chế độ 3D, góc nghiêng mở mặc định 45° |
| Lớp khi tải | địa hình 3D + đổ bóng + đồng mức + nước (vệ tinh tắt – mặc định) |
| Lớp khi kéo/xoay | thêm ảnh vệ tinh (EOX, vì máy đo không có khóa Esri) |
| Mạng | Internet thật qua proxy của container |

## Định nghĩa số đo

- **"Dùng được" = sự kiện `load` của MapLibre**: style và nguồn đã sẵn sàng, đã vẽ xong khung hình đầy đủ đầu
  tiên – người dùng thấy địa hình và thao tác được. Tính từ lúc bắt đầu điều hướng trang.
- **"Xong hẳn" = sự kiện `idle` đầu tiên**: mọi ô (gồm đồng mức sinh trong worker, ô xa ở chân trời) đã tải và
  vẽ xong. Ghi để tham khảo, không phải tiêu chí.
- **Khung hình**: khoảng cách giữa hai lần `requestAnimationFrame` khi script đổi camera mỗi khung (kéo theo vòng
  tròn ~3 km, xoay 12°/s, nghiêng 50–70°) trong 30 giây.

## Số liệu chi tiết

| Lần | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Trung vị |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dùng được (ms) | 3041 | 2973 | 3188 | 3293 | 3827 | 3157 | 3320 | 3655 | 3005 | 3124 | **3172** |
| Xong hẳn (ms) | 18341 | 18700 | 18826 | 20160 | 20072 | 19982 | 18981 | 20226 | 18203 | 18984 | 18982 |

Kéo/xoay 30 s: 34 khung (1,1 khung/s), p50 817 ms, p95 1.883 ms, tối đa 2.150 ms, mất ngữ cảnh WebGL 0 lần.

## Thử nghiệm đã làm và quyết định

| Góc nghiêng mở đầu | Dùng được (trung vị) | Xong hẳn | Ghi chú |
|---|---|---|---|
| 60° | 5,34 s (10 lần) | 34,7 s | **Trượt** ngưỡng 5 s: nghiêng nhiều phải tải cả vùng xa tới chân trời |
| 45° | **3,17 s** (10 lần) | 19,0 s | **Chọn** – vẫn thấy rõ dáng núi 3D |
| 0° (nhìn thẳng) | 2,55 s (3 lần) | 11,0 s | Nhanh nhất nhưng mất cảm giác 3D lúc mở |

Đối chứng không giả lập CPU (1×), 60°: dùng được 4,24 s, khung p95 1.467 ms → SwiftShader chiếm phần lớn thời gian.

Người dùng vẫn nghiêng được tới 85° sau khi mở (`maxPitch = 85`).

## Cách chạy lại

```bash
npm ci
npm run build
npm run do-hieu-nang                 # mặc định: 10 lần tải + 30 s kéo, CPU chậm 4×, SwiftShader
# Tuỳ chọn: SO_LAN=10 GIAY_KEO=30 CPU=4 VI_TRI='#12.5/22.3031/103.7753/0/45' BO_KEO=1 (chỉ đo tải)
```

**Đo trên máy có GPU thật** (máy tính cá nhân Windows/macOS/Linux có màn hình):

```bash
npx playwright install chromium      # chỉ lần đầu
GPU_THAT=1 npm run do-hieu-nang      # mở cửa sổ Chromium thật, dùng GPU của máy
```

Dòng `webgl` trong kết quả phải là tên card đồ hoạ thật (không phải SwiftShader) thì số khung hình mới có giá trị.
