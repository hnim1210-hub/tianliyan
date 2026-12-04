// Trạng thái giao diện dùng chung (hợp đồng tích hợp).
// Một kho duy nhất; mọi mảng đọc bằng layTrangThai(), đổi bằng datTrangThai(), nghe bằng theoDoi().
// Ví dụ đời thường: bảng trắng chung của cả nhóm – ai sửa thì cả nhóm thấy ngay.
import type { LoDat } from '../lo-dat/hinh-lo.ts';

export type CheDo = '2d' | '3d';
export type NguonVeTinh = 'esri' | 'eox';
/** Giao diện sáng/tối do người dùng chọn; 'tu-dong' = theo cài đặt máy (thêm bởi P2). */
export type CheDoMau = 'tu-dong' | 'sang' | 'toi';
/** Khoảng cao đều đồng mức (m) do người dùng chọn, hoặc tự động theo zoom. */
export type KhoangDongMuc = 'tu-dong' | 5 | 10 | 20 | 50;
/** Lớp tô màu địa thế (Q2, C3): một lúc chỉ một kiểu. */
export type DiaThe = 'tat' | 'do-doc' | 'huong-suon';
/** Chạm/nhấp bản đồ đang phục vụ công cụ nào (Q2): 'cao-do' = đo cao độ tại điểm (P4), 'mat-cat' = chọn điểm A, B. */
export type CongCuCham = 'cao-do' | 'mat-cat' | 'lo-dat';

export interface TrangThai {
  cheDo: CheDo;
  /** Độ phóng đại chiều cao 1–3 (chỉ ảnh hưởng hình 3D, không ảnh hưởng số cao độ). */
  phongDai: number;
  doBong: boolean;
  dongMuc: boolean;
  nuoc: boolean;
  veTinh: boolean;
  /** Khoảng cao đều đồng mức (P3). Đường cái luôn = 5 × khoảng này. */
  khoangDongMuc: KhoangDongMuc;
  /** Lớp đường giao thông (P3). */
  duong: boolean;
  /** Lớp khối nhà 3D (P3): chỉ hiện ở chế độ 3D và zoom ≥ 15. */
  khoiNha: boolean;
  /** Nguồn ảnh vệ tinh đang dùng thật (esri, hoặc eox khi Esri lỗi/hết hạn mức). */
  nguonVeTinh: NguonVeTinh;
  /** Thông báo ngắn cho người dùng (null = không có). */
  thongBao: string | null;
  /** Giao diện sáng/tối (P2, N1). */
  cheDoMau: CheDoMau;
  /** Lớp độ dốc / hướng sườn (Q2). */
  diaThe: DiaThe;
  /** Công cụ đang nhận cú chạm bản đồ (Q2). */
  congCuCham: CongCuCham;
  /** Độ rõ (opacity, %) của MẶT la bàn – vòng, vạch, chữ sơn; 20–100, bước 5 (Q1). Tia, tâm, tay nắm, ô sơn tô sáng luôn rõ. */
  doMoLaBan: number;
  /** Lô đất người dùng vẽ (C7): các góc + đã xong chưa; null = chưa có lô. */
  loDat: LoDat | null;
}

/** Giới hạn độ mờ la bàn (%): dưới 20 % mặt la bàn gần như biến mất. */
export const DO_MO_LA_BAN = { min: 20, max: 100, buoc: 5 } as const;
/** Chuẩn hoá độ mờ la bàn: kẹp 20–100, làm tròn theo bước 5 (hàm thuần, có test). Không phải số → null. */
export function chuanHoaDoMo(v: unknown): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const { min, max, buoc } = DO_MO_LA_BAN;
  return Math.min(max, Math.max(min, Math.round(v / buoc) * buoc));
}

export const TRANG_THAI_DAU: TrangThai = {
  cheDo: '3d',
  phongDai: 1.5,
  doBong: true,
  dongMuc: true,
  nuoc: true,
  veTinh: false,
  khoangDongMuc: 'tu-dong',
  duong: true,
  khoiNha: true,
  nguonVeTinh: 'esri',
  thongBao: null,
  cheDoMau: 'tu-dong',
  diaThe: 'tat',
  congCuCham: 'cao-do',
  doMoLaBan: 100,
  loDat: null,
};

type NguoiNghe = (moi: TrangThai, cu: TrangThai) => void;

let hienTai: TrangThai = { ...TRANG_THAI_DAU };
const dsNghe = new Set<NguoiNghe>();

export function layTrangThai(): Readonly<TrangThai> {
  return hienTai;
}

export function datTrangThai(thayDoi: Partial<TrangThai>): void {
  const cu = hienTai;
  const moi = { ...cu, ...thayDoi };
  if ((Object.keys(thayDoi) as (keyof TrangThai)[]).every((k) => cu[k] === moi[k])) return;
  hienTai = moi;
  for (const f of dsNghe) f(moi, cu);
}

/** Đăng ký nghe thay đổi; trả về hàm huỷ đăng ký. */
export function theoDoi(f: NguoiNghe): () => void {
  dsNghe.add(f);
  return () => dsNghe.delete(f);
}

/** Chỉ dùng trong test. */
export function datLaiTrangThai(): void {
  hienTai = { ...TRANG_THAI_DAU };
  dsNghe.clear();
}
