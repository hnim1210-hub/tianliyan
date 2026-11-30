// Khoảng cao đều đồng mức: phần tính thuần (không phụ thuộc MapLibre), có test.
// Ví dụ đời thường: thước kẻ có vạch nhỏ mỗi khoảng và vạch to mỗi 5 khoảng; nhìn từ xa thì
// vạch nhỏ dày quá thành mảng đen, nên khi thu nhỏ ta tạm chỉ vẽ vạch thưa hơn.
import type { KhoangDongMuc } from '../trang-thai/trang-thai.ts';

/** Số đường con giữa hai đường cái: cứ 5 đường có 1 đường cái (GOAL B5). */
export const HE_SO_DUONG_CAI = 5;

/** Khoảng tự động (m) theo zoom ô; zoom không có trong bảng dùng mục zoom thấp hơn gần nhất. */
export const KHOANG_TU_DONG: Record<number, number> = {
  9: 100,
  11: 50,
  12: 20,
  13: 10,
  14: 5,
};

/**
 * Khoảng chọn tay chỉ áp dụng khi không dày hơn 2 lần mức tự động của zoom đó; thu nhỏ quá thì dùng
 * mức tự động (tránh hàng nghìn đường chồng nhau, nặng máy). Ví dụ chọn 5 m: áp dụng từ zoom 13.
 */
const GIOI_HAN_DAY = 2;

function khoangTaiZoom(chon: KhoangDongMuc, tuDong: number): number {
  if (chon === 'tu-dong') return tuDong;
  return tuDong <= GIOI_HAN_DAY * chon ? chon : tuDong;
}

/** Bảng `thresholds` cho maplibre-contour: zoom → [đường con, đường cái]. */
export function nguongDongMuc(chon: KhoangDongMuc): Record<number, [number, number]> {
  const kq: Record<number, [number, number]> = {};
  for (const [z, tuDong] of Object.entries(KHOANG_TU_DONG)) {
    const k = khoangTaiZoom(chon, tuDong);
    kq[Number(z)] = [k, k * HE_SO_DUONG_CAI];
  }
  return kq;
}

/** Khoảng đường con (m) đang hiện ở zoom bản đồ `zoom`; null khi zoom quá nhỏ (chưa vẽ đồng mức). */
export function khoangHieuLuc(chon: KhoangDongMuc, zoom: number): number | null {
  const cacZoom = Object.keys(KHOANG_TU_DONG)
    .map(Number)
    .filter((z) => z <= Math.floor(zoom));
  if (!cacZoom.length) return null;
  return khoangTaiZoom(chon, KHOANG_TU_DONG[Math.max(...cacZoom)]);
}
