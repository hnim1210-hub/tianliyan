// Giữ la bàn trong VÙNG TRỐNG của bản đồ (không bị thẻ, thông báo, ghi chú, nút bản đồ che) – hàm thuần, có test.
// Ví dụ đời thường: đặt tấm bản vẽ lên bàn đầy giấy tờ – đẩy tấm bản vẽ ít nhất có thể sao cho phần quan trọng
// không bị tờ nào đè lên.
export interface HinhChuNhat {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const chongNhau = (a: HinhChuNhat, b: HinhChuNhat) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const gop = (ds: HinhChuNhat[]): HinhChuNhat => ({
  left: Math.min(...ds.map((r) => r.left)),
  top: Math.min(...ds.map((r) => r.top)),
  right: Math.max(...ds.map((r) => r.right)),
  bottom: Math.max(...ds.map((r) => r.bottom)),
});
const doi = (r: HinhChuNhat, dx: number, dy: number) => ({
  left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy,
});

/**
 * Tìm dịch chuyển (dx, dy) nhỏ nhất đưa phần cần thấy ra vùng trống: nằm trong khung (cách mép `le`) và không chồng vật cản
 * nào (cách `le`). Thử lần lượt các mức ưu tiên (ví dụ: [vòng ngoài + tay nắm], rồi [tâm + tay nắm], rồi [tâm]); mức đầu tiên
 * làm được thì dùng. Không chồng sẵn → {0, 0}. Không mức nào làm được → null (màn quá nhỏ: để nguyên).
 */
export function timDichChuyen(
  mucUuTien: HinhChuNhat[][],
  vatCan: HinhChuNhat[],
  khung: HinhChuNhat,
  le: number,
): { dx: number; dy: number; muc: number } | null {
  const can = vatCan.map((o) => ({ left: o.left - le, top: o.top - le, right: o.right + le, bottom: o.bottom + le }));
  for (let muc = 0; muc < mucUuTien.length; muc++) {
    const T = gop(mucUuTien[muc]);
    const hopLe = (dx: number, dy: number) => {
      const r = doi(T, dx, dy);
      return r.left >= khung.left + le && r.right <= khung.right - le && r.top >= khung.top + le &&
        r.bottom <= khung.bottom - le && !can.some((o) => chongNhau(r, o));
    };
    if (hopLe(0, 0)) return { dx: 0, dy: 0, muc };
    // Ứng viên: sát mép từng vật cản / mép khung theo mỗi trục; thử mọi cặp, lấy dịch chuyển ngắn nhất.
    const ungVienX = new Set([0, khung.left + le - T.left, khung.right - le - T.right]);
    const ungVienY = new Set([0, khung.top + le - T.top, khung.bottom - le - T.bottom]);
    for (const o of can) {
      ungVienX.add(o.right - T.left).add(o.left - T.right);
      ungVienY.add(o.bottom - T.top).add(o.top - T.bottom);
    }
    let tot: { dx: number; dy: number } | null = null;
    for (const dx of ungVienX)
      for (const dy of ungVienY)
        if (hopLe(dx, dy) && (!tot || Math.hypot(dx, dy) < Math.hypot(tot.dx, tot.dy))) tot = { dx, dy };
    if (tot) return { ...tot, muc };
  }
  return null;
}

/** Phóng/thu hình chữ nhật quanh điểm c theo hệ số f. */
export function phongQuanh(r: HinhChuNhat, c: { x: number; y: number }, f: number): HinhChuNhat {
  return {
    left: c.x + (r.left - c.x) * f,
    right: c.x + (r.right - c.x) * f,
    top: c.y + (r.top - c.y) * f,
    bottom: c.y + (r.bottom - c.y) * f,
  };
}

/**
 * Chọn cỡ la bàn lớn nhất (hệ số so với cỡ chuẩn, giảm dần theo `buoc` tới `toiThieu`) mà phần cần thấy ở mức ưu tiên 0
 * vẫn đặt được vào vùng trống; không cỡ nào được thì dùng cỡ nhỏ nhất và các mức ưu tiên sau.
 * `mucChuan` là các mức ưu tiên đo ở cỡ chuẩn (hệ số 1), `tam` là tâm la bàn (điểm phóng/thu).
 */
export function chonCoVaDichChuyen(
  mucChuan: HinhChuNhat[][],
  tam: { x: number; y: number },
  vatCan: HinhChuNhat[],
  khung: HinhChuNhat,
  le: number,
  toiThieu: number,
  buoc: number,
): { heSo: number; dx: number; dy: number; muc: number } | null {
  for (let f = 1; f >= toiThieu - 1e-9; f -= buoc) {
    const kq = timDichChuyen([mucChuan[0].map((r) => phongQuanh(r, tam, f))], vatCan, khung, le);
    if (kq) return { heSo: Math.round(f * 1000) / 1000, ...kq };
  }
  // Không đủ chỗ cho trọn vòng ngoài: giữ cỡ NHỎ NHẤT (lộ nhiều mặt la bàn nhất) và giữ các phần quan trọng hơn (tâm, tay nắm).
  const kq = timDichChuyen(mucChuan.slice(1).map((m) => m.map((r) => phongQuanh(r, tam, toiThieu))), vatCan, khung, le);
  return kq ? { heSo: toiThieu, ...kq, muc: kq.muc + 1 } : null;
}
