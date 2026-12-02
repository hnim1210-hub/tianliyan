// 24 sơn Tam Hợp trên 3 vòng – GOAL C1. Hàm thuần, không phụ thuộc bản đồ.
// Ví dụ đời thường: ba chiếc đồng hồ cùng 24 vạch nhưng vặn lệch nhau nửa vạch – cùng một hướng
// có thể đọc ra tên khác nhau ở từng vòng.
//
// Quy ước:
// - Góc tính theo chiều kim đồng hồ từ hướng Bắc (bắc từ hoặc bắc thật – do nơi gọi chọn), 0 ≤ góc < 360.
// - Địa bàn chính châm: Tý ở GIỮA 0°, tức Tý = [352,5°; 7,5°). Nhân bàn trung châm lệch −7,5° (Tý = [345°; 360°)),
//   Thiên bàn phùng châm lệch +7,5° (Tý = [0°; 15°)).
// - Mỗi sơn là nửa khoảng [a, b): góc đúng ranh giới thuộc sơn PHÍA SAU (theo chiều kim đồng hồ).
// - Phân loại bằng góc GỐC (chưa làm tròn); làm tròn 1 số lẻ chỉ để hiển thị.

export const DANH_SACH_SON = [
  'Nhâm', 'Tý', 'Quý', 'Sửu', 'Cấn', 'Dần', 'Giáp', 'Mão', 'Ất', 'Thìn', 'Tốn', 'Tỵ',
  'Bính', 'Ngọ', 'Đinh', 'Mùi', 'Khôn', 'Thân', 'Canh', 'Dậu', 'Tân', 'Tuất', 'Càn', 'Hợi',
] as const;
export type TenSon = (typeof DANH_SACH_SON)[number];

export type Vong = 'dia' | 'nhan' | 'thien';
export const CAC_VONG: readonly Vong[] = ['dia', 'nhan', 'thien'];
/** Độ lệch của vòng so với Địa bàn chính châm (độ, dương = theo chiều kim đồng hồ). */
export const LECH_VONG: Record<Vong, number> = { dia: 0, nhan: -7.5, thien: 7.5 };
export const TEN_VONG: Record<Vong, string> = {
  dia: 'Địa bàn chính châm',
  nhan: 'Nhân bàn trung châm',
  thien: 'Thiên bàn phùng châm',
};
export const TEN_VONG_NGAN: Record<Vong, string> = { dia: 'Địa', nhan: 'Nhân', thien: 'Thiên' };

/** Độ rộng một sơn. */
export const DO_RONG_SON = 15;
/** Góc bắt đầu của Nhâm (sơn số 0) trên Địa bàn. */
const DAU_NHAM = 337.5;

/** Số thực liền trước x (x > 0). */
function lienTruoc(x: number): number {
  const f = new Float64Array([x]);
  const n = new BigInt64Array(f.buffer);
  n[0] -= 1n;
  return f[0];
}

/**
 * Đưa góc bất kỳ (âm, ≥ 360, nhiều vòng) về [0, 360). Không phải số → NaN.
 * - Góc ≥ 0: lấy dư cho 360 (phép % chính xác tuyệt đối).
 * - Góc âm: dư + 360 phải làm tròn, và làm tròn "gần nhất" có thể nhảy LÊN đúng một ranh giới sơn
 *   (−22,500000000000004 + 360 → 337,5; −1e-15 + 360 → 360). Ranh giới là số biểu diễn chính xác, nên làm tròn XUỐNG
 *   luôn giữ góc ở đúng phía ranh: kết quả ≤ giá trị thật < ranh, hoặc ranh ≤ giá trị thật ⇒ ranh ≤ kết quả.
 */
export function chuanHoaGoc(goc: number): number {
  if (!Number.isFinite(goc)) return NaN;
  const du = goc % 360; // chính xác tuyệt đối, cùng dấu với goc
  if (du >= 0) return du + 0; // + 0 đổi −0 thành 0
  let g = du + 360;
  if (g - 360 > du) g = lienTruoc(g); // đã làm tròn lên (g − 360 tính chính xác) → lùi 1 ulp
  return g;
}

/**
 * Số thứ tự sơn (0 = Nhâm … 23 = Hợi) tại góc trên một vòng.
 * So TRỰC TIẾP góc với các ranh giới (đều là bội của 0,5° nên biểu diễn chính xác), không trừ rồi chia:
 * phép trừ/chia số thực có thể làm tròn góc sát ranh sang sơn bên kia (sai ở mức 1 ulp).
 */
export function soSon(goc: number, vong: Vong): number {
  const g = chuanHoaGoc(goc);
  if (Number.isNaN(g)) return NaN;
  for (let i = 0; i < 24; i++) {
    const [a, b] = khoangSon(i, vong);
    if (a < b ? a <= g && g < b : g >= a || g < b) return i; // sơn vắt qua 0° (a > b): [a, 360) ∪ [0, b)
  }
  return NaN; // không xảy ra: 24 nửa khoảng phủ kín [0, 360)
}

/** Tên sơn tại góc trên một vòng (undefined khi góc không phải số). */
export function sonTaiGoc(goc: number, vong: Vong): TenSon | undefined {
  return DANH_SACH_SON[soSon(goc, vong)];
}

/** Khoảng [bắt đầu, kết thúc) của sơn thứ i trên một vòng, đã chuẩn hoá về [0, 360). */
export function khoangSon(i: number, vong: Vong): [number, number] {
  // Mọi số ở đây là bội của 0,5 → cộng/trừ chính xác tuyệt đối.
  const quanh = (x: number) => (x >= 360 ? x - 360 : x < 0 ? x + 360 : x);
  const dau = quanh(quanh(DAU_NHAM + LECH_VONG[vong]) + i * DO_RONG_SON);
  return [dau, quanh(dau + DO_RONG_SON)];
}

/** Góc tọa (đối diện 180°) của một hướng – CHỈ để hiển thị số; tên sơn tọa lấy bằng soSonToa (không cộng rồi làm tròn). */
export function gocToa(goc: number): number {
  return chuanHoaGoc(goc + 180);
}

/**
 * Số thứ tự sơn tọa. 180° đúng bằng 12 sơn, nên sơn tọa luôn là sơn hướng + 12 – tính bằng chỉ số, không cộng 180° vào
 * góc (phép cộng số thực có thể làm tròn qua ranh: 7,499999999999999 + 180 = 187,5 → sai sơn).
 * Mọi nơi (thẻ, mặt la bàn, KetQuaDoHuong) dùng hàm này.
 */
export function soSonToa(goc: number, vong: Vong): number {
  return (soSon(goc, vong) + 12) % 24;
}

export type SonBaVong = Record<Vong, TenSon>;

/** Sơn hướng và sơn tọa ở cả 3 vòng cho một góc hướng. */
export function sonHuongToa(goc: number): { huong: SonBaVong; toa: SonBaVong } | null {
  const g = chuanHoaGoc(goc);
  if (Number.isNaN(g)) return null;
  const ba = (f: (g: number, v: Vong) => number) =>
    ({ dia: DANH_SACH_SON[f(g, 'dia')], nhan: DANH_SACH_SON[f(g, 'nhan')], thien: DANH_SACH_SON[f(g, 'thien')] });
  return { huong: ba(soSon), toa: ba(soSonToa) };
}

/**
 * Hiển thị góc 1 số lẻ kiểu Việt ("123,4°"). Góc gốc 359,96° làm tròn thành "0,0°" (không hiện "360,0°");
 * tên sơn vẫn phân loại theo góc gốc.
 */
export function dinhDangGoc(goc: number): string {
  const lam = Math.round(chuanHoaGoc(goc) * 10) / 10;
  return `${(lam >= 360 ? 0 : lam).toFixed(1).replace('.', ',')}°`;
}
