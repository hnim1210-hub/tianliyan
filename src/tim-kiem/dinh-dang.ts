// Định dạng số hiện cho người dùng (thuần). Ví dụ đời thường: biển báo ghi "3 104 m", không ghi "3.104,0 m" –
// dấu chấm/phẩy đã dành cho tọa độ, nên số lớn ngăn bằng khoảng trắng hẹp để khỏi lẫn.

/** Số nguyên có ngăn hàng nghìn bằng khoảng trắng hẹp không ngắt dòng (U+202F): 3104 → "3 104". */
export function soNguyenNhomNghin(n: number): string {
  const lam = Math.round(n);
  const dau = lam < 0 ? '-' : '';
  const chuSo = String(Math.abs(lam));
  return dau + chuSo.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}
