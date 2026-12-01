// Chữ và hằng số thuần của nút định vị (tách khỏi MapLibre để test trong Node).

import { soNguyenNhomNghin } from './dinh-dang.ts';

/** Chờ định vị tối đa bấy nhiêu mili giây. */
export const HAN_GIO_DINH_VI_MS = 15_000;
/** Sai số lớn hơn mức này (mét) thì cảnh báo "có thể chỉ có WiFi/mạng di động". */
export const NGUONG_SAI_SO_CAO_M = 100;
export const NHAN_DINH_VI = 'Cao độ tại vị trí của tôi';
export const TEN_NUT_DINH_VI = 'Vị trí của tôi';
export const CHU_KHONG_HO_TRO_DINH_VI =
  'Thiết bị hoặc trình duyệt này không hỗ trợ định vị. Hãy thử trình duyệt khác (Chrome, Safari…) hoặc nhập tọa độ vào ô tìm kiếm.';
export const CHU_DANG_DINH_VI = 'Đang định vị…';

/** Thông báo lỗi định vị bằng tiếng Việt, theo mã lỗi của trình duyệt (1 từ chối, 2 không có vị trí, 3 hết giờ). */
export function chuLoiDinhVi(ma: number | undefined): string {
  switch (ma) {
    case 1:
      return 'Bạn đã từ chối quyền vị trí. Hãy cho phép trang này dùng vị trí (biểu tượng ổ khoá cạnh địa chỉ hoặc Cài đặt trình duyệt) rồi bấm lại nút.';
    case 2:
      return 'Không xác định được vị trí: thiết bị không có tín hiệu GPS hoặc mạng định vị. Ra nơi thoáng hơn, bật định vị (GPS) của thiết bị rồi thử lại.';
    case 3:
      return `Hết thời gian chờ định vị (${HAN_GIO_DINH_VI_MS / 1000} giây). Ra nơi thoáng hơn hoặc bật định vị (GPS) rồi thử lại.`;
    default:
      return 'Định vị gặp lỗi không rõ. Thử lại sau.';
  }
}

/** Dòng ghi chú độ chính xác: luôn có số mét sai số; sai số lớn thì giải thích. */
export function chuSaiSo(saiSoM: number): string {
  const m = Math.round(saiSoM);
  const so = soNguyenNhomNghin(m);
  return saiSoM > NGUONG_SAI_SO_CAO_M
    ? `Sai số định vị ±${so} m (cao): có thể thiết bị chỉ định vị bằng WiFi/mạng di động, không có GPS. Vị trí và cao độ chỉ mang tính tham khảo.`
    : `Sai số định vị ±${so} m.`;
}
