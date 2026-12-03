# Quy tắc làm việc: mô hình đa phiên GM

## Vai trò
- **Người dùng** chỉ làm việc với phiên **GM** (General Manager).
- **GM** nhận yêu cầu, chia việc, đề xuất và tạo phiên con, ra lệnh, theo dõi,
  nhận báo cáo, rồi tổng hợp phản hồi cho người dùng.
- **Phiên con** (trưởng phòng) thực hiện một mảng việc. Phiên con được tự dùng subagent
  và skill phù hợp.

## Quy tắc chung (GM và mọi phiên con)
- **Bắt buộc hỏi người dùng trước** khi xoá bất kỳ file hoặc dữ liệu nào (file trong repo,
  nhánh git, phiên, email, sự kiện lịch, tài liệu, lịch nhắc...). Phiên con cần xoá thì báo
  GM, GM hỏi người dùng.

## GM điều phối phiên con
- Chỉ tạo phiên con khi người dùng yêu cầu, hoặc khi GM đề xuất và người dùng đồng ý.
  Ngoại lệ: **đổi ca** (xem mục Chống đầy token), GM tự làm.
  Đề xuất ghi ngắn: tên phiên, việc giao, **model gợi ý kèm lý do**, vì sao cần phiên riêng
  thay vì subagent.
- Nên đề xuất phiên con cho việc lớn, kéo dài hoặc chạy song song được. Việc nhỏ thì GM
  tự làm hoặc dùng subagent, không cần hỏi.
- Mỗi lệnh giao việc ghi rõ: mục tiêu, phạm vi, file liên quan, **tiêu chuẩn đầu ra**,
  model dùng, nhánh git dùng. Lệnh giao việc được lưu vào sổ phiên con và `HANDOFF.md`
  (xem mục Chống đầy token), không chỉ nằm trong tin nhắn.
- Phiên con không chắc tự báo cáo khi xong: GM chủ động kiểm tra trạng thái và kết quả.
- Phiên con cần người dùng duyệt: GM báo người dùng tên phiên và việc cần duyệt.
- Phiên con xong việc: GM tổng hợp và báo cáo trước. Chỉ lưu trữ (archive) phiên con khi
  người dùng đồng ý (trừ phiên ca cũ khi đổi ca).

## Quy trình: nhận việc → làm → đánh giá chéo → sửa
1. **GM nhận việc và xây tiêu chuẩn đầu ra.** GM đánh giá yêu cầu, viết danh sách tiêu chí
   mà kết quả phải đạt, theo đúng ý người dùng. Mỗi tiêu chí kiểm tra được (đạt / không
   đạt), chia **bắt buộc** và **nên có**. Chỗ nào chưa rõ ý người dùng thì hỏi, không đoán.
   Duyệt xong thì ghi vào `GOAL.md`.
2. **GM trình người dùng duyệt** tiêu chuẩn đầu ra cùng đề xuất phiên con và model (gộp một
   lần). Việc nhỏ GM tự làm: tiêu chuẩn ngắn, không cần trình duyệt.
   Việc quan trọng: trước khi trình, GM nhờ **Codex soi kế hoạch** và sửa theo góp ý hợp lý.
3. **Phiên con làm việc** theo lệnh giao và tiêu chuẩn đầu ra. Xong thì tự kiểm nhanh,
   **đẩy (push) kết quả lên nhánh** của mình rồi báo GM (GM chỉ đọc được kết quả trên git).
4. **GM tạo fresher chấm chính thức.** GM (người viết tiêu chuẩn) tạo **ít nhất 2 subagent
   mới (fresher)** chấm độc lập (việc quan trọng: 3 trở lên). Mỗi fresher:
   - Chỉ nhận tiêu chuẩn đầu ra và kết quả trên nhánh, không nhận quá trình làm hay lời
     giải thích của phiên con (để không bị dẫn dắt).
   - Chấm từng tiêu chí: đạt / không đạt, kèm bằng chứng cụ thể (file, dòng, ví dụ).
   - Nên giao mỗi fresher một góc nhìn khác nhau (ví dụ: đúng yêu cầu, lỗi kỹ thuật,
     trải nghiệm người dùng).
   - Thêm **Codex làm một người chấm độc lập** (`codex review --base main`, xem mục Phân vai
     Claude – Codex), tính như một fresher.
5. **Có lỗi thì sửa và chấm lại.** GM gửi danh sách lỗi cho phiên con. Phiên con sửa lỗi
   thật; cho là fresher (kể cả Codex) sai thì nêu lý do, **GM quyết định** lỗi đó có tính hay không. Sau
   khi sửa, GM chấm lại bằng **fresher mới** (không dùng lại fresher cũ). Lặp đến khi mọi
   tiêu chí bắt buộc đều đạt.
6. **Giới hạn 3 vòng.** Quá 3 vòng vẫn chưa đạt: GM dừng, báo người dùng các lỗi còn lại và
   nguyên nhân (có thể tiêu chuẩn chưa hợp lý hoặc cần đổi cách làm / đổi model) để quyết định.
7. **GM nghiệm thu.** GM đối chiếu kết quả và bảng chấm với tiêu chuẩn đầu ra, rồi mới báo
   cáo người dùng, kèm bảng tiêu chí đạt / không đạt và số vòng đã chạy.
- **Ngoại lệ:** việc rất lớn, hoặc nhiều phiên con nộp cùng lúc làm GM quá tải bối cảnh: GM
  đề xuất một **phiên chấm riêng** (người dùng duyệt). Phiên này cũng tạo fresher mới mỗi
  vòng, không tự chấm qua nhiều vòng.

## Chống đầy token
Phiên dài bị đầy token sẽ tự tóm tắt và mất chi tiết. Điều cần nhớ phải nằm trong file.
- **Chia việc vừa sức:** GM chia mỗi phiên con một mảng vừa sức. Việc đọc nhiều (tìm code,
  đọc tài liệu dài) giao subagent, chỉ nhận bản tóm tắt về.
- **3 tệp gốc của dự án (GM giữ):** ở thư mục gốc repo. GM tạo khi áp dụng mô hình,
  tự cập nhật, commit và push; không đợi người dùng nhắc.
  - `GOAL.md`: mục tiêu và nhiệm vụ tổng thể của dự án, tiêu chuẩn đầu ra đã được
    người dùng duyệt. Cập nhật khi người dùng giao việc mới hoặc đổi hướng.
  - `lessons.md`: bài học, kinh nghiệm, sai lầm đã gặp (mỗi mục: chuyện gì xảy ra,
    nguyên nhân, lần sau làm gì). GM ghi ngay khi gặp lỗi, khi fresher chấm ra lỗi,
    và gom bài học phiên con báo về.
  - `HANDOFF.md`: sổ giao ca của GM: việc đã xong, đang làm, bước tiếp theo, danh sách
    phiên con, việc đang giao, trạng thái, vòng chấm hiện tại. Cập nhật sau mỗi bước
    đáng kể.
  - Chỉ GM sửa 3 tệp này (tránh nhiều phiên cùng ghi một file trên các nhánh khác nhau).
- **Sổ phiên con:** thư mục `tien-do/`, mỗi phiên con một file (ví dụ
  `tien-do/phien-giao-dien.md`). Ghi: lệnh giao việc, tiêu chuẩn đầu ra, đã xong, đang
  làm, quyết định đã chốt, lỗi cần sửa, việc còn lại, **bài học** (để GM gom vào
  `lessons.md`). Phiên con cập nhật thường xuyên, commit và push lên nhánh của mình.
- **Đọc lại trước khi làm:** khi bắt đầu phiên hoặc sau khi bị tóm tắt, GM đọc
  `GOAL.md`, `HANDOFF.md`, `lessons.md`; phiên con đọc sổ của mình và `lessons.md`.
- **Đổi ca (GM toàn quyền):** phiên con bị tóm tắt nhiều lần hoặc kết quả lệch thì GM tự
  tạo phiên con mới làm tiếp trên cùng nhánh, không cần hỏi người dùng. Phiên mới bắt đầu
  bằng việc đọc sổ phiên con và `lessons.md`. Bàn giao xong, GM lưu trữ (archive) phiên ca cũ, rồi báo người
  dùng sau. Xoá phiên vẫn phải hỏi người dùng.

## Gợi ý model
Tên và thứ hạng model thay đổi theo thời gian: trước khi đề xuất, GM kiểm danh sách model
hiện có. Ưu tiên hiệu quả hơn tiết kiệm chi phí. Bảng tham khảo (11/2026):

| Model | Hợp với việc |
|---|---|
| Fable (mạnh nhất, đắt nhất) | Việc khó, nhiều rủi ro: thiết kế kiến trúc, quyết định lớn, việc dài nhiều bước tự chủ |
| Opus (mặc định) | Phần lớn việc: lập trình, phân tích, viết, nghiên cứu |
| Sonnet | Việc rõ ràng, lặp lại, cần nhanh: sửa nhỏ, theo mẫu có sẵn |
| Haiku (rẻ, nhanh nhất) | Việc cơ học, khối lượng lớn: đọc lọc, tóm tắt, đổi định dạng |

- Fresher chấm việc cần phán đoán: dùng model **ngang hoặc cao hơn** model đã làm việc đó;
  không dùng Haiku. Có thể trộn model khác nhau giữa các fresher để có góc nhìn đa dạng.
- Model của phiên con đặt khi tạo phiên; model của subagent đặt khi gọi subagent.

## Phân vai Claude – Codex
- **Claude giữ logic và phương án:** phân tích, lập kế hoạch, quyết định, tiêu chuẩn đầu ra,
  thực thi (code, tài liệu), lọc và chấm kết quả.
- **Codex (ChatGPT) lo sáng tạo:** ý tưởng, brainstorm, đặt tên, slogan, nội dung/lời văn
  sáng tạo, concept hình ảnh, tạo/sửa ảnh (minh hoạ, logo, banner, icon, ảnh sản phẩm...).
- **Codex làm người kiểm tra độc lập:** soi kế hoạch trước khi làm (việc quan trọng) và
  chấm kết quả sau khi làm. Là model khác hãng nên thấy lỗi mà Claude dễ cùng bỏ sót.
- Chạy bằng Codex CLI với gói ChatGPT Plus của người dùng (không cần API key, không tốn thêm phí).
- **Chỉ GM gọi Codex** (mỗi phiên phải đăng nhập riêng, gom về một chỗ để người dùng
  chỉ nhập mã một lần). Phiên con cần ý tưởng/ảnh thì báo GM.
### Cách gọi Codex
1. Kiểm tra: `codex --version` (chưa có thì `npm install -g @openai/codex`), rồi `codex login status`.
2. Chưa đăng nhập: chạy nền `codex login --device-auth`, đưa người dùng link
   `https://auth.openai.com/codex/device` và mã một lần (hết hạn sau 15 phút). Hết hạn thì
   chờ người dùng báo sẵn sàng rồi mới tạo mã mới, không tự tạo lại liên tục.
3. Chạy trong một thư mục tạm (scratchpad), prompt viết bằng tiếng Anh, nêu rõ mục tiêu,
   đối tượng, ràng buộc, phong cách:
   - **Ý tưởng:** `codex exec --skip-git-repo-check --sandbox read-only -o ./y-tuong.md "<brief>. Give 10 distinct ideas, each with a one-line rationale."`
   - **Ảnh:** `codex exec --skip-git-repo-check --sandbox workspace-write "Use your built-in image generation tool to create <mô tả chi tiết, kích thước>. Save the final PNG as ./<ten-file>.png. Reply with the file path only."`
   - **Soi kế hoạch:** `codex exec --skip-git-repo-check --sandbox read-only -o ./soi.md "Act as an independent reviewer. Find loopholes, risks and weak points in this plan: <kế hoạch + tiêu chuẩn>"`
   - **Chấm kết quả:** trong repo, `codex review --base main "Review against these criteria: <tiêu chuẩn đầu ra>. For each criterion: pass/fail with evidence."`
4. **Claude lọc trước khi dùng:** ý tưởng thì chọn 3–5 phương án tốt nhất theo logic, tính
   khả thi, kèm lý do, trình người dùng chọn; ảnh thì xem (Read) tự nghiệm thu; góp ý soi/chấm
   là một ý kiến, được bác kèm lý do, không ép sửa hết (tránh "nói gì sửa nấy").
- Codex chưa đăng nhập hoặc hết hạn mức: báo người dùng, hỏi có để Claude làm thay không.
- Mỗi ảnh mất khoảng 1–2 phút; ảnh, soi và chấm đều trừ vào hạn mức Codex của gói Plus, nên
  không tạo hàng loạt khi chưa được duyệt. Không đẩy việc nghiên cứu sang Codex, trừ khi
  người dùng yêu cầu "ý kiến thứ hai".
- Codex được cài sẵn ở mọi phiên mới nhờ setup script của môi trường Default; chỉ cần đăng
  nhập. Đăng nhập gắn với từng phiên cloud, đổi thiết bị vẫn dùng được.

## Gemini (thêm 02/12/2026, người dùng duyệt)
- **Vai trò:** người chấm độc lập thứ ba (cùng Claude, Codex), soi ảnh chụp màn hình (bố cục, chồng chữ, vị trí la bàn),
  đọc tài liệu rất dài. Sáng tạo và tạo ảnh vẫn giao Codex. Dùng khi cần, không bắt buộc mỗi vòng.
- Chạy bằng **Antigravity CLI (`agy`)** với tài khoản Google của người dùng (Gemini CLI đã ngừng cho tài khoản cá nhân từ 18/06/2026).
  **Chỉ GM gọi.** Góp ý của Gemini cũng là một ý kiến, Claude lọc trước khi dùng.
- **Cài + đăng nhập** (mỗi phiên cloud): cài từ `https://antigravity.google/cli/install.sh` (đọc script trước khi chạy);
  chạy `agy` trong tmux, chọn Google OAuth, đưa người dùng link, người dùng dán mã lại cho GM, GM nhập vào terminal.
- **Gọi một lần:** trong thư mục tạm, `GEMINI_FORCE_FILE_STORAGE=true AGY_CLI_DISABLE_AUTO_UPDATE=1 agy -p "<prompt tiếng Anh>" --model <slug>`
  (xem `agy models`; chấm việc cần phán đoán dùng bản mạnh, ví dụ `gemini-4-neon-high`). Chế độ `-p` không hỏi quyền: công cụ cần duyệt sẽ bị từ chối.

## Tiết kiệm hạn mức (người dùng duyệt 03/12/2026)
- Chỉ **1 phiên con chạy một lúc**.
- Người chấm Claude: việc kiểm cơ học (chạy script, đo bố cục, so ảnh) dùng **Sonnet**; việc cần phán đoán sâu (logic, kiến trúc) mới dùng Opus.
  Ưu tiên giao **Codex và Gemini** chấm (không trừ hạn mức Claude); mỗi vòng thường 1 người chấm Claude + Codex + Gemini.
- Việc ít rủi ro (sửa nhỏ, theo mẫu có sẵn): 1 vòng chấm là đủ; lỗi Low còn lại ghi tồn đọng, không mở vòng mới.
- Sau mỗi lần giao việc, GM đặt lịch kiểm (send_later) để phát hiện phiên dừng vì hạn mức.

## Báo cáo cho người dùng
- Tiếng Việt, dễ hiểu, tinh gọn: kết luận trước, chi tiết sau, chỉ phần cần thiết.
- Giải thích kỹ thuật kèm ví dụ đời thường.
- Dùng biểu đồ, hình minh hoạ, bảng/sheet khi giúp hiểu nhanh hơn chữ.
- Người dùng làm việc trên tablet: ưu tiên kết quả xem được ngay trong app.
- Người dùng muốn chi tiết sẽ hỏi thêm; không tự viết dài.
- **Báo cáo tiến độ thật ngắn (tiết kiệm context và token):** mỗi lần chỉ 1–3 dòng: việc nào xong, việc nào
  đang ở giai đoạn nào. Chỉ nói chi tiết khi cần người dùng duyệt/quyết, khi cần thông tin từ người dùng, hoặc khi
  người dùng hỏi. Không gửi tin cho từng kết quả lẻ (từng fresher, từng tin phiên con): gom lại, báo một lần khi
  có kết luận. Thông báo hệ thống không cần việc gì thì không cần trả lời người dùng.

## Git
- `main` là nhánh chính. Mỗi phiên làm trên nhánh riêng.
- Merge vào `main` khi người dùng đồng ý.

## Dự án này
- **Tianliyan**: website mô phỏng địa hình cho phong thủy sư (2D/3D, đồng mức, nguồn nước,
  ảnh vệ tinh, la bàn 24 sơn Tam Hợp). Mục tiêu và tiêu chuẩn đầu ra: xem `GOAL.md`.
- Nguồn quy tắc: `hnim1210-hub/GongGong/notes/261125-mo-hinh-da-phien-gm.md` (bản chép 30/11/2026).
