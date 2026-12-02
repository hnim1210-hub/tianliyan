// Kết quả đo hướng – kiểu dữ liệu chung cho Q3 (điểm khảo sát, xuất PDF). Hàm thuần, có test.
// Ví dụ đời thường: phiếu ghi kết quả đo – ghi đủ "đo bằng bắc nào, lệch bao nhiêu, ngày nào, bảng tra bản nào"
// để người khác đọc lại sau này vẫn hiểu đúng con số.
import { chuanHoaGoc, dinhDangGoc, sonHuongToa, type SonBaVong } from './son.ts';
import type { DoLech } from './wmm.ts';

export type LoaiBac = 'tu' | 'that';
export const TEN_BAC: Record<LoaiBac, string> = { tu: 'bắc từ', that: 'bắc thật' };

export interface KetQuaDoHuong {
  /** Tâm la bàn (WGS84). */
  tam: { lng: number; lat: number };
  /** Góc hướng GỐC (chưa làm tròn, độ, [0, 360)) theo loại bắc đang chọn. Tên sơn phân loại theo số này. */
  goc: number;
  /** Góc hiển thị 1 số lẻ kiểu Việt, ví dụ "123,4°". */
  gocHienThi: string;
  loaiBac: LoaiBac;
  /** Cùng hướng đó đọc theo bắc thật và theo bắc từ (độ, [0, 360), chưa làm tròn). */
  gocBacThat: number;
  gocBacTu: number;
  /** Độ lệch từ tại tâm (độ, đông dương): bắc thật = bắc từ + độ lệch. */
  doLech: number;
  /** Ngày tính độ lệch (YYYY-MM-DD, theo lịch của máy). */
  ngay: string;
  phienBanWmm: string;
  /** Ngày nằm ngoài hạn mô hình WMM (sau 31/12/2029): độ lệch chỉ để tham khảo. */
  ngoaiHanWmm: boolean;
  /** Sơn hướng ở 3 vòng (dia = Địa bàn chính châm, nhan = Nhân bàn trung châm, thien = Thiên bàn phùng châm). */
  son: SonBaVong;
  /** Sơn tọa (đối 180°) ở 3 vòng. */
  sonToa: SonBaVong;
}

/**
 * Phương vị (độ, theo chiều kim đồng hồ từ bắc thật) của đường thẳng trên bản đồ Mercator từ a tới b.
 * Bản đồ Mercator giữ đúng góc tại chỗ, nên đây chính là hướng của tia vẽ trên màn hình tại tâm la bàn,
 * bất kể bản đồ đang xoay/nghiêng thế nào (chỉ phụ thuộc hai điểm trên mặt đất).
 */
export function phuongVi(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const y = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  let dx = b.lng - a.lng;
  if (dx > 180) dx -= 360; // đi đường ngắn qua kinh tuyến 180
  if (dx < -180) dx += 360;
  const dy = ((y(b.lat) - y(a.lat)) * 180) / Math.PI;
  if (dx === 0 && dy === 0) return NaN;
  return chuanHoaGoc((Math.atan2(dx, dy) * 180) / Math.PI);
}

/** Lập kết quả đo từ hướng theo bắc thật, loại bắc người dùng chọn và độ lệch từ tại tâm. */
export function taoKetQuaDoHuong(
  tam: { lng: number; lat: number },
  gocBacThat: number,
  loaiBac: LoaiBac,
  lech: DoLech,
): KetQuaDoHuong | null {
  const that = chuanHoaGoc(gocBacThat);
  if (Number.isNaN(that) || !Number.isFinite(lech.doLech)) return null;
  const tu = chuanHoaGoc(that - lech.doLech); // bắc thật = bắc từ + độ lệch
  const goc = loaiBac === 'that' ? that : tu;
  const s = sonHuongToa(goc)!;
  return {
    tam: { lng: tam.lng, lat: tam.lat },
    goc,
    gocHienThi: dinhDangGoc(goc),
    loaiBac,
    gocBacThat: that,
    gocBacTu: tu,
    doLech: lech.doLech,
    ngay: lech.ngay,
    phienBanWmm: lech.phienBan,
    ngoaiHanWmm: lech.ngoaiHan,
    son: s.huong,
    sonToa: s.toa,
  };
}

/** "−1,7° (lệch Tây)" / "+0,3° (lệch Đông)". */
export function dinhDangDoLech(d: number): string {
  const s = Math.abs(d).toFixed(1).replace('.', ',');
  if (s === '0,0') return '0,0°';
  return d > 0 ? `+${s}° (lệch Đông)` : `−${s}° (lệch Tây)`;
}
