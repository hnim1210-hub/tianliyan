// Dữ liệu điểm khảo sát (GOAL C4) – hàm thuần, có test: kiểu dữ liệu, kiểm dữ liệu hỏng, tệp JSON có số phiên bản, gộp khi nhập.
// Ví dụ đời thường: sổ ghi chép thực địa – mỗi trang một điểm (tên, ghi chú, tọa độ, cao độ, hướng la bàn, lô đất, mặt cắt);
// chép sổ ra tệp để cất giữ, chép tệp vào sổ thì trang hỏng bị từ chối nguyên tệp, trang trùng thì hỏi giữ hay thay.
import type { KetQuaDoHuong } from '../la-ban/do-huong.ts';
import { DANH_SACH_SON, type TenSon } from '../la-ban/son.ts';
import { chuanHoaLo, type Goc } from '../lo-dat/hinh-lo.ts';

/** Phiên bản cấu trúc tệp/kho. Đổi cấu trúc thì tăng số này và viết bước chuyển đổi. */
export const PHIEN_BAN_DIEM = 1;
export const UNG_DUNG = 'tianliyan';
export const LOAI_TEP = 'diem-khao-sat';
/** Tối đa số điểm mặt cắt lưu kèm một điểm (khớp SO_DIEM_TOI_DA của mặt cắt). */
const SO_MAU_MAT_CAT_TOI_DA = 1000;
const DO_DAI_TEN_TOI_DA = 120;
const DO_DAI_GHI_CHU_TOI_DA = 4000;

export type NguonViTri = 'la-ban' | 'tam-lo' | 'tam-ban-do';

export interface MatCatLuu {
  a: Goc;
  b: Goc;
  /** Tổng chiều dài (m). */
  tongKhoangCach: number;
  caoNhat: number | null;
  thapNhat: number | null;
  chenhCao: number | null;
  /** Chênh cao B − A (m), null khi A hoặc B không có dữ liệu. */
  chenhAB: number | null;
  /** Mẫu [khoảng cách từ A (m), cao độ (m) | null] – đủ để vẽ lại biểu đồ không cần mạng. */
  mau: [number, number | null][];
}

export interface DiemKhaoSat {
  id: string;
  ten: string;
  ghiChu: string;
  /** Ngày tạo / sửa (ISO 8601). */
  taoLuc: string;
  suaLuc: string;
  viTri: { lng: number; lat: number };
  nguonViTri: NguonViTri;
  /** Cao độ tại vị trí (m, nguồn cao độ chung của app), null khi không đọc được. */
  caoDo: number | null;
  /** Khung nhìn lúc lưu (để "Bay tới" về đúng chỗ, đúng chế độ). */
  camera: { zoom: number; bearing: number; pitch: number; cheDo: '2d' | '3d' };
  /** Kết quả la bàn lúc lưu (góc, loại bắc, độ lệch, ngày, WMM, sơn 3 vòng, sơn tọa); null = không đặt la bàn. */
  huong: KetQuaDoHuong | null;
  /** Lô đất lúc lưu (các góc + tâm); null = không có lô. */
  loDat: { goc: Goc[]; dong: boolean; tam: Goc | null } | null;
  /** Mặt cắt đang hiện lúc lưu; null = không có. */
  matCat: MatCatLuu | null;
}

export interface TepDiem {
  ungDung: typeof UNG_DUNG;
  loai: typeof LOAI_TEP;
  phienBan: number;
  xuatLuc: string;
  diem: DiemKhaoSat[];
}

// ---------------- Kiểm dữ liệu ----------------
const laSo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const laSoHoacNull = (v: unknown): v is number | null => v === null || laSo(v);
const laChuoi = (v: unknown, toiDa: number): v is string => typeof v === 'string' && v.length <= toiDa;
const laNgay = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));
const laLng = (v: unknown) => laSo(v) && v >= -180 && v <= 180;
const laLat = (v: unknown) => laSo(v) && v >= -90 && v <= 90;
const laGoc = (v: unknown): v is Goc => Array.isArray(v) && v.length === 2 && laLng(v[0]) && laLat(v[1]);
const laObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const laSon = (v: unknown): v is TenSon => (DANH_SACH_SON as readonly unknown[]).includes(v);
const laBaVong = (v: unknown) => laObj(v) && laSon(v.dia) && laSon(v.nhan) && laSon(v.thien);
const laGoc360 = (v: unknown) => laSo(v) && v >= 0 && v < 360;

function kiemHuong(h: unknown): KetQuaDoHuong | null | undefined {
  if (h === null) return null;
  if (!laObj(h) || !laObj(h.tam) || !laLng(h.tam.lng) || !laLat(h.tam.lat)) return undefined;
  if (!laGoc360(h.goc) || !laGoc360(h.gocBacThat) || !laGoc360(h.gocBacTu) || !laSo(h.doLech) || Math.abs(h.doLech) > 180) return undefined;
  if (h.loaiBac !== 'tu' && h.loaiBac !== 'that') return undefined;
  if (!laChuoi(h.gocHienThi, 20) || !laNgay(h.ngay) || !laChuoi(h.phienBanWmm, 20) || typeof h.ngoaiHanWmm !== 'boolean') return undefined;
  if (!laBaVong(h.son) || !laBaVong(h.sonToa)) return undefined;
  return h as unknown as KetQuaDoHuong;
}

function kiemLo(l: unknown): DiemKhaoSat['loDat'] | undefined {
  if (l === null) return null;
  if (!laObj(l)) return undefined;
  const lo = chuanHoaLo(l); // dùng lại bộ lọc của module lô đất
  if (!lo || lo.goc.length !== (Array.isArray(l.goc) ? l.goc.length : -1)) return undefined;
  if (l.tam !== null && !laGoc(l.tam)) return undefined;
  return { goc: lo.goc, dong: lo.dong, tam: (l.tam as Goc | null) ?? null };
}

function kiemMatCat(m: unknown): MatCatLuu | null | undefined {
  if (m === null) return null;
  if (!laObj(m) || !laGoc(m.a) || !laGoc(m.b) || !laSo(m.tongKhoangCach) || m.tongKhoangCach < 0) return undefined;
  if (!laSoHoacNull(m.caoNhat) || !laSoHoacNull(m.thapNhat) || !laSoHoacNull(m.chenhCao) || !laSoHoacNull(m.chenhAB)) return undefined;
  if (!Array.isArray(m.mau) || m.mau.length > SO_MAU_MAT_CAT_TOI_DA) return undefined;
  if (!m.mau.every((p) => Array.isArray(p) && p.length === 2 && laSo(p[0]) && laSoHoacNull(p[1]))) return undefined;
  return m as unknown as MatCatLuu;
}

/**
 * Kiểm một điểm đọc từ kho/tệp. Hợp lệ → điểm đã chuẩn hoá; hỏng → chuỗi mô tả lỗi (tiếng Việt, để báo người dùng).
 */
export function kiemDiem(tho: unknown): DiemKhaoSat | string {
  if (!laObj(tho)) return 'không phải đối tượng điểm';
  const d = tho;
  if (!laChuoi(d.id, 80) || !d.id) return 'thiếu mã điểm (id)';
  if (!laChuoi(d.ten, DO_DAI_TEN_TOI_DA) || !d.ten.trim()) return 'tên rỗng hoặc quá dài';
  if (!laChuoi(d.ghiChu, DO_DAI_GHI_CHU_TOI_DA)) return 'ghi chú hỏng hoặc quá dài';
  if (!laNgay(d.taoLuc) || !laNgay(d.suaLuc)) return 'ngày tạo/sửa hỏng';
  if (!laObj(d.viTri) || !laLng(d.viTri.lng) || !laLat(d.viTri.lat)) return 'tọa độ hỏng hoặc ngoài phạm vi';
  if (d.nguonViTri !== 'la-ban' && d.nguonViTri !== 'tam-lo' && d.nguonViTri !== 'tam-ban-do') return 'nguồn vị trí hỏng';
  if (!laSoHoacNull(d.caoDo)) return 'cao độ hỏng';
  const c = d.camera;
  if (!laObj(c) || !laSo(c.zoom) || c.zoom < 0 || c.zoom > 24 || !laSo(c.bearing) || !laSo(c.pitch) || c.pitch < 0 || c.pitch > 85)
    return 'khung nhìn hỏng';
  if (c.cheDo !== '2d' && c.cheDo !== '3d') return 'chế độ 2D/3D hỏng';
  const huong = kiemHuong(d.huong);
  if (huong === undefined) return 'kết quả la bàn hỏng';
  const lo = kiemLo(d.loDat);
  if (lo === undefined) return 'lô đất hỏng';
  const mc = kiemMatCat(d.matCat);
  if (mc === undefined) return 'mặt cắt hỏng';
  return {
    id: d.id, ten: d.ten.trim(), ghiChu: d.ghiChu, taoLuc: d.taoLuc, suaLuc: d.suaLuc,
    viTri: { lng: d.viTri.lng as number, lat: d.viTri.lat as number },
    nguonViTri: d.nguonViTri, caoDo: d.caoDo,
    camera: { zoom: c.zoom, bearing: c.bearing, pitch: c.pitch, cheDo: c.cheDo },
    huong, loDat: lo, matCat: mc,
  };
}

// ---------------- Tệp JSON ----------------
export function taoTep(ds: readonly DiemKhaoSat[], luc = new Date()): TepDiem {
  return { ungDung: UNG_DUNG, loai: LOAI_TEP, phienBan: PHIEN_BAN_DIEM, xuatLuc: luc.toISOString(), diem: [...ds] };
}

/** Tên tệp sao lưu: tianliyan-diem-khao-sat-2026-12-06.json */
export const tenTepSaoLuu = (luc = new Date()) => `tianliyan-diem-khao-sat-${luc.toISOString().slice(0, 10)}.json`;

export type KetQuaDocTep = { ok: true; diem: DiemKhaoSat[] } | { ok: false; loi: string };

/**
 * Đọc tệp JSON điểm khảo sát. "Tất cả hoặc không": chỉ cần một điểm hỏng là từ chối cả tệp (báo rõ điểm nào, lỗi gì) –
 * dữ liệu đang có không bị đụng tới.
 */
export function docTep(chuoi: string): KetQuaDocTep {
  let tho: unknown;
  try {
    tho = JSON.parse(chuoi);
  } catch {
    return { ok: false, loi: 'Tệp không phải JSON hợp lệ (có thể bị hỏng hoặc không phải tệp sao lưu).' };
  }
  if (!laObj(tho) || tho.ungDung !== UNG_DUNG || tho.loai !== LOAI_TEP)
    return { ok: false, loi: 'Đây không phải tệp điểm khảo sát của Tianliyan.' };
  if (!Number.isInteger(tho.phienBan) || (tho.phienBan as number) < 1)
    return { ok: false, loi: 'Tệp thiếu số phiên bản hợp lệ.' };
  if ((tho.phienBan as number) > PHIEN_BAN_DIEM)
    return { ok: false, loi: `Tệp do bản Tianliyan mới hơn tạo (phiên bản ${tho.phienBan}) – hãy tải lại trang để cập nhật app rồi nhập lại.` };
  if (!Array.isArray(tho.diem)) return { ok: false, loi: 'Tệp không có danh sách điểm.' };
  const ds: DiemKhaoSat[] = [];
  const ma = new Set<string>();
  for (let i = 0; i < tho.diem.length; i++) {
    const d = kiemDiem(tho.diem[i]);
    const ten = laObj(tho.diem[i]) && typeof (tho.diem[i] as { ten?: unknown }).ten === 'string' ? ` "${(tho.diem[i] as { ten: string }).ten.slice(0, 40)}"` : '';
    if (typeof d === 'string') return { ok: false, loi: `Điểm thứ ${i + 1}${ten} bị hỏng: ${d}. Không nhập gì cả.` };
    if (ma.has(d.id)) return { ok: false, loi: `Điểm thứ ${i + 1}${ten} trùng mã với điểm khác trong cùng tệp. Không nhập gì cả.` };
    ma.add(d.id);
    ds.push(d);
  }
  return { ok: true, diem: ds };
}

// ---------------- Nhập: phát hiện trùng, gộp ----------------
/** Hai điểm cùng tên (không phân biệt hoa thường, khoảng trắng hai đầu) và cùng tọa độ (≤ 1e-6° ≈ 0,1 m). */
const cungTenCungCho = (a: DiemKhaoSat, b: DiemKhaoSat) =>
  a.ten.trim().toLowerCase() === b.ten.trim().toLowerCase() &&
  Math.abs(a.viTri.lng - b.viTri.lng) <= 1e-6 &&
  Math.abs(a.viTri.lat - b.viTri.lat) <= 1e-6;

export interface PhanLoaiNhap {
  /** Điểm mới hoàn toàn. */
  moi: DiemKhaoSat[];
  /** Cặp trùng: [điểm đang có, điểm trong tệp] – mỗi điểm đang có nhiều nhất một cặp (dòng đầu tiên trong tệp). */
  trung: [DiemKhaoSat, DiemKhaoSat][];
  /** Dòng thừa trong tệp: trùng một điểm (đang có, hoặc mới) mà một dòng TRƯỚC trong tệp đã trùng → không nhập, báo rõ cho người dùng. */
  thua: DiemKhaoSat[];
  /**
   * Chồng chéo: dòng trùng MÃ với điểm A nhưng trùng tên + chỗ với điểm B khác (ví dụ điểm đã dời trên máy khác) → ghi đè sẽ tạo hai
   * điểm giống nhau. Vẫn xử lý theo mã, nhưng báo rõ.
   */
  chongCheo: [DiemKhaoSat, DiemKhaoSat][];
}

/**
 * Trùng = cùng mã (id), hoặc cùng tên + cùng tọa độ. Nhiều dòng trong tệp cùng trùng một điểm: chỉ dòng ĐẦU được dùng (giữ/ghi đè),
 * các dòng sau vào `thua` (không lặng lẽ lấy dòng cuối).
 */
export function phanLoaiNhap(cu: readonly DiemKhaoSat[], tep: readonly DiemKhaoSat[]): PhanLoaiNhap {
  const kq: PhanLoaiNhap = { moi: [], trung: [], thua: [], chongCheo: [] };
  const daDung = new Set<string>();
  for (const d of tep) {
    const theoMa = cu.find((x) => x.id === d.id);
    const theoCho = cu.find((x) => x.id !== d.id && cungTenCungCho(x, d));
    if (theoMa && theoCho) kq.chongCheo.push([d, theoCho]);
    const c = theoMa ?? theoCho;
    if (c) {
      if (daDung.has(c.id)) kq.thua.push(d);
      else {
        daDung.add(c.id);
        kq.trung.push([c, d]);
      }
    } else if (kq.moi.some((x) => cungTenCungCho(x, d))) kq.thua.push(d);
    else kq.moi.push(d);
  }
  return kq;
}

/** Câu báo chồng chéo (rỗng nếu không có). */
export function chuChongCheo(pl: PhanLoaiNhap): string {
  if (!pl.chongCheo.length) return '';
  const ten = pl.chongCheo.slice(0, 3).map(([d, b]) => `"${d.ten}" trùng chỗ với "${b.ten}"`).join(', ');
  return `Lưu ý: ${pl.chongCheo.length} điểm trong tệp trùng mã một điểm nhưng trùng tên + chỗ với điểm khác (${ten}) – ghi đè sẽ có hai điểm giống nhau.`;
}

/** Câu báo dòng thừa (rỗng nếu không có). */
export function chuDongThua(pl: PhanLoaiNhap): string {
  if (!pl.thua.length) return '';
  const ten = [...new Set(pl.thua.map((d) => `"${d.ten}"`))].slice(0, 3).join(', ');
  return `${pl.thua.length} dòng trong tệp lặp lại cùng một điểm (${ten}) – chỉ dòng đầu được dùng, các dòng lặp bỏ qua.`;
}

/** Gộp sau khi người dùng chọn: 'giu' = giữ bản đang có cho điểm trùng; 'ghi-de' = thay bằng bản trong tệp (giữ vị trí trong danh sách). */
export function gopNhap(cu: readonly DiemKhaoSat[], pl: PhanLoaiNhap, chon: 'giu' | 'ghi-de'): DiemKhaoSat[] {
  let ds = [...cu];
  if (chon === 'ghi-de') {
    const thay = new Map(pl.trung.map(([c, t]) => [c.id, t]));
    ds = ds.map((d) => thay.get(d.id) ?? d);
  }
  // Điểm mới mang mã trùng điểm khác sau ghi đè (hiếm) → bỏ để danh sách không có hai mã giống nhau.
  const ma = new Set(ds.map((d) => d.id));
  return [...ds, ...pl.moi.filter((d) => !ma.has(d.id))];
}

/** Mã điểm mới (ngẫu nhiên, đủ để không trùng giữa các máy). */
export function taoMaDiem(): string {
  return globalThis.crypto?.randomUUID?.() ?? `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Làm tròn số để tệp gọn (tọa độ 7 chữ số ≈ 1 cm, mét 1 chữ số). */
export const lamTron = (v: number, so: number) => Math.round(v * 10 ** so) / 10 ** so;
