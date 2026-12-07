// Tải một ô ảnh vệ tinh Esri, luôn ra ảnh THẬT nét nhất có ở chỗ đó (dùng chung cho bản đồ đang xem và bản xuất).
// Ví dụ đời thường: tiệm in không có bản phóng to tờ bản đồ thì lấy tờ tỉ lệ nhỏ hơn, cắt đúng góc, phóng to lên –
// chứ không đưa khách tờ giấy ghi "chưa có bản đồ".
//
// Vì sao cần: độ sâu dữ liệu Esri khác nhau theo nơi (Hà Nội/TP.HCM tới z19, Fansipan/Đà Lạt chỉ tới z18). Vượt quá:
//  - không có `blankTile=false`: Esri trả 200 + ảnh xám "Map data not yet available" → MapLibre thay ô cha nét bằng ảnh trống;
//  - có `blankTile=false`: trả 404 → trước đây bị tính là lỗi, 3 lần liền thì cả bản đồ chuyển sang EOX (10 m, mờ).
// Cách làm: xin ô với `blankTile=false`; ô thiếu (404 hoặc đúng ảnh "chưa có dữ liệu") → lấy ô tổ tiên gần nhất có thật
// (z-1, z-2, … tối đa DO_SAU_TOI_DA cấp), cắt đúng phần tư rồi phóng to. "Thiếu vùng phủ" KHÔNG phải lỗi dịch vụ.
// Chi tiết: docs/hop-dong-tich-hop.md §6.

/** Số cấp tối đa lùi lên ô tổ tiên (6 cấp: ô 256 px cắt còn 4 px – vẫn hơn lỗ trống). */
export const DO_SAU_TOI_DA = 6;
/**
 * Esri World Imagery phủ toàn cầu (cả biển) tới ít nhất z13 (đã đo 07/12/2026). Lùi tới cấp ≤ mức này mà vẫn 404
 * thì không phải "thiếu vùng phủ" mà là dịch vụ/URL hỏng → tính là lỗi (để bộ đếm chuyển EOX vẫn hoạt động).
 */
export const Z_PHU_TOAN_CAU = 10;
/** Số ô tổ tiên giữ trong bộ đệm (ImageBitmap 256 px ≈ 256 KB → ~12 MB). */
const SO_O_DEM = 48;

/**
 * Ảnh "Map data not yet available" Esri trả (200, image/jpeg) khi không có `blankTile=false` hoặc dịch vụ bỏ qua tham số này.
 * Nhận ra bằng đúng kích thước + SHA-256 (ô thật có thể nhỏ hơn – mặt hồ ở Hà Nội z18 chỉ ~2 KB – nên không dựa vào cỡ).
 * Đo từ services.arcgisonline.com 07/12/2026 (ETag "vvvvvvvvvvvvf"; z19 và z21 cùng một ảnh).
 */
export const ANH_CHUA_CO_DU_LIEU: readonly { co: number; sha256: string }[] = [
  { co: 2521, sha256: '9eafd300d61393184a4abc1d458564cfd1cd9b6f9c4e9c74687045c0a0e5b858' },
];

export type PhanLoai = 'anh' | 'thieu' | 'loi';

/**
 * Phân loại phản hồi một ô:
 * - `anh`: 2xx và là ảnh;
 * - `thieu`: 404 = không có ô ở cấp này (thiếu vùng phủ) → lùi lên ô tổ tiên, KHÔNG tính lỗi;
 * - `loi`: còn lại – 401/403/498/499 (khóa/quyền), 429 (hạn mức), 5xx, 200 nhưng không phải ảnh (JSON lỗi token)…
 */
export function phanLoaiPhanHoi(status: number, contentType: string | null): PhanLoai {
  if (status === 404) return 'thieu';
  if (status >= 200 && status < 300 && /^image\//i.test(contentType ?? '')) return 'anh';
  return 'loi';
}

export interface ToaDoO {
  z: number;
  x: number;
  y: number;
}

/** Ô tổ tiên cách `d` cấp và vùng cần cắt (tính theo phần của cạnh ô: 0..1). */
export function oToTien(o: ToaDoO, d: number): { o: ToaDoO; trai: number; tren: number; canh: number } {
  const n = 2 ** d;
  return {
    o: { z: o.z - d, x: Math.floor(o.x / n), y: Math.floor(o.y / n) },
    trai: (o.x % n) / n,
    tren: (o.y % n) / n,
    canh: 1 / n,
  };
}

// Đường ô của ArcGIS MapServer: …/tile/{z}/{y}/{x}[?…]
const MAU_O = /\/tile\/(\d+)\/(\d+)\/(\d+)(?=[?#]|$)/;

/** Đọc z/x/y từ URL ô ArcGIS (`…/tile/{z}/{y}/{x}`); không đúng mẫu → null. */
export function docToaDo(url: string): ToaDoO | null {
  const m = MAU_O.exec(url);
  return m ? { z: +m[1], y: +m[2], x: +m[3] } : null;
}

/** URL của ô khác cùng dịch vụ (giữ nguyên tham số: token, blankTile…). */
export function urlO(url: string, o: ToaDoO): string {
  return url.replace(MAU_O, `/tile/${o.z}/${o.y}/${o.x}`);
}

/** Thêm `blankTile=false` (ArcGIS trả 404 thay vì ảnh "chưa có dữ liệu"). */
export function themBlankTile(url: string): string {
  if (/[?&]blankTile=/i.test(url)) return url;
  return url + (url.includes('?') ? '&' : '?') + 'blankTile=false';
}

/** Lỗi thật của dịch vụ ảnh (tính vào bộ đếm chuyển EOX). Thông điệp không chứa URL (URL có token). */
export class LoiOVeTinh extends Error {
  override name = 'LoiOVeTinh';
  status: number;
  constructor(thongDiep: string, status = 0) {
    super(thongDiep);
    this.status = status;
  }
}

async function sha256Hex(buf: ArrayBuffer): Promise<string | null> {
  try {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
    return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return null; // không có crypto.subtle (trang không an toàn) → bỏ qua kiểm ảnh "chưa có dữ liệu"
  }
}

/** Đúng ảnh "Map data not yet available" của Esri. Chỉ băm khi kích thước trùng (rẻ). */
export async function laAnhChuaCoDuLieu(buf: ArrayBuffer): Promise<boolean> {
  const ung = ANH_CHUA_CO_DU_LIEU.filter((a) => a.co === buf.byteLength);
  if (!ung.length) return false;
  const h = await sha256Hex(buf);
  return ung.some((a) => a.sha256 === h);
}

export type KetQuaO =
  /** Ô thật ở đúng cấp: dữ liệu gốc (giữ thông tin bộ đệm HTTP). */
  | { loai: 'goc'; data: ArrayBuffer; cacheControl: string | null; expires: string | null }
  /** Ô tổ tiên cách `doSau` cấp, đã cắt + phóng to. */
  | { loai: 'phong-to'; data: ImageBitmap; doSau: number }
  /** Không có ảnh ở mọi cấp đã thử (thiếu vùng phủ thật, ví dụ biển ở z20) → ô trống, không phải lỗi. */
  | { loai: 'trong' };

export interface TuyChonTai {
  /** fetch dùng (mặc định fetch toàn cục) – bản xuất truyền bản có `redirect: 'error'` + chặn URL cấm. */
  fetch?: (url: string, signal?: AbortSignal) => Promise<Response>;
  /**
   * Báo ngay khi biết kết quả một lần tải (kể cả ô tổ tiên), theo THỨ TỰ PHẢN HỒI MẠNG – trước khi đọc thân ảnh: ô ảnh về sau
   * vì phải đọc/giải mã, nên nếu đếm lúc xong thì lỗi xen kẽ ô tốt vẫn thành "liên tiếp". true = dịch vụ trả ảnh;
   * false = lỗi thật hoặc lỗi mạng (không tính lần bị huỷ); thiếu vùng phủ (404) không báo.
   */
  ghiKetQua?: (thanhCong: boolean) => void;
}

type Tho = { loai: 'anh'; buf: ArrayBuffer; r: Response } | { loai: 'thieu' };

/**
 * Tạo bộ tải ô ảnh vệ tinh (mỗi giao thức một bộ, có bộ đệm ô tổ tiên riêng).
 * Ném `LoiOVeTinh` khi dịch vụ lỗi thật; lỗi mạng/huỷ ném nguyên lỗi của fetch.
 */
export function taoBoTaiOVeTinh(tc: TuyChonTai = {}) {
  const layVe = tc.fetch ?? ((url: string, signal?: AbortSignal) => fetch(url, { signal }));
  const dem = new Map<string, Promise<ImageBitmap | null>>();

  async function taiTho(url: string, signal?: AbortSignal): Promise<Tho> {
    let r: Response;
    try {
      r = await layVe(themBlankTile(url), signal);
    } catch (e) {
      if (!signal?.aborted) tc.ghiKetQua?.(false); // lỗi mạng/CORS; ô bị huỷ do kéo bản đồ thì bỏ qua
      throw e;
    }
    const pl = phanLoaiPhanHoi(r.status, r.headers.get('content-type'));
    if (pl !== 'thieu') tc.ghiKetQua?.(pl === 'anh');
    if (pl === 'thieu') return { loai: 'thieu' };
    if (pl === 'loi')
      throw new LoiOVeTinh(
        r.ok ? `Ô ảnh vệ tinh không phải ảnh (${r.headers.get('content-type') ?? 'không rõ loại'})` : `Ô ảnh vệ tinh lỗi HTTP ${r.status}`,
        r.status,
      );
    const buf = await r.arrayBuffer();
    if (await laAnhChuaCoDuLieu(buf)) return { loai: 'thieu' };
    return { loai: 'anh', buf, r };
  }

  /** Ảnh của ô tổ tiên (null = cấp này cũng thiếu). Dùng chung giữa các ô con; lỗi không lưu đệm. */
  function anhToTien(url: string): Promise<ImageBitmap | null> {
    const co = dem.get(url);
    if (co) {
      dem.delete(url); // đưa lên cuối (LRU)
      dem.set(url, co);
      return co;
    }
    const p = taiTho(url).then((t) => (t.loai === 'anh' ? createImageBitmap(new Blob([t.buf])) : null));
    dem.set(url, p);
    p.catch(() => dem.delete(url));
    while (dem.size > SO_O_DEM) dem.delete(dem.keys().next().value!);
    return p;
  }

  return async function taiO(url: string, signal?: AbortSignal): Promise<KetQuaO> {
    const t = await taiTho(url, signal);
    if (t.loai === 'anh') return { loai: 'goc', data: t.buf, cacheControl: t.r.headers.get('cache-control'), expires: t.r.headers.get('expires') };
    const o = docToaDo(url);
    if (!o) return { loai: 'trong' };
    for (let d = 1; d <= DO_SAU_TOI_DA && o.z - d >= 0; d++) {
      const tt = oToTien(o, d);
      const anh = await anhToTien(urlO(url, tt.o));
      signal?.throwIfAborted();
      if (anh) return { loai: 'phong-to', data: catPhongTo(anh, tt), doSau: d };
    }
    // Lùi tới vùng Esri phủ toàn cầu mà vẫn không có ảnh → dịch vụ/URL hỏng chứ không phải thiếu vùng phủ.
    if (Math.max(0, o.z - DO_SAU_TOI_DA) <= Z_PHU_TOAN_CAU) {
      tc.ghiKetQua?.(false);
      throw new LoiOVeTinh('Không có ô ảnh vệ tinh ở mọi cấp (404)', 404);
    }
    return { loai: 'trong' };
  };
}

/** Cắt phần của ô tổ tiên và phóng to thành một ô (cạnh ≥ 256 px, bằng cạnh ảnh gốc nếu lớn hơn). */
function catPhongTo(anh: ImageBitmap, v: { trai: number; tren: number; canh: number }): ImageBitmap {
  const ra = Math.max(256, anh.width);
  const c = new OffscreenCanvas(ra, ra);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(anh, v.trai * anh.width, v.tren * anh.height, v.canh * anh.width, v.canh * anh.height, 0, 0, ra, ra);
  return c.transferToImageBitmap();
}
