// Trạng thái giao diện dùng chung (hợp đồng tích hợp).
// Một kho duy nhất; mọi mảng đọc bằng layTrangThai(), đổi bằng datTrangThai(), nghe bằng theoDoi().
// Ví dụ đời thường: bảng trắng chung của cả nhóm – ai sửa thì cả nhóm thấy ngay.

export type CheDo = '2d' | '3d';
export type NguonVeTinh = 'esri' | 'eox';
/** Giao diện sáng/tối do người dùng chọn; 'tu-dong' = theo cài đặt máy (thêm bởi P2). */
export type CheDoMau = 'tu-dong' | 'sang' | 'toi';

export interface TrangThai {
  cheDo: CheDo;
  /** Độ phóng đại chiều cao 1–3 (chỉ ảnh hưởng hình 3D, không ảnh hưởng số cao độ). */
  phongDai: number;
  doBong: boolean;
  dongMuc: boolean;
  nuoc: boolean;
  veTinh: boolean;
  /** Nguồn ảnh vệ tinh đang dùng thật (esri, hoặc eox khi Esri lỗi/hết hạn mức). */
  nguonVeTinh: NguonVeTinh;
  /** Thông báo ngắn cho người dùng (null = không có). */
  thongBao: string | null;
  /** Giao diện sáng/tối (P2, N1). */
  cheDoMau: CheDoMau;
}

export const TRANG_THAI_DAU: TrangThai = {
  cheDo: '3d',
  phongDai: 1.5,
  doBong: true,
  dongMuc: true,
  nuoc: true,
  veTinh: false,
  nguonVeTinh: 'esri',
  thongBao: null,
  cheDoMau: 'tu-dong',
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
