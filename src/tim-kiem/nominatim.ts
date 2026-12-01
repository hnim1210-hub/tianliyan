// Tìm địa điểm theo tên qua Nominatim (OpenStreetMap). Chỉ gọi khi người dùng bấm Enter/nút Tìm
// (không gợi ý khi gõ) và không quá 1 yêu cầu mỗi giây, đúng chính sách sử dụng của Nominatim.
// Ví dụ đời thường: hỏi đường ở quầy thông tin – hỏi xong mới hỏi tiếp, không dồn dập.

export interface DiaDiem {
  ten: string; // tên đầy đủ để hiện trong danh sách
  lat: number;
  lng: number;
  loai: string; // ví dụ "city", "peak"
  /** Khung bao [tây, nam, đông, bắc] nếu Nominatim trả về. */
  khungBao: [number, number, number, number] | null;
}

export class LoiTimKiem extends Error {
  ma: 'mang' | 'qua-nhieu' | 'may-chu' | 'du-lieu';
  constructor(ma: LoiTimKiem['ma'], thongBao: string) {
    super(thongBao);
    this.ma = ma;
  }
}

export const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
/** Khoảng cách tối thiểu giữa hai yêu cầu (chính sách: ≤ 1 yêu cầu/giây; dư 100 ms cho an toàn). */
export const KHOANG_CACH_TOI_THIEU_MS = 1100;
export const SO_KET_QUA_TOI_DA = 8;

export function taoUrlTimKiem(truyVan: string): string {
  const u = new URL(NOMINATIM_URL);
  u.searchParams.set('format', 'jsonv2');
  u.searchParams.set('q', truyVan);
  u.searchParams.set('limit', String(SO_KET_QUA_TOI_DA));
  u.searchParams.set('accept-language', 'vi');
  return u.toString();
}

interface MucNominatim {
  lat?: string;
  lon?: string;
  display_name?: string;
  name?: string;
  type?: string;
  boundingbox?: string[];
}

/** Đổi dữ liệu thô của Nominatim sang `DiaDiem`; bỏ mục thiếu/hỏng tọa độ. */
export function chuyenKetQua(du: unknown): DiaDiem[] {
  if (!Array.isArray(du)) throw new LoiTimKiem('du-lieu', 'Dịch vụ tìm tên trả về dữ liệu không đọc được.');
  const ra: DiaDiem[] = [];
  for (const m of du as MucNominatim[]) {
    const lat = Number(m?.lat);
    const lng = Number(m?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    let khungBao: DiaDiem['khungBao'] = null;
    if (Array.isArray(m.boundingbox) && m.boundingbox.length === 4) {
      const [nam, bac, tay, dong] = m.boundingbox.map(Number); // Nominatim: [nam, bắc, tây, đông]
      if ([nam, bac, tay, dong].every(Number.isFinite)) khungBao = [tay, nam, dong, bac];
    }
    ra.push({ ten: m.display_name || m.name || `${lat}, ${lng}`, lat, lng, loai: m.type ?? '', khungBao });
  }
  return ra;
}

/** Một yêu cầu quá thời gian này mà chưa có phản hồi thì bỏ để không chặn hàng đợi. */
export const HAN_GIO_MS = 10_000;

export interface TuyChonTimTen {
  fetchFn?: typeof fetch;
  now?: () => number;
  ngu?: (ms: number) => Promise<void>;
  hanGioMs?: number;
}

/**
 * Tạo hàm tìm theo tên. Các lần gọi được xếp hàng và cách nhau ≥ 1,1 giây.
 * Truyền `signal` để huỷ khi người dùng tìm cái mới.
 */
export function taoTimTheoTen(tuyChon: TuyChonTimTen = {}) {
  const fetchFn = tuyChon.fetchFn ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const now = tuyChon.now ?? Date.now;
  const ngu = tuyChon.ngu ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const hanGioMs = tuyChon.hanGioMs ?? HAN_GIO_MS;
  let lanCuoi = -Infinity;
  let hang: Promise<unknown> = Promise.resolve();

  async function chay(truyVan: string, signal?: AbortSignal): Promise<DiaDiem[]> {
    const cho = lanCuoi + KHOANG_CACH_TOI_THIEU_MS - now();
    if (cho > 0) await ngu(cho);
    if (signal?.aborted) throw new DOMException('Đã huỷ', 'AbortError');
    lanCuoi = now();
    // Hạn giờ gộp với tín hiệu huỷ của người dùng: yêu cầu treo không giữ hàng đợi quá hanGioMs.
    const hanGio = AbortSignal.timeout(hanGioMs);
    const tinHieu = signal ? AbortSignal.any([signal, hanGio]) : hanGio;
    let res: Response;
    try {
      res = await fetchFn(taoUrlTimKiem(truyVan), { signal: tinHieu, headers: { Accept: 'application/json' } });
    } catch (e) {
      if (signal?.aborted) throw new DOMException('Đã huỷ', 'AbortError'); // người dùng huỷ
      if (hanGio.aborted)
        throw new LoiTimKiem('mang', 'Dịch vụ tìm tên không phản hồi (quá 10 giây). Thử lại sau, hoặc nhập tọa độ để tìm.');
      throw new LoiTimKiem('mang', 'Không kết nối được dịch vụ tìm tên. Kiểm tra mạng, hoặc nhập tọa độ để tìm.');
    }
    if (res.status === 429)
      throw new LoiTimKiem('qua-nhieu', 'Dịch vụ tìm tên đang quá tải, thử lại sau ít phút. Tìm theo tọa độ vẫn dùng được.');
    if (!res.ok)
      throw new LoiTimKiem('may-chu', `Dịch vụ tìm tên đang lỗi (mã ${res.status}). Tìm theo tọa độ vẫn dùng được.`);
    let du: unknown;
    try {
      du = await res.json();
    } catch {
      if (signal?.aborted) throw new DOMException('Đã huỷ', 'AbortError');
      if (hanGio.aborted) throw new LoiTimKiem('mang', 'Dịch vụ tìm tên không phản hồi (quá 10 giây). Thử lại sau, hoặc nhập tọa độ để tìm.');
      throw new LoiTimKiem('du-lieu', 'Dịch vụ tìm tên trả về dữ liệu không đọc được.');
    }
    return chuyenKetQua(du);
  }

  return (truyVan: string, signal?: AbortSignal): Promise<DiaDiem[]> => {
    const kq = hang.then(() => chay(truyVan, signal));
    hang = kq.catch(() => undefined); // một lần lỗi không làm tắc hàng
    return kq;
  };
}

/**
 * Hàng đợi DUY NHẤT của cả ứng dụng: mọi nơi gọi Nominatim phải dùng hàm này để tổng số yêu cầu ≤ 1/giây.
 * (`taoTimTheoTen` chỉ để test, mỗi lần gọi tạo một hàng đợi riêng.)
 */
export const timTheoTen = taoTimTheoTen();
