// Ảnh vệ tinh: Esri World Imagery có khóa; thiếu khóa/lỗi/hết hạn mức → EOX Sentinel-2 cloudless.
// URL ô ảnh Esri lấy từ chính style JSON của Basemap Styles v2 (không tự đoán đường dẫn).
import { EOX, ESRI } from '../cau-hinh/nguon.ts';
import type { NguonVeTinh } from '../trang-thai/trang-thai.ts';

export interface CauHinhVeTinh {
  nguon: NguonVeTinh;
  tiles: string[];
  tileSize: number;
  maxzoom: number;
  ghiNguon: string;
  /** Lý do phải dùng dự phòng (null khi dùng được Esri). */
  lyDoDuPhong: string | null;
}

interface NguonTrongStyle {
  type?: string;
  tiles?: string[];
  url?: string;
  tileSize?: number;
  maxzoom?: number;
}

/** Gắn khóa vào URL nếu URL chưa có token. */
export function ganKhoa(url: string, khoa: string): string {
  if (/[?&]token=/.test(url)) return url;
  return url + (url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(khoa);
}

/**
 * Tìm nguồn raster ảnh trong style JSON (bỏ qua lớp nhãn/tham chiếu).
 * Trả về nguồn (có thể chỉ có `url` tilejson) hoặc null.
 */
export function timNguonAnh(style: { sources?: Record<string, NguonTrongStyle> }): NguonTrongStyle | null {
  const ds = Object.entries(style.sources ?? {}).filter(([, s]) => s.type === 'raster');
  const laNhan = (ten: string, s: NguonTrongStyle) =>
    /label|reference/i.test(ten + ' ' + (s.tiles?.[0] ?? '') + ' ' + (s.url ?? ''));
  const chon = ds.find(([ten, s]) => !laNhan(ten, s)) ?? null;
  return chon ? chon[1] : null;
}

export function cauHinhEox(lyDo: string | null): CauHinhVeTinh {
  return {
    nguon: 'eox',
    tiles: [EOX.url],
    tileSize: 256,
    maxzoom: EOX.maxzoom,
    ghiNguon: EOX.ghiNguon,
    lyDoDuPhong: lyDo,
  };
}

/** Lấy cấu hình ảnh vệ tinh Esri; mọi lỗi đều chuyển sang EOX kèm lý do. */
export async function layCauHinhVeTinh(khoa: string | undefined): Promise<CauHinhVeTinh> {
  if (!khoa) return cauHinhEox('Đang dùng ảnh vệ tinh dự phòng (độ nét thấp hơn).');
  try {
    const r = await fetch(ganKhoa(ESRI.styleUrl, khoa));
    if (!r.ok) throw new Error(`style ${r.status}`);
    const style = await r.json();
    if (style.error) throw new Error(`style ${style.error.code ?? 'lỗi'}`);
    const timDuoc = timNguonAnh(style);
    if (!timDuoc) throw new Error('style không có nguồn ảnh raster');
    let nguon: NguonTrongStyle = timDuoc;
    if (!nguon.tiles?.length && nguon.url) {
      const tj = await fetch(ganKhoa(nguon.url, khoa));
      if (!tj.ok) throw new Error(`tilejson ${tj.status}`);
      nguon = { ...nguon, ...(await tj.json()) };
    }
    if (!nguon.tiles?.length) throw new Error('không có URL ô ảnh');
    return {
      nguon: 'esri',
      tiles: nguon.tiles.map((t) => ganKhoa(t, khoa)),
      tileSize: nguon.tileSize ?? 256,
      // Style ghi maxzoom 23; dữ liệu thật sâu khác nhau theo nơi (TP.HCM/Hà Nội z19, Fansipan/Đà Lạt z18). Kẹp ESRI.maxzoom (19):
      // trên đó MapLibre tự phóng to ô z19; ô thiếu vùng phủ dưới 19 được thay bằng ô tổ tiên phóng to (lop/o-ve-tinh.ts).
      maxzoom: Math.min(nguon.maxzoom ?? ESRI.maxzoom, ESRI.maxzoom),
      ghiNguon: ESRI.ghiNguon,
      lyDoDuPhong: null,
    };
  } catch (e) {
    console.warn('Esri lỗi, chuyển EOX:', (e as Error).message);
    return cauHinhEox('Ảnh vệ tinh chính tạm không tải được – đang dùng ảnh dự phòng (độ nét thấp hơn).');
  }
}
