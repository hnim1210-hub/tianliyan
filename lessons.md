# Bài học

Mỗi mục: chuyện gì xảy ra → nguyên nhân → lần sau làm gì.

- **30/11/2026 – Không đọc được repo GongGong lúc đầu phiên.** Phiên chỉ được cấp quyền repo dự án;
  xin thêm repo bị chặn cho đến khi người dùng yêu cầu rõ. → Lần sau: khi cần tài liệu ở repo khác,
  nói rõ với người dùng ngay từ đầu và nhờ họ yêu cầu gắn repo.

- **30/11/2026 – Đoán sai đường dẫn ô ảnh Esri (404).** Tự ghép URL dịch vụ static tiles theo trí nhớ. → Lấy URL ô ảnh
  từ style JSON chính thức của Esri (Basemap Styles v2); không tự đoán endpoint.

- **30/11/2026 – `codex review --base` không nhận kèm prompt (Codex CLI 0.172).** Lệnh mẫu trong CLAUDE.md báo lỗi.
  → Chấm bằng `codex exec --sandbox read-only -o <file> "<tiêu chuẩn> ... dùng git diff origin/main...HEAD"` chạy trong worktree của nhánh.

- **30/11/2026 – Khóa Esri lộ trong log Actions công khai.** Lưu khóa ở *Variables* (GitHub không che), workflow đặt vào `env:` nên log in nguyên văn.
  → Mọi khóa (kể cả khóa "công khai" giới hạn referrer) lưu ở **Secrets**; thêm `::add-mask::`. Repo công khai thì log ai cũng đọc được.
- **30/11/2026 – Container không có GPU** (WebGL chạy SwiftShader ~1 khung/s) → tiêu chí khung hình không đo tự động được trong cloud. Lần sau viết tiêu chí hiệu năng đồ họa thì gắn vào thiết bị thật.

- **30/11/2026 – Nhiều fresher dùng chung một worktree → `npm ci` giẫm nhau (ENOTEMPTY).** → Mỗi fresher tự `git archive` ra thư mục riêng rồi mới cài/chạy.

- **30/11/2026 – Plugin chung (unslop) không có trong phiên con.** `.claude/settings.json` đã chép nhưng phiên con báo không dùng được plugin. → Kiểm lại cách bật plugin cho phiên cloud; tạm thời phiên con tự kiểm bằng script + ảnh chụp.

- **30/11/2026 – Chạy song song quá nhiều fresher (6–7 Opus cùng lúc) → chạm giới hạn 5 giờ, mọi việc dừng 4 giờ.** → Chấm lần lượt từng phiên (2 fresher + Codex một lúc), không dồn 3–4 phiên chấm cùng lúc; ưu tiên phiên gần nghiệm thu.

- **30/11/2026 – CORS R2 chỉ cho github.io + localhost:4173/5173.** Fresher chạy cổng khác thì app âm thầm dùng Mapterhorn, tưởng FABDEM hỏng. → Người chấm chạy app ở cổng 4173 (từng người một) hoặc chuyển tiếp R2 qua Playwright route.

- **01/12/2026 – Phiên con P2, P4 lại chạm giới hạn 5 giờ (dừng 02:52→06:50 UTC) mà GM không biết suốt 4 giờ.** Hạn mức dùng chung cho mọi phiên của tài khoản. → Sau khi gửi việc, GM đặt lịch kiểm tra (send_later) để phát hiện phiên dừng vì hạn mức; ưu tiên một phiên làm việc nặng một lúc.

- **02/12/2026 – Gemini CLI không đăng nhập được bằng tài khoản Google cá nhân.** Đăng nhập Google xong thì báo "client no longer supported"; Google ngừng phục vụ Gemini CLI cho tài khoản cá nhân (miễn phí, AI Pro, Ultra) từ 18/06/2026, thay bằng **Antigravity CLI (`agy`)**. → Dùng `agy` (cài từ antigravity.google, đăng nhập: chạy `agy`, mở link, dán mã vào terminal) hoặc khóa API Gemini. Kiểm hiện trạng công cụ trước khi hứa cách làm.

- **02/12/2026 – Script kiểm 44 px chỉ đo `<button>`, bỏ sót tay nắm kéo trong SVG (Q1).** → Tiêu chí vùng chạm áp cho **mọi phần tử tương tác** (nút, tay nắm kéo, vùng SVG), kể cả khi nghiêng 3D; script kiểm phải đo cả các phần tử đó.
- **02/12/2026 – Gemini (agy -p) soi ảnh chụp tốt:** phát hiện thẻ che la bàn @375 và thứ bậc tương phản vòng mà fresher Claude bỏ sót. → Dùng Gemini soi ảnh trong vòng chấm giao diện.

- **02/12/2026 – `codex exec` chạy nền bị treo ở 'Reading additional input from stdin'.** → Luôn thêm `< /dev/null` khi chạy codex exec trong nền/song song.

- **02/12/2026 – Lại chạm giới hạn 5 giờ (03:33→06:40 UTC)** khi 2 phiên con Opus + nhiều người chấm chạy cùng lúc; hạn mức 7 ngày cũng đang cảnh báo. → Khi một phiên con đang sửa thì chấm phiên kia bằng 1 fresher Claude + Codex + Gemini (Codex/Gemini không tốn hạn mức Claude); hạn chế chạy 2 phiên con Opus cùng lúc khi hạn mức tuần đã cảnh báo.

- **02/12/2026 – Hết hạn mức TUẦN lúc 13:40 UTC (mất ~17 giờ vì không ai biết).** Ngày 02/12 chạy 2 phiên Opus + nhiều vòng chấm Opus. → Khi hạn mức tuần cảnh báo: 1 phiên con Opus một lúc, người chấm Claude dùng Sonnet cho việc kiểm cơ học, ưu tiên Codex/Gemini; đặt lịch kiểm (send_later) sau mỗi lần giao việc để phát hiện dừng sớm.

- **03/12/2026 – Script kiểm che khuất bỏ qua phần tử SVG** (dùng offsetParent, SVG không có) → báo 0 lỗi giả. → Script kiểm hiển thị phải dùng getBoundingClientRect + computed style; người chấm nên tự đo độc lập thay vì tin script của người làm.

- **07/12/2026 – Ảnh vệ tinh mờ khi zoom gần:** Esri trả 200 + ảnh xám 'chưa có dữ liệu' (hoặc 404) khi vượt độ sâu phủ ảnh; mã cũ coi 404 là lỗi → 3 lần là tự chuyển EOX (10 m). → Phân biệt 'thiếu phủ ảnh' với 'dịch vụ hỏng'; vượt phủ thì phóng to ô tổ tiên. Lần sau thử nguồn ô ảnh ở nhiều vùng (thành phố/núi) và nhiều mức zoom ngay từ đầu.
