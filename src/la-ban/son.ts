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

/** Đưa góc bất kỳ (âm, ≥ 360, nhiều vòng) về [0, 360). Không phải số → NaN. */
export function chuanHoaGoc(goc: number): number {
  if (!Number.isFinite(goc)) return NaN;
  const g = ((goc % 360) + 360) % 360;
  return g >= 360 ? 0 : g; // (−1e-20 % 360) + 360 làm tròn thành đúng 360
}

/** Số thứ tự sơn (0 = Nhâm … 23 = Hợi) tại góc trên một vòng. */
export function soSon(goc: number, vong: Vong): number {
  const g = chuanHoaGoc(goc);
  if (Number.isNaN(g)) return NaN;
  // Trừ ra số đo tính từ đầu Nhâm của vòng này; mọi giá trị trung gian là bội 0,5 nên ranh giới tính đúng tuyệt đối.
  const tuNham = chuanHoaGoc(g - DAU_NHAM - LECH_VONG[vong]);
  return Math.min(23, Math.floor(tuNham / DO_RONG_SON));
}

/** Tên sơn tại góc trên một vòng (undefined khi góc không phải số). */
export function sonTaiGoc(goc: number, vong: Vong): TenSon | undefined {
  return DANH_SACH_SON[soSon(goc, vong)];
}

/** Khoảng [bắt đầu, kết thúc) của sơn thứ i trên một vòng, đã chuẩn hoá về [0, 360). */
export function khoangSon(i: number, vong: Vong): [number, number] {
  const dau = chuanHoaGoc(DAU_NHAM + LECH_VONG[vong] + i * DO_RONG_SON);
  return [dau, chuanHoaGoc(dau + DO_RONG_SON)];
}

/** Góc tọa (đối diện 180°) của một hướng. */
export function gocToa(goc: number): number {
  return chuanHoaGoc(goc + 180);
}

export type SonBaVong = Record<Vong, TenSon>;

/** Sơn hướng và sơn tọa ở cả 3 vòng cho một góc hướng. */
export function sonHuongToa(goc: number): { huong: SonBaVong; toa: SonBaVong } | null {
  const g = chuanHoaGoc(goc);
  if (Number.isNaN(g)) return null;
  const t = gocToa(g);
  const ba = (x: number) => ({ dia: sonTaiGoc(x, 'dia')!, nhan: sonTaiGoc(x, 'nhan')!, thien: sonTaiGoc(x, 'thien')! });
  return { huong: ba(g), toa: ba(t) };
}

/**
 * Hiển thị góc 1 số lẻ kiểu Việt ("123,4°"). Góc gốc 359,96° làm tròn thành "0,0°" (không hiện "360,0°");
 * tên sơn vẫn phân loại theo góc gốc.
 */
export function dinhDangGoc(goc: number): string {
  const lam = Math.round(chuanHoaGoc(goc) * 10) / 10;
  return `${(lam >= 360 ? 0 : lam).toFixed(1).replace('.', ',')}°`;
}
