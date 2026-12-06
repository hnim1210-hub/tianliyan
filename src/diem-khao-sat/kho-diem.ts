// Kho điểm khảo sát trên máy (localStorage) – không phụ thuộc DOM/bản đồ, có test (kho giả).
// Ghi lỗi (bộ nhớ đầy, trình duyệt chặn) thì KHÔNG đổi dữ liệu đang có và báo rõ; dữ liệu hỏng trong kho thì không xoá đè (giữ
// nguyên bản hỏng ở khóa dự phòng để còn cứu).
// Ví dụ đời thường: két sắt có sổ ghi – nhét thêm không vừa thì giữ nguyên sổ cũ, báo "két đầy", không vứt trang nào.
import { PHIEN_BAN_DIEM, kiemDiem, type DiemKhaoSat } from './du-lieu-diem.ts';

export const KHOA_KHO = 'tianliyan:diem-khao-sat:v1';
/** Bản hỏng không đọc được được chuyển sang đây (không mất hẳn). */
export const KHOA_HONG = 'tianliyan:diem-khao-sat:hong';
/** Kho trên 4 MB thì cảnh báo sớm (localStorage thường ~5 MB cho mỗi trang). */
export const NGUONG_CANH_BAO_BYTE = 4 * 1024 * 1024;

export interface DuLieuKho {
  phienBan: number;
  diem: DiemKhaoSat[];
  /** Lần cuối xuất tệp sao lưu (ISO) – null = chưa bao giờ. */
  lanSaoLuu: string | null;
  /** Có thay đổi sau lần sao lưu cuối. */
  doiSauSaoLuu: boolean;
}

export interface KhoLuu {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export const KHO_RONG: DuLieuKho = { phienBan: PHIEN_BAN_DIEM, diem: [], lanSaoLuu: null, doiSauSaoLuu: false };

export interface KetQuaDocKho {
  du: DuLieuKho;
  /** Có điểm hỏng bị bỏ / kho hỏng (để báo người dùng). */
  canhBao: string | null;
  /**
   * Khoá ghi: dữ liệu trên máy có phần không đọc được mà KHÔNG cất được bản gốc sang khóa dự phòng (hoặc bộ nhớ bị chặn) → lần lưu
   * sau sẽ ghi đè mất bản gốc. Giao diện phải chặn ghi tới khi người dùng tải bản gốc về máy (`banGoc`).
   */
  khoaGhi: boolean;
  /** Chuỗi gốc trong kho (khi có phần hỏng) – để người dùng tải về giữ. */
  banGoc: string | null;
}

/** Cất bản gốc sang khóa dự phòng (không đè bản dự phòng cũ khác nội dung). Được → true. */
function catBanGoc(kho: KhoLuu, chuoi: string): boolean {
  try {
    let khoa = KHOA_HONG;
    const cu = kho.getItem(khoa);
    if (cu !== null && cu !== chuoi) khoa = `${KHOA_HONG}:${Date.now()}`;
    kho.setItem(khoa, chuoi);
    return kho.getItem(khoa) === chuoi;
  } catch {
    return false;
  }
}

const CHU_KHOA_GHI =
  ' Chưa cất được bản gốc nên tạm KHOÁ GHI để không mất dữ liệu – hãy bấm "Tải dữ liệu gốc" để giữ bản gốc trên máy, rồi mới lưu tiếp.';

/**
 * Đọc kho. Điểm hỏng bị bỏ (báo số lượng); cả kho hỏng thì mở kho rỗng. Mọi trường hợp có phần không đọc được: cất bản gốc sang
 * KHOA_HONG trước; cất không được → khoaGhi (lần lưu sau sẽ đè mất bản gốc).
 */
export function docKho(kho: KhoLuu): KetQuaDocKho {
  let chuoi: string | null;
  try {
    chuoi = kho.getItem(KHOA_KHO);
  } catch {
    return {
      du: { ...KHO_RONG, diem: [] },
      canhBao: 'Trình duyệt chặn bộ nhớ trên máy – điểm khảo sát sẽ không được lưu.',
      khoaGhi: true,
      banGoc: null,
    };
  }
  if (chuoi === null) return { du: { ...KHO_RONG, diem: [] }, canhBao: null, khoaGhi: false, banGoc: null };
  let tho: unknown;
  try {
    tho = JSON.parse(chuoi);
  } catch {
    tho = null;
  }
  const t = tho as Partial<DuLieuKho> | null;
  if (!t || typeof t !== 'object' || !Array.isArray(t.diem) || t.phienBan !== PHIEN_BAN_DIEM) {
    // Giá trị rỗng: không có gì để mất → không khoá, chỉ báo.
    if (!chuoi.trim())
      return { du: { ...KHO_RONG, diem: [] }, canhBao: 'Kho điểm trên máy rỗng (không đọc được gì) – danh sách mở rỗng.', khoaGhi: false, banGoc: null };
    const cat = catBanGoc(kho, chuoi);
    return {
      du: { ...KHO_RONG, diem: [] },
      canhBao: 'Dữ liệu điểm khảo sát trên máy bị hỏng (hoặc do bản app khác tạo)' + (cat ? ' – đã cất bản gốc riêng, danh sách mở rỗng.' : '.' + CHU_KHOA_GHI),
      khoaGhi: !cat,
      banGoc: chuoi,
    };
  }
  const diem: DiemKhaoSat[] = [];
  let hong = 0;
  for (const d of t.diem) {
    const k = kiemDiem(d);
    if (typeof k === 'string') hong++;
    else diem.push(k);
  }
  const cat = hong ? catBanGoc(kho, chuoi) : true;
  return {
    du: {
      phienBan: PHIEN_BAN_DIEM,
      diem,
      lanSaoLuu: typeof t.lanSaoLuu === 'string' ? t.lanSaoLuu : null,
      doiSauSaoLuu: t.doiSauSaoLuu === true || hong > 0,
    },
    canhBao: hong ? `${hong} điểm trên máy bị hỏng nên không hiện` + (cat ? ' (đã cất bản gốc riêng).' : '.' + CHU_KHOA_GHI) : null,
    khoaGhi: !cat,
    banGoc: hong ? chuoi : null,
  };
}

export type KetQuaGhi = { ok: true; canhBaoDay: boolean } | { ok: false; loi: string };

/** Ghi kho. Lỗi → { ok: false } và kho cũ giữ nguyên (localStorage không ghi dở). */
export function ghiKho(kho: KhoLuu, du: DuLieuKho): KetQuaGhi {
  const chuoi = JSON.stringify(du);
  try {
    kho.setItem(KHOA_KHO, chuoi);
  } catch (e) {
    const day = e instanceof Error && /quota|exceeded|full/i.test(`${e.name} ${e.message}`);
    return {
      ok: false,
      loi: day
        ? 'Bộ nhớ trình duyệt đã đầy – chưa lưu được. Hãy "Xuất tệp" để sao lưu, rồi xoá bớt điểm cũ.'
        : 'Trình duyệt không cho lưu trên máy (chế độ riêng tư?) – chưa lưu được.',
    };
  }
  // Chuỗi JS là UTF-16: ~2 byte mỗi ký tự trong bộ nhớ của trình duyệt.
  return { ok: true, canhBaoDay: chuoi.length * 2 > NGUONG_CANH_BAO_BYTE };
}

/** Cần nhắc sao lưu: có điểm và (chưa sao lưu bao giờ, hoặc có thay đổi sau lần sao lưu cuối). */
export const canNhacSaoLuu = (du: DuLieuKho) => du.diem.length > 0 && (du.lanSaoLuu === null || du.doiSauSaoLuu);
