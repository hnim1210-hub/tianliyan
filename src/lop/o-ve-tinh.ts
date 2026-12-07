// Tải một ô ảnh vệ tinh Esri, luôn ra ảnh THẬT nét nhất có ở chỗ đó (dùng chung cho bản đồ đang xem và bản xuất).
// Ví dụ đời thường: tiệm in không có bản phóng to tờ bản đồ thì lấy tờ tỉ lệ nhỏ hơn, cắt đúng góc, phóng to lên –
// chứ không đưa khách tờ giấy ghi "chưa có bản đồ".
//
// Vì sao cần: độ sâu dữ liệu Esri khác nhau theo nơi (Hà Nội/TP.HCM tới z19, Fansipan/Đà Lạt chỉ tới z18). Vượt quá:
//  - không có `blankTile=false`: Esri trả 200 + ảnh xám "Map data not yet available" → MapLibre thay ô cha nét bằng ảnh trống;
//  - có `blankTile=false`: trả 404 → trước đây bị tính là lỗi, 3 lần liền thì cả bản đồ chuyển sang EOX (10 m, mờ).
// Cách làm: xin ô với `blankTile=false`; ô thiếu (404 hoặc đúng ảnh "chưa có dữ liệu") → lấy ô tổ tiên gần nhất có thật
// (z-1, z-2, … tới Z_PHU_TOAN_CAU), cắt đúng phần rồi phóng to. "Thiếu vùng phủ" KHÔNG phải lỗi dịch vụ.
// Chi tiết: docs/hop-dong-tich-hop.md §6.

/**
 * Esri World Imagery phủ toàn cầu (cả biển) tới ít nhất z13 (đã đo 07/12/2026). Lùi tới cấp này mà vẫn không có ảnh
 * thì không phải "thiếu vùng phủ" mà là dịch vụ/URL hỏng → lỗi (bộ đếm chuyển EOX vẫn hoạt động; bản xuất bị chặn).
 */
export const Z_PHU_TOAN_CAU = 10;
/** Số ô tổ tiên đã tải xong giữ trong bộ đệm (ImageBitmap 256 px ≈ 256 KB → ~12 MB). */
export const SO_O_DEM = 48;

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
 * - `anh`: 2xx và là ảnh (còn phải kiểm không phải ảnh "chưa có dữ liệu" và giải mã được);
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

/** Đặt `blankTile=false` (ArcGIS trả 404 thay vì ảnh "chưa có dữ liệu"); có sẵn giá trị khác thì ghi đè. */
export function themBlankTile(url: string): string {
  if (/[?&]blankTile=/i.test(url)) return url.replace(/([?&]blankTile=)[^&#]*/gi, '$1false');
  return url + (url.includes('?') ? '&' : '?') + 'blankTile=false';
}

/** Lỗi thật của dịch vụ ảnh. Thông điệp không chứa URL (URL có token). */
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
  /** Ô thật ở đúng cấp (đã giải mã; giữ thông tin bộ đệm HTTP). */
  | { loai: 'goc'; data: ImageBitmap; cacheControl: string | null; expires: string | null }
  /** Ô tổ tiên cách `doSau` cấp, đã cắt + phóng to. */
  | { loai: 'phong-to'; data: ImageBitmap; doSau: number };

export interface TuyChonTai {
  /** fetch dùng (mặc định fetch toàn cục) – bản xuất truyền bản có `redirect: 'error'` + chặn URL cấm. */
  fetch?: (url: string, signal?: AbortSignal) => Promise<Response>;
  /**
   * Gọi NGAY khi một lần tải mạng bắt đầu (theo đúng thứ tự gửi), kèm lời hứa kết quả: true = ảnh thật đã giải mã được;
   * false = lỗi thật (khóa/hạn mức/5xx/không phải ảnh/ảnh hỏng/lỗi mạng); null = không tính (thiếu vùng phủ, ảnh "chưa có
   * dữ liệu", bị huỷ). Bên gọi xử lý các lời hứa theo thứ tự nhận được → giữ thứ tự mạng mà vẫn chỉ tính ảnh đã xác nhận.
   */
  ghiKetQua?: (ketQua: Promise<boolean | null>) => void;
}

type Tho = { loai: 'anh'; anh: ImageBitmap; r: Response } | { loai: 'thieu' };

interface MucDem {
  p: Promise<ImageBitmap | null>;
  huy: AbortController;
  /** Số ô con đang chờ (chưa huỷ). Về 0 khi chưa xong → huỷ lần tải chung. */
  cho: number;
  xong: boolean;
  anh: ImageBitmap | null;
}

const loiHuy = (signal: AbortSignal) => signal.reason ?? new DOMException('Đã huỷ', 'AbortError');

/**
 * Tạo bộ tải ô ảnh vệ tinh (mỗi giao thức một bộ, có bộ đệm ô tổ tiên riêng).
 * Ném `LoiOVeTinh` khi dịch vụ lỗi thật hoặc lùi tới Z_PHU_TOAN_CAU vẫn không có ảnh; lỗi mạng/huỷ ném nguyên lỗi.
 */
export function taoBoTaiOVeTinh(tc: TuyChonTai = {}) {
  const layVe = tc.fetch ?? ((url: string, signal?: AbortSignal) => fetch(url, { signal }));
  const dem = new Map<string, MucDem>();

  async function taiTho(url: string, signal: AbortSignal): Promise<Tho> {
    let bao: (v: boolean | null) => void = () => {};
    tc.ghiKetQua?.(new Promise((res) => (bao = res)));
    const ketThuc = (v: boolean | null) => bao(signal.aborted ? null : v);
    try {
      const r = await layVe(themBlankTile(url), signal);
      const pl = phanLoaiPhanHoi(r.status, r.headers.get('content-type'));
      if (pl === 'thieu') {
        ketThuc(null);
        return { loai: 'thieu' };
      }
      if (pl === 'loi')
        throw new LoiOVeTinh(
          r.ok ? `Ô ảnh vệ tinh không phải ảnh (${r.headers.get('content-type') ?? 'không rõ loại'})` : `Ô ảnh vệ tinh lỗi HTTP ${r.status}`,
          r.status,
        );
      const buf = await r.arrayBuffer();
      if (await laAnhChuaCoDuLieu(buf)) {
        ketThuc(null);
        return { loai: 'thieu' };
      }
      let anh: ImageBitmap;
      try {
        anh = await createImageBitmap(new Blob([buf]));
      } catch {
        throw new LoiOVeTinh('Ô ảnh vệ tinh hỏng (không giải mã được)', r.status);
      }
      signal.throwIfAborted();
      ketThuc(true);
      return { loai: 'anh', anh, r };
    } catch (e) {
      ketThuc(false);
      throw e;
    }
  }

  /** Bỏ bớt ô đã xong cũ nhất (LRU); ImageBitmap đóng sau khi mọi microtask đang chạy (có thể đang vẽ ô này) xong. */
  function donDem() {
    for (const [k, m] of dem) {
      if (dem.size <= SO_O_DEM) break;
      if (!m.xong) continue; // đang tải: còn ô con chờ
      dem.delete(k);
      const a = m.anh;
      if (a) setTimeout(() => a.close(), 0);
    }
  }

  /**
   * Ảnh của ô tổ tiên (null = cấp này cũng thiếu). Một lần tải chung cho mọi ô con đang chờ; chỉ huỷ khi MỌI ô con đã huỷ.
   * Lỗi/huỷ không lưu đệm (chỉ xoá mục nếu vẫn đúng là mục của lần tải này).
   */
  function anhToTien(url: string, signal: AbortSignal): Promise<ImageBitmap | null> {
    let m = dem.get(url);
    if (m) {
      dem.delete(url); // đưa lên cuối (LRU)
      dem.set(url, m);
      if (m.xong) return Promise.resolve(m.anh);
    } else {
      const huy = new AbortController();
      const moi: MucDem = { huy, cho: 0, xong: false, anh: null, p: null! };
      moi.p = taiTho(url, huy.signal).then((t) => (t.loai === 'anh' ? t.anh : null));
      moi.p.then(
        (a) => {
          moi.xong = true;
          moi.anh = a;
          donDem();
        },
        () => {
          if (dem.get(url) === moi) dem.delete(url);
        },
      );
      dem.set(url, moi);
      m = moi;
      donDem();
    }
    const muc = m;
    if (signal.aborted) return Promise.reject(loiHuy(signal));
    muc.cho++;
    return new Promise((res, rej) => {
      let daXong = false;
      const roi = () => {
        if (daXong) return false;
        daXong = true;
        muc.cho--;
        signal.removeEventListener('abort', khiHuy);
        return true;
      };
      const khiHuy = () => {
        if (!roi()) return;
        if (muc.cho === 0 && !muc.xong) {
          muc.huy.abort(loiHuy(signal));
          if (dem.get(url) === muc) dem.delete(url);
        }
        rej(loiHuy(signal));
      };
      signal.addEventListener('abort', khiHuy, { once: true });
      muc.p.then(
        (a) => roi() && res(a),
        (e) => roi() && rej(e),
      );
    });
  }

  return async function taiO(url: string, signal: AbortSignal = new AbortController().signal): Promise<KetQuaO> {
    const t = await taiTho(url, signal);
    if (t.loai === 'anh') return { loai: 'goc', data: t.anh, cacheControl: t.r.headers.get('cache-control'), expires: t.r.headers.get('expires') };
    const o = docToaDo(url);
    if (!o) throw new LoiOVeTinh('URL ô ảnh vệ tinh không đúng mẫu …/tile/{z}/{y}/{x}', 404);
    for (let d = 1; o.z - d >= Z_PHU_TOAN_CAU; d++) {
      const tt = oToTien(o, d);
      const anh = await anhToTien(urlO(url, tt.o), signal);
      signal.throwIfAborted();
      if (anh) return { loai: 'phong-to', data: catPhongTo(anh, tt), doSau: d };
    }
    // Lùi tới vùng Esri phủ toàn cầu mà vẫn không có ảnh → dịch vụ/URL hỏng chứ không phải thiếu vùng phủ.
    if (!signal.aborted) {
      const loi = new LoiOVeTinh(`Không có ô ảnh vệ tinh từ z${o.z} tới z${Math.min(o.z, Z_PHU_TOAN_CAU)}`, 404);
      tc.ghiKetQua?.(Promise.resolve(false));
      throw loi;
    }
    throw loiHuy(signal);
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
