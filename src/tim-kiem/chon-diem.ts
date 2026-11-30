// Chọn điểm đo khi chạm ở 3D nghiêng + phóng đại cao.
// Vấn đề: ngón tay to hơn một điểm ảnh. Chạm sát đường chân núi (ngay mép đỉnh) thì chỉ lệch vài điểm ảnh
// là tia nhìn lướt qua đỉnh và rơi xuống mặt đất cách xa phía sau (thực tế đo được ~7 km). Số đo "đúng với điểm ảnh
// bị chạm" nhưng sai với ý người chạm.
// Cách xử lý: ngoài điểm chạm chính còn dò các vòng điểm quanh ngón tay. Điểm GẦN CAMERA nhất (theo hướng nhìn) là
// đỉnh/sườn che phía trước; những điểm cùng "nhóm gần" với nó (cách nhau không quá `nguongM`) là cùng một vật.
// - Điểm chạm chính thuộc nhóm gần → dùng đúng điểm chạm chính (đo chính xác như cũ, không báo gì).
// - Điểm chạm chính rơi ra xa phía sau → lấy điểm của nhóm gần nằm SÁT NGÓN TAY NHẤT, và báo rõ cho người dùng.
// Ví dụ đời thường: chỉ tay vào ngọn núi xa ngoài cửa sổ, lệch một chút là chỉ trúng bầu trời hay dãy núi sau lưng nó;
// ai cũng hiểu bạn muốn chỉ ngọn núi gần hơn.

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

/** Điểm không hữu hạn (trời/ngoài chân trời) thì coi như không có. */
const hopLe = (d: Diem | null | undefined): d is Diem => !!d && Number.isFinite(d.lng) && Number.isFinite(d.lat);

/** Điểm dò quanh ngón tay, `banKinh` là khoảng cách (điểm ảnh) từ chỗ chạm. */
export interface DiemDo extends Diem {
  banKinh: number;
}

export interface KetQuaChon {
  diem: Diem;
  /** true: ngón tay nằm sát đường chân núi, điểm chạm chính rơi ra xa nên đã lấy điểm gần hơn (cần báo người dùng). */
  moHo: boolean;
}

/**
 * @param trungTam điểm ngay dưới ngón tay (tia nhìn qua điểm ảnh chạm)
 * @param vong các điểm dò quanh ngón tay (nhiều bán kính, tới nửa vùng chạm)
 * @param huongNhinDo hướng nhìn của camera (độ, 0 = Bắc, 90 = Đông; chính là `bearing` của bản đồ). Điểm càng ít "đi xa" theo
 *   hướng này thì càng gần camera.
 * @param nguongM độ lệch tối đa (m) coi là "cùng một chỗ"
 */
export function chonDiemCham(trungTam: Diem, vong: DiemDo[], huongNhinDo: number, nguongM: number): KetQuaChon {
  const ungVien = vong.filter(hopLe);
  const r = (huongNhinDo * Math.PI) / 180;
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
  if (khoangCachM(trungTam, gan) <= nguongM) return { diem: trungTam, moHo: false }; // chạm chính đã ở nhóm gần
  // Chạm chính rơi ra xa: chọn trong nhóm gần điểm sát ngón tay nhất.
  let tot: Diem = gan;
  let banKinhTot = Infinity;
  for (const v of ungVien) {
    if (khoangCachM(v, gan) <= nguongM && v.banKinh < banKinhTot) [tot, banKinhTot] = [v, v.banKinh];
  }
  return { diem: tot, moHo: true };
}
