// Phần thuần của ô cao độ (tách khỏi DOM/MapLibre để test được trong Node).
import type { KetQuaCaoDo } from '../cao-do/doc-cao-do.ts';

export type DocFn = (lng: number, lat: number) => Promise<KetQuaCaoDo | null>;

/** Chữ hiện ra cho người dùng: `3.109,5 m` hoặc "Không có dữ liệu cao độ". */
export function dinhDangCaoDo(kq: KetQuaCaoDo | null): string {
  if (!kq || !Number.isFinite(kq.caoDo)) return 'Không có dữ liệu cao độ';
  return `${kq.caoDo.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`;
}

/**
 * Bộ đọc "bản mới nhất thắng": rê chuột nhanh thì chỉ đọc điểm cuối, không dồn ứ;
 * kết quả về muộn của điểm cũ bị bỏ.
 */
export function taoBoDocMoiNhat(doc: DocFn, hienKetQua: (kq: KetQuaCaoDo | null, lng: number, lat: number) => void) {
  let dangDoc = false;
  let cho: { lng: number; lat: number } | null = null;
  async function chay(): Promise<void> {
    if (dangDoc) return;
    dangDoc = true;
    try {
      while (cho) {
        const { lng, lat } = cho;
        cho = null;
        let kq: KetQuaCaoDo | null = null;
        try {
          kq = await doc(lng, lat);
        } catch {
          kq = null;
        }
        if (!cho) hienKetQua(kq, lng, lat); // có điểm mới hơn đang chờ thì bỏ kết quả cũ
      }
    } finally {
      dangDoc = false;
    }
  }
  return (lng: number, lat: number): Promise<void> => {
    cho = { lng, lat };
    return chay();
  };
}
