// Giữ khu trên (tìm kiếm, công cụ, cao độ, mặt cắt, chú giải, thông báo) không lấn xuống các khối góc dưới
// (ghi nguồn, ghi chú dữ liệu, thước tỉ lệ, mã commit) ở MỌI cỡ màn: dài quá thì khu trên tự cuộn.
// Cần từ Q2 vì bảng mặt cắt + chú giải làm khu trên cao hơn hẳn trước (C6: không chồng lấn).
// Ví dụ đời thường: kệ treo tường không được dài chạm xuống mặt bàn – dài quá thì làm ngăn kéo trượt.

/** Các khối góc dưới khu trên phải tránh. */
const KHOI_DUOI = ['.maplibregl-ctrl-bottom-left', '.maplibregl-ctrl-bottom-right', '#phien-ban'];

/**
 * Đưa `phanTu` (một thẻ trong khu trên) vào tầm nhìn khi khu trên phải cuộn – nhưng KHÔNG BAO GIỜ cuộn quá thanh công cụ:
 * thanh công cụ luôn còn trọn trong khu trên (một hàng nút dùng được); phần thẻ còn khuất thì người dùng tự cuộn.
 */
export function cuonToiTrongKhuTren(phanTu: HTMLElement): void {
  const khu = document.getElementById('khu-tren');
  const thanh = document.getElementById('thanh-cong-cu');
  if (!khu || khu.scrollHeight <= khu.clientHeight) return;
  const k = khu.getBoundingClientRect(), r = phanTu.getBoundingClientRect();
  const dem = Number.parseFloat(getComputedStyle(khu).paddingTop) || 0;
  const dich = r.bottom > k.bottom ? r.bottom - k.bottom : r.top < k.top + dem ? r.top - k.top - dem : 0;
  const tran = thanh ? thanh.getBoundingClientRect().top - k.top - dem + khu.scrollTop : Number.POSITIVE_INFINITY;
  khu.scrollTop = Math.max(0, Math.min(khu.scrollTop + dich, tran));
}

export function giuKhuTrenTrenKhuDuoi(khuTren: HTMLElement): void {
  let hen = 0;
  /** Còn nội dung khuất bên dưới (khu trên đang cuộn được, chưa cuộn hết) → mép dưới mờ dần báo "còn nữa". */
  const danhDauCon = () =>
    khuTren.toggleAttribute('data-con-duoi', khuTren.scrollTop + khuTren.clientHeight < khuTren.scrollHeight - 1);
  khuTren.addEventListener('scroll', danhDauCon, { passive: true });
  const tinh = () => {
    hen = 0;
    requestAnimationFrame(danhDauCon);
    khuTren.style.maxHeight = '';
    khuTren.style.overflowY = '';
    const tren = khuTren.getBoundingClientRect().top;
    const con = [...khuTren.children].filter((e) => (e as HTMLElement).offsetParent);
    if (!con.length) return;
    const trai = Math.min(...con.map((e) => e.getBoundingClientRect().left));
    const phai = Math.max(...con.map((e) => e.getBoundingClientRect().right));
    // Đỉnh thấp nhất có thể của khu trên = đỉnh của khối dưới nào nằm cùng cột ngang với nó.
    let day = Number.POSITIVE_INFINITY;
    for (const s of KHOI_DUOI)
      for (const e of document.querySelectorAll(s))
        for (const c of [e, ...e.children]) {
          const r = c.getBoundingClientRect();
          if (r.height > 0 && r.width > 0 && r.left < phai && r.right > trai) day = Math.min(day, r.top);
        }
    if (!Number.isFinite(day)) return;
    const caoCss = Number.parseFloat(getComputedStyle(khuTren).maxHeight); // NaN khi "none"
    const khoangHo = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--khoang-2'));
    // Sàn: khu trên KHÔNG BAO GIỜ thấp hơn một hàng nút (thanh công cụ) + một hàng nội dung cuộn bên dưới – kể cả khi
    // khối góc dưới (ghi nguồn mở, màn thấp) vươn cao; khi đó thà khu trên đè mép khối dưới còn hơn mất hết nút.
    const nut = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nut-toi-thieu')) || 44;
    const san = 2 * nut + 3 * (Number.isFinite(khoangHo) ? khoangHo : 8);
    const toiDa = Math.max(san, Math.min(day - tren - khoangHo, Number.isFinite(caoCss) ? caoCss : Number.POSITIVE_INFINITY));
    if (khuTren.scrollHeight <= toiDa) return;
    khuTren.style.maxHeight = `${toiDa}px`;
    khuTren.style.overflowY = 'auto';
  };
  const hoan = () => {
    if (!hen) hen = requestAnimationFrame(tinh);
  };
  // Đổi cỡ (mở ghi nguồn, bảng giãn ra…): tính NGAY trong callback ResizeObserver (chạy sau bố cục, trước khi vẽ) – không
  // chờ khung hình kế: ở 3D trên máy yếu khung hình có thể trễ hàng trăm ms, trong lúc đó bảng chồng lên ghi nguồn.
  // Không lặp vô hạn: đổi max-height của khu trên không đổi cỡ các phần tử đang theo dõi (con khu trên, khối góc dưới).
  const ro = new ResizeObserver(() => {
    if (hen) cancelAnimationFrame(hen);
    tinh();
  });
  for (const e of khuTren.children) ro.observe(e);
  // Khối góc dưới do MapLibre tạo sau khi bản đồ dựng: tìm khi cây DOM đổi, rồi theo dõi cỡ của chúng
  // (mở/đóng ghi nguồn, hiện/ẩn ghi chú đều làm khối đổi cỡ). Chỉ nghe thêm/bớt phần tử, không nghe đổi thuộc tính (rẻ khi kéo bản đồ).
  const daTheoDoi = new WeakSet<Element>();
  new MutationObserver(() => {
    for (const s of KHOI_DUOI)
      for (const e of document.querySelectorAll(s))
        if (!daTheoDoi.has(e)) {
          daTheoDoi.add(e);
          ro.observe(e);
        }
  }).observe(document.body, { subtree: true, childList: true });
  addEventListener('resize', hoan);
  hoan();
}
