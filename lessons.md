# Bài học

Mỗi mục: chuyện gì xảy ra → nguyên nhân → lần sau làm gì.

- **30/11/2026 – Không đọc được repo GongGong lúc đầu phiên.** Phiên chỉ được cấp quyền repo dự án;
  xin thêm repo bị chặn cho đến khi người dùng yêu cầu rõ. → Lần sau: khi cần tài liệu ở repo khác,
  nói rõ với người dùng ngay từ đầu và nhờ họ yêu cầu gắn repo.

- **30/11/2026 – Đoán sai đường dẫn ô ảnh Esri (404).** Tự ghép URL dịch vụ static tiles theo trí nhớ. → Lấy URL ô ảnh
  từ style JSON chính thức của Esri (Basemap Styles v2); không tự đoán endpoint.

- **30/11/2026 – `codex review --base` không nhận kèm prompt (Codex CLI 0.172).** Lệnh mẫu trong CLAUDE.md báo lỗi.
  → Chấm bằng `codex exec --sandbox read-only -o <file> "<tiêu chuẩn> ... dùng git diff origin/main...HEAD"` chạy trong worktree của nhánh.
