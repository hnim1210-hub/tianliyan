// Khoảng cao đều đồng mức: phần tính thuần (không phụ thuộc MapLibre), có test.
// Ví dụ đời thường: thước kẻ có vạch nhỏ mỗi khoảng và vạch to mỗi 5 khoảng; nhìn từ xa thì
// vạch nhỏ dày quá thành mảng đen, nên khi thu nhỏ ta tạm chỉ vẽ vạch thưa hơn.
// Ở núi dốc, đường đồng mức tự nhiên sát nhau hơn đồng bằng → còn phải tính theo độ dốc.
import type { KhoangDongMuc } from '../trang-thai/trang-thai.ts';

/** Số đường con giữa hai đường cái: cứ 5 đường có 1 đường cái (GOAL B5). */
export const HE_SO_DUONG_CAI = 5;

/** Khoảng tự động (m) theo zoom ô khi địa hình thoải; zoom không có trong bảng dùng mục zoom thấp hơn gần nhất. */
export const KHOANG_TU_DONG: Record<number, number> = {
  9: 100,
  11: 50,
  12: 20,
  13: 10,
  14: 5,
};

/** Các khoảng "tròn" được phép dùng (m). */
const CAC_KHOANG = [5, 10, 20, 50, 100, 200, 500];

/** Khoảng chọn tay chỉ áp dụng khi không dày hơn 2 lần mức tự động (bảng theo zoom). */
const GIOI_HAN_DAY = 2;

/** Bối cảnh địa hình nơi đang xem: dùng để giữ đường đồng mức không dính vào nhau ở núi dốc. */
export interface DiaHinhKhungNhin {
  /** tan(độ dốc) đặc trưng của khung nhìn (ví dụ 0,84 ≈ 40°). */
  doDoc: number;
  /** Vĩ độ tâm (độ), để tính mét/điểm ảnh. */
  viDo: number;
  /** Khoảng cách tối thiểu giữa hai đường trên màn hình (px). */
  cachToiThieuPx: number;
}

/** Mét trên một điểm ảnh ở zoom `z` (thế giới 512 px ở z0, như MapLibre). */
export function metMoiDiemAnh(z: number, viDo: number): number {
  return (40_075_016.686 * Math.cos((viDo * Math.PI) / 180)) / (512 * 2 ** z);
}

/** Khoảng nhỏ nhất để hai đường liền kề cách nhau ≥ cachToiThieuPx trên sườn có độ dốc doDoc, ở zoom z. */
export function khoangTheoDoDoc(z: number, dh: DiaHinhKhungNhin): number {
  const can = dh.cachToiThieuPx * metMoiDiemAnh(z, dh.viDo) * dh.doDoc;
  return CAC_KHOANG.find((k) => k >= can) ?? CAC_KHOANG[CAC_KHOANG.length - 1];
}

function khoangTaiZoom(chon: KhoangDongMuc, z: number, dh: DiaHinhKhungNhin | null): number {
  const tuDong = KHOANG_TU_DONG[z];
  const theoZoom = chon === 'tu-dong' || tuDong > GIOI_HAN_DAY * chon ? tuDong : chon;
  return dh ? Math.max(theoZoom, khoangTheoDoDoc(z, dh)) : theoZoom;
}

/** Bảng `thresholds` cho maplibre-contour: zoom → [đường con, đường cái]. */
export function nguongDongMuc(chon: KhoangDongMuc, dh: DiaHinhKhungNhin | null = null): Record<number, [number, number]> {
  const kq: Record<number, [number, number]> = {};
  for (const z of Object.keys(KHOANG_TU_DONG).map(Number)) {
    const k = khoangTaiZoom(chon, z, dh);
    kq[z] = [k, k * HE_SO_DUONG_CAI];
  }
  return kq;
}

/** Khoảng đường con (m) đang vẽ ở TÂM bản đồ (zoom `zoom`); null khi zoom quá nhỏ (chưa vẽ đồng mức). */
export function khoangHieuLuc(chon: KhoangDongMuc, zoom: number, dh: DiaHinhKhungNhin | null = null): number | null {
  const cacZoom = Object.keys(KHOANG_TU_DONG)
    .map(Number)
    .filter((z) => z <= Math.floor(zoom));
  if (!cacZoom.length) return null;
  return khoangTaiZoom(chon, Math.max(...cacZoom), dh);
}

/** Độ dốc đặc trưng: phân vị 80 của các tan(độ dốc) đo được (bỏ qua giá trị không hợp lệ). */
export function doDocDacTrung(cacDoDoc: number[]): number {
  const s = cacDoDoc.filter((d) => Number.isFinite(d) && d >= 0).sort((a, b) => a - b);
  if (!s.length) return 0;
  return s[Math.min(s.length - 1, Math.floor(s.length * 0.8))];
}

/** Tỉ lệ điểm đo phải hợp lệ thì mới tin kết quả (ô DEM chưa về/hết giờ thì điểm đo trả về NaN). */
export const TI_LE_HOP_LE_TOI_THIEU = 0.6;

/** Độ dốc đặc trưng, hoặc null khi quá nhiều điểm đo hỏng (không được coi là "phẳng"). */
export function ketQuaDoDoc(cacDoDoc: number[]): number | null {
  const hopLe = cacDoDoc.filter((d) => Number.isFinite(d) && d >= 0).length;
  if (!cacDoDoc.length || hopLe / cacDoDoc.length < TI_LE_HOP_LE_TOI_THIEU) return null;
  return doDocDacTrung(cacDoDoc);
}

/** Độ dốc đổi ít hơn tỉ lệ này so với lần trước thì giữ số cũ (ngưỡng trễ: tránh tải lại đồng mức chớp tắt). */
export const NGUONG_TRE_DO_DOC = 0.25;
/** Mức sàn khi so độ dốc gần 0 (đồng bằng): dưới mức này coi như không đổi. */
const DO_DOC_SAN = 0.05;

export function giuOnDinh(cu: DiaHinhKhungNhin | null, moi: DiaHinhKhungNhin): DiaHinhKhungNhin {
  if (!cu) return moi;
  const lech = Math.abs(moi.doDoc - cu.doDoc) / Math.max(cu.doDoc, DO_DOC_SAN);
  return lech <= NGUONG_TRE_DO_DOC ? { ...moi, doDoc: cu.doDoc } : moi;
}
