// Nhớ trạng thái trên máy (N2): vị trí bản đồ, chế độ 2D/3D, góc nghiêng, phóng đại, các lớp, sáng/tối.
// Ví dụ đời thường: kẹp trang sách – mở lại là đúng trang, đúng chỗ đang đọc.
// Lưu bằng localStorage (bọc try/catch: chế độ ẩn danh/chặn lưu thì app vẫn chạy, chỉ không nhớ).
import type { Map as BanDo } from 'maplibre-gl';
import { TRANG_THAI_DAU, datTrangThai, layTrangThai, theoDoi, type CheDo, type TrangThai } from '../trang-thai/trang-thai.ts';

const KHOA = 'tianliyan:trang-thai:v1';
/** Góc nghiêng mặc định khi mở 3D từ link thiếu góc nghiêng (khớp NGHIENG_3D trong tao-ban-do.ts). */
const NGHIENG_MO_3D = 45;
const CHO_LUU_MS = 400;

/** Các trường được nhớ. nguonVeTinh, thongBao là trạng thái tạm thời: không nhớ. */
const TRUONG_NHO = ['cheDo', 'phongDai', 'doBong', 'dongMuc', 'nuoc', 'veTinh', 'cheDoMau'] as const;
type TruongNho = (typeof TRUONG_NHO)[number];

export interface DuLieuLuu {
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

/**
 * Quy tắc ưu tiên khi mở link (hoặc khi hash đổi ngay trong trang) – hàm thuần, có test:
 * - Hash có góc nghiêng > 0 → mở 3D đúng góc đó (link mô tả cảnh 3D; ở 2D góc nghiêng bị khóa về 0 nên sẽ mất cảnh).
 * - Hash thiếu góc nghiêng, đang/được nhớ ở 3D → 3D, nghiêng NGHIENG_MO_3D (không để ra bản đồ phẳng).
 * - Còn lại (hash ghi rõ nghiêng 0, hoặc không có hash hợp lệ) → giữ chế độ đang có/đã nhớ.
 * `nghieng` (nếu có) là góc cần đặt lại sau khi MapLibre đọc hash.
 */
export function quyetDinhMo(hash: string, cheDoHienTai: CheDo): { cheDo: CheDo; nghieng?: number } {
  if (!viTriHopLe(hash)) return { cheDo: cheDoHienTai };
  const nghieng = Number(hash.replace(/^#/, '').split('/')[4] ?? 0);
  if (nghieng > 0) return { cheDo: '3d', nghieng };
  if (cheDoHienTai === '3d' && thieuGocNghieng(hash)) return { cheDo: '3d', nghieng: NGHIENG_MO_3D };
  return { cheDo: cheDoHienTai };
}

/** Kiểm dữ liệu thô đọc từ máy (hàm thuần, có test). Sai cấu trúc → null (dữ liệu sẽ bị bỏ). */
export function docDuLieuLuu(chuoi: string | null): DuLieuLuu | null {
  if (!chuoi) return null;
  let tho: unknown;
  try {
    tho = JSON.parse(chuoi);
  } catch {
    return null;
  }
  if (!tho || typeof tho !== 'object' || Array.isArray(tho)) return null;
  const { trangThai, viTri } = tho as Record<string, unknown>;
  return {
    trangThai: locTrangThai(trangThai),
    viTri: typeof viTri === 'string' && viTriHopLe(viTri) ? viTri : undefined,
  };
}

/** Vị trí hiện tại dạng hash đủ 5 phần (luôn ghi góc nghiêng, khác hash MapLibre bỏ phần bằng 0). */
function viTriTuBanDo(map: BanDo): string {
  const c = map.getCenter();
  const lam = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
  return [lam(map.getZoom(), 2), lam(c.lat, 5), lam(c.lng, 5), lam(map.getBearing(), 1), Math.round(map.getPitch())].join('/');
}

function xoaMay(): void {
  try {
    localStorage.removeItem(KHOA);
  } catch {
    /* bị chặn: bỏ qua */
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
 * Gọi TRƯỚC khi tạo bản đồ (bản đồ đọc chế độ 2D/3D lúc tạo). Thứ tự ưu tiên:
 * 1. Vị trí: hash hợp lệ trên URL > vị trí đã nhớ > mặc định. 2. Chế độ: theo quyetDinhMo().
 * Dữ liệu nhớ hỏng thì bỏ đi và mở như lần đầu. Trả về góc nghiêng cần đặt lại (nếu có) cho batDauNho().
 */
export function khoiPhucTrangThai(): number | undefined {
  try {
    let chuoi: string | null = null;
    try {
      chuoi = localStorage.getItem(KHOA);
    } catch {
      /* bị chặn: coi như chưa nhớ gì */
    }
    const d = docDuLieuLuu(chuoi);
    if (chuoi && !d) xoaMay();
    // Có trường sai (đã bị lọc bỏ) → ghi lại bản sạch ngay, không để bản hỏng nằm lại trên máy.
    else if (d && JSON.stringify(d) !== chuoi) ghiMay(d);
    if (d) datTrangThai(d.trangThai);
    if (!viTriHopLe(location.hash) && d?.viTri) history.replaceState(history.state, '', `#${d.viTri}`);
  } catch {
    xoaMay();
  }
  const qd = quyetDinhMo(location.hash, layTrangThai().cheDo);
  datTrangThai({ cheDo: qd.cheDo });
  return qd.nghieng;
}

/**
 * Gọi NGAY SAU khi tạo bản đồ: đặt góc nghiêng theo quy tắc mở link, áp cùng quy tắc khi hash đổi ngay trong trang,
 * rồi tự lưu mỗi khi trạng thái đổi hoặc bản đồ dừng di chuyển.
 */
export function batDauNho(map: BanDo, nghiengLucMo: number | undefined): void {
  if (nghiengLucMo !== undefined && layTrangThai().cheDo === '3d') map.jumpTo({ pitch: nghiengLucMo });
  // MapLibre nghe hashchange trước (đăng ký lúc tạo bản đồ) và đã nhảy tới vị trí; ở đây chỉ sửa chế độ + góc nghiêng.
  addEventListener('hashchange', () => {
    const qd = quyetDinhMo(location.hash, layTrangThai().cheDo);
    datTrangThai({ cheDo: qd.cheDo });
    if (qd.nghieng !== undefined) map.jumpTo({ pitch: qd.nghieng }); // jumpTo dừng hiệu ứng chuyển 3D đang chạy
  });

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
