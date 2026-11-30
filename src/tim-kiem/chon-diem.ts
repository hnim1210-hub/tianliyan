// Chọn điểm đo khi chạm ở 3D nghiêng + phóng đại cao (thuần tính toán, test trong Node).
//
// Vấn đề 1 – đường viền núi: ngón tay to hơn một điểm ảnh. Chạm sát mép đỉnh trên nền trời thì chỉ lệch vài điểm ảnh là
// tia nhìn lướt qua đỉnh và rơi xuống mặt đất cách xa phía sau (đo được ~7 km). Số đo "đúng với điểm ảnh bị chạm" nhưng
// sai với ý người chạm. Cách xử lý: dò các vòng điểm quanh ngón tay; nếu điểm chạm chính rơi xa phía sau một vật CAO
// HƠN che phía trước (đỉnh/sườn núi) thì lấy điểm của vật che sát ngón tay nhất và báo rõ.
//
// Vấn đề 2 – đất phẳng sát chân trời (nghiêng rất lớn): mỗi điểm ảnh phủ hàng km mặt đất, điểm chạm lệch xa khỏi vị trí
// ngón tay nhưng KHÔNG có vật che nào. Không dời điểm (không có gì để "chọn gần hơn"); đọc đúng điểm tia nhìn chạm và
// báo "nghiêng quá nhiều" để người dùng giảm góc nghiêng.
//
// Ví dụ đời thường: chỉ tay vào ngọn núi xa ngoài cửa sổ, lệch một chút là chỉ trúng bầu trời hay dãy núi sau lưng nó;
// ai cũng hiểu bạn muốn chỉ ngọn núi gần hơn. Còn chỉ vào đường chân trời trên cánh đồng thì một sợi tóc cũng là cả chục
// cây số – lúc đó phải nói thẳng "chỉ như vậy không chính xác được".

export interface Diem {
  lng: number;
  lat: number;
}

/** Khoảng cách gần đúng (mét) giữa hai điểm (đủ chính xác cho khoảng cách vài chục km). */
export function khoangCachM(a: Diem, b: Diem): number {
  const kinhTuyen = Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  const dx = (a.lng - b.lng) * 111_320 * kinhTuyen;
  const dy = (a.lat - b.lat) * 110_540;
  return Math.hypot(dx, dy);
}

/** Điểm không hữu hạn thì coi như không có. */
const hopLe = (d: Diem | null | undefined): d is Diem => !!d && Number.isFinite(d.lng) && Number.isFinite(d.lat);

/** Điểm dò quanh ngón tay, `banKinh` là khoảng cách (điểm ảnh) từ chỗ chạm. */
export interface DiemDo extends Diem {
  banKinh: number;
}

/** Vật che phía trước phải cao hơn điểm phía sau ít nhất bấy nhiêu mét (cao độ như đang hiển thị) mới tính là "đường viền núi". */
export const CHE_TOI_THIEU_M = 25;
/** Điểm được chọn lệch điểm chạm chính dưới mức này (mét) thì coi như cùng một chỗ, không cần báo. */
export const BO_QUA_LECH_M = 100;
/** Từ góc nghiêng này (độ) trở lên mới báo "nghiêng quá nhiều" khi điểm chạm lệch xa mà không có vật che. */
export const NGHIENG_BAO_QUA_NHIEU_DO = 70;

/** 'ro': điểm chạm chính đúng; 'chan-troi': đã dời sang sườn núi che phía trước; 'xien': nghiêng quá nhiều, điểm có thể lệch xa. */
export type KieuChon = 'ro' | 'chan-troi' | 'xien';

export interface KetQuaChon {
  diem: Diem;
  kieu: KieuChon;
}

export interface TuyChonChon {
  /** Hướng nhìn của camera (độ, 0 = Bắc, 90 = Đông; chính là `bearing`). Điểm càng ít "đi xa" theo hướng này càng gần camera. */
  huongNhinDo: number;
  /** Độ lệch tối đa (m) coi là "cùng một chỗ". */
  nguongM: number;
  /** Cao độ (m, như đang hiển thị) tại một điểm; null nếu chưa biết (ô địa hình chưa tải). */
  cao?: (d: Diem) => number | null | undefined;
  /** Góc nghiêng bản đồ (độ). */
  nghiengDo?: number;
  /** Điểm chạm chính cách tâm bản đồ xa bất thường (sát chân trời / ngoài tầm nhìn hợp lý). */
  xaBatThuong?: boolean;
}

/**
 * @param trungTam điểm ngay dưới ngón tay (tia nhìn qua điểm ảnh chạm)
 * @param vong các điểm dò quanh ngón tay (nhiều bán kính, tới nửa vùng chạm)
 */
export function chonDiemCham(trungTam: Diem, vong: DiemDo[], tc: TuyChonChon): KetQuaChon {
  const nghieng = tc.nghiengDo ?? 0;
  const baoXien = nghieng >= NGHIENG_BAO_QUA_NHIEU_DO;
  if (tc.xaBatThuong) return { diem: trungTam, kieu: 'xien' };

  const ungVien = vong.filter(hopLe);
  const r = (tc.huongNhinDo * Math.PI) / 180;
  const dong = Math.sin(r);
  const bac = Math.cos(r);
  // Quãng đường đi tới điểm đó theo hướng nhìn, tính từ điểm chạm chính (nhỏ hơn = gần camera hơn).
  const kinhTuyen = Math.cos((trungTam.lat * Math.PI) / 180);
  const xa = (d: Diem) => (d.lng - trungTam.lng) * 111_320 * kinhTuyen * dong + (d.lat - trungTam.lat) * 110_540 * bac;

  let gan: Diem = trungTam;
  let nho = 0;
  for (const v of ungVien) {
    const k = xa(v);
    if (k < nho) [gan, nho] = [v, k];
  }
  if (khoangCachM(trungTam, gan) <= tc.nguongM) return { diem: trungTam, kieu: 'ro' }; // chạm chính đã ở nhóm gần

  // Điểm chạm chính rơi xa phía sau. Có vật CAO HƠN che ngay phía trước không?
  const caoSau = tc.cao?.(trungTam);
  const caoGan = tc.cao?.(gan);
  const coVatChe = Number.isFinite(caoSau) && Number.isFinite(caoGan) && (caoGan as number) - (caoSau as number) >= CHE_TOI_THIEU_M;
  if (!coVatChe) return { diem: trungTam, kieu: baoXien ? 'xien' : 'ro' }; // đất phẳng/sườn thoải: không có gì để "chọn gần hơn"

  // Trong nhóm gần chọn điểm sát ngón tay nhất.
  let tot: Diem = gan;
  let banKinhTot = Infinity;
  for (const v of ungVien) {
    if (khoangCachM(v, gan) <= tc.nguongM && v.banKinh < banKinhTot) [tot, banKinhTot] = [v, v.banKinh];
  }
  if (khoangCachM(trungTam, tot) < BO_QUA_LECH_M) return { diem: trungTam, kieu: 'ro' }; // gần như cùng chỗ
  return { diem: tot, kieu: 'chan-troi' };
}
