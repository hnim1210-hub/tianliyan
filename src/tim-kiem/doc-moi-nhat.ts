// Phần thuần của ô cao độ (tách khỏi DOM/MapLibre để test được trong Node).
import type { KetQuaCaoDo } from '../cao-do/doc-cao-do.ts';
import { soNguyenNhomNghin } from './dinh-dang.ts';

/** Kết quả đọc cao độ, phân biệt rõ các lý do không có số. */
export type KetQuaDoc =
  | { kieu: 'ok'; kq: KetQuaCaoDo }
  | { kieu: 'khong-co-du-lieu' } // ô tải được nhưng điểm này không có giá trị cao độ
  | { kieu: 'loi-tai' } // không tải được ô dữ liệu (mạng, máy chủ)
  | { kieu: 'ngoai-pham-vi' }; // tọa độ ngoài lưới bản đồ

export type DocFn = (lng: number, lat: number) => Promise<KetQuaDoc>;

/** Nguồn của lần đọc: con trỏ chuột đang rê, hay điểm đã chọn (chạm / kết quả tìm kiếm). */
export type NguonDoc = 'con-tro' | 'diem-chon';

/** Cao độ hiện số mét nguyên, ngăn nghìn bằng khoảng trắng hẹp: `3 104 m` (không lẫn dấu với tọa độ). */
export function dinhDangSoCaoDo(caoDo: number): string {
  return `${soNguyenNhomNghin(caoDo)} m`;
}

/** Câu thông báo khi không có số. */
export function chuKhongCoSo(k: Exclude<KetQuaDoc['kieu'], 'ok'>): string {
  switch (k) {
    case 'loi-tai':
      return 'Không tải được dữ liệu cao độ (lỗi mạng hoặc máy chủ). Thử lại sau.';
    case 'ngoai-pham-vi':
      return 'Điểm nằm ngoài phạm vi bản đồ.';
    default:
      return 'Không có dữ liệu cao độ tại điểm này.';
  }
}

/**
 * Bộ đọc cho rê chuột/chạm: mỗi lúc chỉ đọc một điểm; trong lúc đọc, các yêu cầu mới chỉ giữ lại cái cuối.
 * Mọi lần đọc XONG đều được hiện (kèm tọa độ của chính nó), nên rê liên tục màn hình không bao giờ trống.
 * Điểm đã chọn (chạm/tìm kiếm) không bị yêu cầu rê chuột chen ngang.
 */
export const HAN_GIO_DOC_MS = 20_000;

export function taoBoDocMoiNhat(
  doc: DocFn,
  hienKetQua: (kq: KetQuaDoc, lng: number, lat: number, nguon: NguonDoc, ngCanh: number) => void,
  hanGioMs: number = HAN_GIO_DOC_MS,
) {
  let dangDoc = false;
  let cho: { lng: number; lat: number; nguon: NguonDoc; ngCanh: number } | null = null;
  async function chay(): Promise<void> {
    if (dangDoc) return;
    dangDoc = true;
    try {
      while (cho) {
        const { lng, lat, nguon, ngCanh } = cho;
        cho = null;
        let kq: KetQuaDoc;
        // Một lần đọc treo không được chặn mọi lần đọc sau: quá hạn thì coi là lỗi tải.
        let henGio: ReturnType<typeof setTimeout> | undefined;
        try {
          kq = await Promise.race([
            doc(lng, lat),
            new Promise<KetQuaDoc>((r) => (henGio = setTimeout(() => r({ kieu: 'loi-tai' }), hanGioMs))),
          ]);
        } catch {
          kq = { kieu: 'loi-tai' };
        } finally {
          clearTimeout(henGio);
        }
        hienKetQua(kq, lng, lat, nguon, ngCanh);
      }
    } finally {
      dangDoc = false;
    }
  }
  // `ngCanh`: số thứ tự "phiên" do nơi gọi đặt (đổi mỗi khi chọn/xoá/đóng) để bỏ kết quả về muộn của phiên cũ.
  return (lng: number, lat: number, nguon: NguonDoc, ngCanh = 0): Promise<void> => {
    if (cho?.nguon === 'diem-chon' && nguon === 'con-tro') return Promise.resolve();
    cho = { lng, lat, nguon, ngCanh };
    return chay();
  };
}
