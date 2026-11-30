// Nhớ trạng thái trên máy (N2): vị trí bản đồ, chế độ 2D/3D, góc nghiêng, phóng đại, các lớp, sáng/tối.
// Ví dụ đời thường: kẹp trang sách – mở lại là đúng trang, đúng chỗ đang đọc.
// Lưu bằng localStorage (bọc try/catch: chế độ ẩn danh/chặn lưu thì app vẫn chạy, chỉ không nhớ).
import type { Map as BanDo } from 'maplibre-gl';
import { TRANG_THAI_DAU, datTrangThai, layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';

const KHOA = 'tianliyan:trang-thai:v1';
/** Góc nghiêng mặc định khi mở 3D từ link thiếu góc nghiêng (khớp NGHIENG_3D trong tao-ban-do.ts). */
const NGHIENG_MO_3D = 45;
const CHO_LUU_MS = 400;

/** Các trường được nhớ. nguonVeTinh, thongBao là trạng thái tạm thời: không nhớ. */
const TRUONG_NHO = ['cheDo', 'phongDai', 'doBong', 'dongMuc', 'nuoc', 'veTinh', 'cheDoMau'] as const;
type TruongNho = (typeof TRUONG_NHO)[number];

interface DuLieuLuu {
  trangThai: Partial<Pick<TrangThai, TruongNho>>;
  /** Vị trí dạng hash MapLibre "zoom/lat/lng[/bearing[/pitch]]" (không có dấu #). */
  viTri?: string;
}

const GIA_TRI_HOP_LE: Partial<Record<TruongNho, readonly unknown[]>> = {
  cheDo: ['2d', '3d'],
  cheDoMau: ['tu-dong', 'sang', 'toi'],
};

/** Lọc dữ liệu đọc từ máy: bỏ trường lạ, sai kiểu, ngoài phạm vi (hàm thuần, có test). */
export function locTrangThai(tho: unknown): Partial<Pick<TrangThai, TruongNho>> {
  const kq: Record<string, unknown> = {};
  if (!tho || typeof tho !== 'object') return kq;
  for (const k of TRUONG_NHO) {
    const v = (tho as Record<string, unknown>)[k];
    if (typeof v !== typeof TRANG_THAI_DAU[k]) continue;
    const ds = GIA_TRI_HOP_LE[k];
    if (ds && !ds.includes(v)) continue;
    if (k === 'phongDai' && !((v as number) >= 1 && (v as number) <= 3)) continue;
    kq[k] = v;
  }
  return kq as Partial<Pick<TrangThai, TruongNho>>;
}

/** Hash vị trí hợp lệ: 3–5 số, zoom/lat/lng (hàm thuần, có test). */
export function viTriHopLe(hash: string): boolean {
  const p = hash.replace(/^#/, '').split('/');
  if (p.length < 3 || p.length > 5 || p.some((x) => x === '' || !Number.isFinite(Number(x)))) return false;
  const [, lat, lng] = p.map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

/** Hash vị trí hợp lệ nhưng không ghi góc nghiêng (MapLibre bỏ phần này khi nghiêng = 0). */
export function thieuGocNghieng(hash: string): boolean {
  return viTriHopLe(hash) && hash.replace(/^#/, '').split('/').length < 5;
}

/** Vị trí hiện tại dạng hash đủ 5 phần (luôn ghi góc nghiêng, khác hash MapLibre bỏ phần bằng 0). */
function viTriTuBanDo(map: BanDo): string {
  const c = map.getCenter();
  const lam = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
  return [lam(map.getZoom(), 2), lam(c.lat, 5), lam(c.lng, 5), lam(map.getBearing(), 1), Math.round(map.getPitch())].join('/');
}

function docMay(): DuLieuLuu | null {
  try {
    const s = localStorage.getItem(KHOA);
    return s ? (JSON.parse(s) as DuLieuLuu) : null;
  } catch {
    return null;
  }
}

function ghiMay(d: DuLieuLuu): void {
  try {
    localStorage.setItem(KHOA, JSON.stringify(d));
  } catch {
    /* hết chỗ hoặc bị chặn: bỏ qua, app vẫn chạy */
  }
}

/**
 * Gọi TRƯỚC khi tạo bản đồ: nạp trạng thái đã nhớ, và nếu URL chưa có vị trí thì ghi vị trí đã nhớ lên URL
 * (bản đồ dùng `hash: true` nên tự nhảy tới đó). Link người khác gửi (có hash) luôn được ưu tiên.
 */
export function khoiPhucTrangThai(): void {
  const d = docMay();
  if (d) datTrangThai(locTrangThai(d.trangThai));
  if (!viTriHopLe(location.hash) && d?.viTri && viTriHopLe(d.viTri))
    history.replaceState(history.state, '', `#${d.viTri}`);
}

/**
 * Gọi NGAY SAU khi tạo bản đồ: sửa link thiếu góc nghiêng ở chế độ 3D (không để ra bản đồ phẳng),
 * rồi bắt đầu tự lưu mỗi khi trạng thái đổi hoặc bản đồ dừng di chuyển.
 */
export function batDauNho(map: BanDo, hashLucMo: string): void {
  if (layTrangThai().cheDo === '3d' && thieuGocNghieng(hashLucMo)) map.jumpTo({ pitch: NGHIENG_MO_3D });

  const ghiNgay = () => {
    const t = layTrangThai();
    ghiMay({ trangThai: Object.fromEntries(TRUONG_NHO.map((k) => [k, t[k]])), viTri: viTriTuBanDo(map) });
  };
  let hen: ReturnType<typeof setTimeout> | undefined;
  const luu = () => {
    clearTimeout(hen);
    hen = setTimeout(ghiNgay, CHO_LUU_MS);
  };
  theoDoi(luu);
  map.on('moveend', luu);
  // Tab bị ẩn/đóng ngay sau khi kéo: lưu luôn, không chờ hẹn giờ.
  addEventListener('pagehide', () => {
    clearTimeout(hen);
    ghiNgay();
  });
}
