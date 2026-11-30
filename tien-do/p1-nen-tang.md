# Sổ phiên con P1 – Nền tảng

## Lệnh giao việc (GM, 30/11/2026)
- **Mục tiêu:** dựng nền tảng web Tianliyan và đạt **Cổng 0** trong `GOAL.md`.
- **Model:** Opus. **Nhánh:** `claude/p1-nen-tang` (tạo từ `main`). Chỉ push lên nhánh này, không merge `main`.
- **Đọc trước:** `CLAUDE.md`, `GOAL.md` (đặc biệt Cổng 0, B1, B3, B4, B11, B12), `lessons.md`, file này.

### Phạm vi
1. Khung **Vite + TypeScript + MapLibre GL JS** (khóa cứng phiên bản mọi thư viện), `base: '/tianliyan/'` cho GitHub Pages.
2. **Workflow GitHub Actions** dựng và triển khai lên GitHub Pages khi `main` đổi (dùng `actions/deploy-pages`).
   Truyền khóa qua `vars.ESRI_API_KEY` → biến build `VITE_ESRI_API_KEY`. Không ghi khóa vào mã/log.
   Trang hiện mã commit đang chạy (G0.1). Nếu cần bật Pages trong Settings mà phiên không làm được → ghi rõ để GM nhờ người dùng.
3. **Địa hình:** nguồn Mapterhorn (terrarium; tra URL/tile size chính xác ở mapterhorn.com), đổ bóng bật/tắt, nút 2D ↔ 3D,
   phóng đại 1×–3×, nghiêng/xoay hai ngón.
4. **Chồng lớp thử tối thiểu** (P3 sẽ hoàn thiện): đồng mức bằng `maplibre-contour` (worker, dùng chung ô DEM với lớp 3D),
   lớp nước từ OpenFreeMap, ảnh vệ tinh Esri World Imagery có khóa (thiếu khóa/lỗi → EOX Sentinel-2 cloudless), ghi nguồn.
5. **Hàm đọc cao độ dùng chung** từ ô DEM gốc (không nhân phóng đại, chạy cả ở 2D) — chỉ hàm + test, giao diện để P4.
6. **Đo hiệu năng tự động** (Playwright, Chrome giả lập CPU chậm 4×) theo G0.3; lưu script + kết quả vào `docs/hieu-nang.md`.
   Lưu ý: Chromium trong container có thể vẽ WebGL bằng phần mềm → số đo có thể không đại diện; ghi rõ điều kiện đo, không tô đẹp.
7. **Hợp đồng tích hợp** `docs/hop-dong-tich-hop.md` (G0.5): id nguồn dữ liệu, thứ tự lớp, cấu trúc module (mỗi mảng một thư mục để
   P2/P3/P4 làm song song ít đụng nhau), API hàm đọc cao độ, trạng thái giao diện dùng chung, quy ước token thiết kế để P2 tiếp nhận.

### Ngoài phạm vi
Bộ thiết kế hoàn chỉnh (P2), tinh chỉnh đồng mức/nước/vệ tinh (P3), tìm kiếm + hiển thị cao độ (P4).

### Tiêu chuẩn đầu ra
- Cổng 0: G0.1, G0.2, G0.3, G0.5 (G0.4 do người dùng thử sau khi GM merge `main`).
- `npm run build` sạch, không lỗi TypeScript; có test cho hàm đọc cao độ (gồm ca Fansipan ≈ 3.143 m ± 30 m nếu lấy được dữ liệu).
- Ảnh chụp màn hình 2D và 3D (Fansipan, nghiêng tối đa, phóng đại 3×) đủ các lớp, lưu `docs/anh/`.
- Không xoá file nào khi chưa báo GM.

### Báo cáo
Cập nhật mục dưới thường xuyên, commit + push lên nhánh. Xong thì ghi "ĐÃ XONG – chờ GM chấm" ở đầu mục Trạng thái.
Bị chặn (mạng, quyền, dữ liệu) thì ghi rõ ở mục Vướng mắc, làm tiếp phần khác.

## Trạng thái
**ĐÃ XONG VÒNG 2 – chờ GM chấm lại** (30/11/2026)

### Sửa lỗi vòng 2 (GM gửi 30/11/2026)
| # | Lỗi | Đã làm | Bằng chứng / kiểm |
|---|---|---|---|
| 1 | [Cao] Mốc "dùng được" báo sớm giả (`isSourceLoaded` true khi chưa có ô) | Chờ mỗi nguồn DEM có ≥ 1 ô tải về (`sourcedata` có `tile`) rồi mới tin `isSourceLoaded`. Đo lại 10 lần: **17,0 s** (15,5–18,6 s), ổn định, hết "hai cụm". Viết lại phần giải thích: dòng thời gian xin ô; đối chứng đúng mốc: tắt đồng mức 10,6 s (đồng mức góp ~6 s), DEM tải thẳng 16,5 s (không phải nguyên nhân), CPU 1× 14,2 s | `scripts/do-hieu-nang.mjs`, `docs/hieu-nang.md`, `docs/hieu-nang-ket-qua.json` |
| 2 | [TB] Ghi nguồn che thước/mã commit ở 641–1100 px; link 15 px; 375 px thông báo chạm mã commit | Thông báo dời lên ngay dưới thanh công cụ (`#khu-tren`); ghi nguồn `max-width: calc(100% - var(--rong-cot-trai))` nên không lấn cột trái ở mọi bề rộng; màn < 1024 px thì đóng về "i"; link ghi nguồn cao 44 px | `node scripts/kiem-bo-cuc.mjs`: 7 bề rộng (375, 641, 800, 920, 1024, 1100, 1280) × ghi nguồn đóng/mở → 0 chồng lấn, 0 tràn, mọi link ≥ 44 px |
| 3 | [TB, B13] Số cứng trong CSS | Thêm token `--vien-mong`, `--bong-noi`, `--rong-thanh-truot`, `--le-phai-khu-tren`, `--rong-cot-trai`, `--phong-chu`, `--dong-chu` | `grep -rnE "#[0-9a-fA-F]{3,8}\b\|rgba?\(\|[0-9]+px" src … \| grep -v token.css` → rỗng |
| 4 | [TB] 404 không phát `error` → không chuyển EOX | **Đã kiểm: Codex đúng** (404 không phát; 403 và ảnh hỏng có phát). Ô Esri tải qua giao thức riêng `tly-esri://`, mọi lỗi HTTP/mạng tính là lỗi. Phát hiện thêm: đếm theo sự kiện MapLibre sai vì ô lỗi về trước ô tốt (ô tốt phải giải mã) → chuyển sang đếm theo thứ tự phản hồi mạng; bỏ lắng nghe `error`/`sourcedata` | `VITE_ESRI_API_KEY=khoa-gia npm run build && node scripts/thu-du-phong-esri.mjs`: A 404 hết → EOX ✓; B 200 hết → Esri ✓; C xen kẽ → Esri ✓ |
| 5 | [Thấp] `BO_KEO=1` thoát trước khi tắt vite preview | Đóng trình duyệt + `tat()` trước `process.exit` | Sau khi chạy: `pgrep "vite preview"` rỗng |

Ảnh `docs/anh/` chụp lại bằng bản build cuối.

### Sửa lỗi vòng 1 (GM gửi 30/11/2026)
| # | Lỗi | Đã làm | Bằng chứng |
|---|---|---|---|
| 1 | [Cao] Khóa Esri lộ trong log (`vars` không được che) | Đổi sang `secrets.ESRI_API_KEY` + bước `::add-mask::`; chưa có secret → cảnh báo, build dùng EOX | `.github/workflows/trien-khai.yml` |
| 2 | [Cao] Kiểm khóa lỗi chặn triển khai | Bước kiểm `continue-on-error: true`, in `::warning::` | workflow, `scripts/kiem-tra-esri.ts` |
| 3 | [TB] `soLoi` cộng dồn | Đếm lỗi **liên tiếp**: ô Esri tải được (`sourcedata` có `tile`) → về 0 | `src/ban-do/tao-ban-do.ts` (`ganVeTinh`) |
| 4 | [TB] Mốc "dùng được" chốt sớm | Mốc mới: terrain đã bật + `isSourceLoaded` cả 2 nguồn DEM, hỏi mỗi 20 ms. **Kết quả: trung vị 14,7 s – chưa đạt trong container** (hai cụm 3,3 s / 15 s, chưa rõ nguyên nhân gốc, đã loại trừ CPU, đồng mức, đường tải chung) | `docs/hieu-nang.md`, `scripts/do-hieu-nang.mjs` |
| 5 | [Thấp] Khóa nghiêng 2D / `dangNap` / lắng nghe cũ / cancel-in-progress | Lần đầu đặt `maxPitch 0` trực tiếp, các lần sau gắn `once('moveend')` **trước** `easeTo`; `dangNap` trong `finally`; gỡ lắng nghe lỗi + sourcedata cũ mỗi lần `ganVeTinh`; `cancel-in-progress: false` | `tao-ban-do.ts`, workflow |
| 6a | Thanh trượt hiện ở 2D | `[hidden] { display: none !important }` | `giao-dien.css`; kiểm: 2D → thanh trượt ẩn |
| 6b | Thông báo không tắt | Hiện 6 s rồi tự ẩn; tắt vệ tinh → ẩn ngay (chỉ ở giao diện, không đổi trạng thái lồng nhau) | `thanh-cong-cu.ts`; kiểm: hiện lúc 2,5 s, ẩn lúc 7,5 s |
| 6c | Ghi nguồn che thông báo/mã commit ở 375 px | Màn < 640 px: đóng ghi nguồn về nút "i"; thông báo và mã commit đặt cao hơn hàng ghi nguồn | ảnh 375 px |
| 6d | Vùng chạm < 44 px | Nút zoom/la bàn/ghi nguồn 44×44 (selector mạnh hơn CSS MapLibre), thanh trượt cao 44 px | đo DOM: mọi nút 44 px |
| 6e | Mã commit khó đọc | Có nền `--mau-be-mat`, bo góc, bóng – lấy từ token | ảnh |
| 7 | Chụp lại ảnh | Chụp bằng bản build cuối | `docs/anh/` |

Không làm theo lệnh GM: nhãn đồng mức 3D, đổ bóng làm bệt ảnh vệ tinh (P3); nhớ chế độ, nhãn nút (P2); DEM chi tiết hơn z12.

### Kết quả vòng 0 (giữ để đối chiếu)

| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| G0.1 Link Pages + mã commit | Mã commit hiện góc trái dưới (`__MA_COMMIT__`); workflow `trien-khai.yml` xanh trên nhánh. **Link chưa sống**: Pages chưa bật + chưa merge `main` (Vướng mắc 2) | `.github/workflows/trien-khai.yml`, `vite.config.ts` |
| G0.2 Đủ chồng lớp thật | Đạt: địa hình 3D + đổ bóng + đồng mức + nước + vệ tinh. Ảnh chụp dùng EOX (máy không có khóa); Esri được CI kiểm bằng đúng hàm của app: ô thử 200 image/jpeg | `docs/anh/`, `scripts/kiem-tra-esri.ts`, log CI |
| G0.3 Hiệu năng | ~~Tải 3,17 s~~ (đo sai mốc, xem vòng 1: 14,7 s) · mất ngữ cảnh WebGL: 0 ✓ · khung hình p95: **chưa đo được đúng** (SwiftShader, không GPU) | `docs/hieu-nang.md` |
| G0.5 Hợp đồng tích hợp | Đạt | `docs/hop-dong-tich-hop.md` |
| `npm run build` sạch | Đạt (chỉ cảnh báo kích thước gói > 500 kB của Vite) | |
| Test hàm cao độ | 7 đạt + 1 `todo` (ca B8 Fansipan ±30 m: dữ liệu chỉ ~3.107 m) | `src/cao-do/doc-cao-do.test.ts` |
| Ảnh 2D + 3D Fansipan (nghiêng 85°, ×3, đủ lớp) | Đạt | `docs/anh/fansipan-2d.png`, `docs/anh/fansipan-3d-nghieng-toi-da-x3.png` |
| Không xoá file | Đạt | |

Đã kiểm thêm: nút 2D↔3D (2D: tắt terrain, khóa nghiêng 0°; 3D: terrain, nghiêng tối đa 85°), bật/tắt lớp,
phóng đại 1×–3×, ở 375 px không tràn ngang, nút nhỏ nhất 44 px, không có mã màu ngoài `token.css`.

## Quyết định đã chốt
- Test dùng **Node test runner** (`node --test`), không dùng vitest: `npm i vitest` lỗi npm (`edgesOut`), và Node 22 chạy thẳng TypeScript → bớt một thư viện (YAGNI).
- DEM maxzoom = 12 (Việt Nam chỉ có tới z12), ô 512 px, `encoding: terrarium`.
- Ảnh dự phòng: EOX `s2cloudless-2025_3857` (giấy phép CC BY-NC-SA 4.0 – chỉ phi thương mại).
- Góc nghiêng mở 3D = **45°** (60° làm tải trung vị 5,34 s > 5 s; 45° còn 3,17 s). Nghiêng tối đa 85°.
- Esri: URL ô ảnh lấy từ style JSON lúc chạy; kẹp maxzoom 19 (style ghi 23, Việt Nam phần lớn chỉ có ~z19).
  Tự chuyển EOX khi thiếu khóa, style lỗi, hoặc 3 ô Esri lỗi.
- Tách 2 nguồn raster-dem (3D và đổ bóng) nhưng cùng bộ đệm `maplibre-contour` → không tải ô hai lần.
- Import tương đối có đuôi `.ts` để Node chạy thẳng file TS trong test/script.
- Workflow dùng bản chính mới nhất: checkout@v7, setup-node@v7, upload-pages-artifact@v5, deploy-pages@v5.
## Vướng mắc
1. **B8 Fansipan có thể không đạt do dữ liệu (cần GM quyết).** Mapterhorn ở Việt Nam chỉ tới z12 (z13 trả 404).
   Ô z12 tại đỉnh Fansipan cao nhất **3.109,5 m** → hàm đọc ra ~3.107 m, lệch ~36 m so với 3.143 m (ngưỡng 30 m).
   Đối chiếu: ô AWS Terrain Tiles (SRTM, terrarium) z13–14 cho **3.122 m** (lệch 21 m). Lý do: DEM 30 m là ảnh
   "bề mặt" bị làm mịn đỉnh nhọn. Phương án: (a) nới tiêu chí B8 cho đỉnh nhọn; (b) đổi/kết hợp nguồn DEM;
   (c) giữ nguyên, chấp nhận không đạt. Test B8 đang để `todo` (báo rõ, không che lỗi).
2. **Nhánh mặc định của repo** đang là `claude/gracious-planck-xjydm0`, không phải `main`; **GitHub Pages chưa bật**
   (`has_pages: false`). Workflow triển khai chạy khi `main` đổi; cần người dùng: Settings → Pages → Source = GitHub Actions.
   Phiên không có quyền gọi API Pages (proxy chặn) nên không tự bật được.
3. **G0.3 khung hình không đo đúng được trong container**: không có GPU, WebGL vẽ bằng SwiftShader (~1 khung/s kể cả
   không giả lập chậm). Cần đo trên máy có GPU: `GPU_THAT=1 npm run do-hieu-nang` (xem `docs/hieu-nang.md`) + người dùng thử G0.4.
4. Nhãn đồng mức ở góc nghiêng rất lớn (85°) hiện thành vệt ngắn – để P3 chỉnh (`text-pitch-alignment`…).
## Bài học
- `npm i vitest@5.1.0` lỗi nội bộ npm 10.9 (`Cannot read properties of null (reading 'edgesOut')`). Node 22 chạy thẳng TS → dùng `node --test`, khỏi thêm thư viện.
- Đọc được log job Actions qua `gh api .../actions/jobs/{id}/logs` → kiểm khóa bí mật bằng CI mà không cần thấy khóa.
- Đo WebGL trong container: luôn đo thêm mốc không giả lập chậm để tách "chậm do app" với "chậm do SwiftShader".
- Góc nghiêng camera ảnh hưởng mạnh thời gian tải (60° → 45° nhanh hơn ~40%) vì số ô cần tải tới chân trời.
- **Đo "dùng được" bằng sự kiện `load` là sai**: `load` bắn trước khi ô địa hình tải xong (fresher bắt được). Mốc phải gắn với dữ liệu thật (terrain + `isSourceLoaded`).
- **Đừng chờ sự kiện `render` để kiểm điều kiện**: bản đồ đứng yên thì không vẽ, điều kiện đã đúng mà không ai kiểm → số đo phồng to. Hỏi định kỳ.
- **Khóa trong `vars` bị in nguyên văn trong log** (dòng `env:` của mỗi bước). Khóa nào cũng để ở `secrets`.
- CSS của MapLibre nạp sau CSS app → muốn đè phải dùng selector mạnh hơn (`.maplibregl-ctrl.maplibregl-ctrl-group button`).
- `isSourceLoaded()` trả true khi nguồn **chưa có ô nào** → mốc đo phải chờ có ít nhất một ô trước (fresher vòng 2 bắt được). Bài học chung: điều kiện "xong" phải kèm điều kiện "đã bắt đầu".
- MapLibre coi ô 404 là ô trống, không phát `error`. Muốn bắt mọi lỗi ô thì tự tải qua `addProtocol`.
- Đếm "lỗi liên tiếp" theo sự kiện MapLibre sai vì ô lỗi về nhanh hơn ô tốt (ô tốt còn giải mã) → đếm ở tầng mạng.
- Thí nghiệm đối chứng chạy với thước đo sai thì kết luận cũng sai: sửa thước đo xong phải chạy lại mọi đối chứng.
- Repo có nhánh mặc định không phải `main` → `workflow_dispatch` chỉ thấy workflow trên nhánh mặc định.
