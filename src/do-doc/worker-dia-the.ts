// Web worker tô màu ô địa thế (độ dốc / hướng sườn): phần tính ~20–60 ms mỗi ô chạy ngoài luồng chính để kéo bản đồ không giật.
// Ví dụ đời thường: bếp sau nấu, bàn trước chỉ bưng món ra – khách (người dùng) không phải chờ đứng.
import { tinhDoDocHuong, toMau, type KieuDiaThe, type MauRgb } from './tinh-do-doc.ts';

export interface YeuCauToMau {
  id: number;
  kieu: KieuDiaThe;
  z: number;
  y: number;
  /** Lưới cao độ đã ghép viền 1 điểm ảnh từ ô kề (themVien): (w+2)×(h+2). */
  width: number;
  height: number;
  data: Float32Array<ArrayBuffer>;
  mau: MauRgb[];
}

self.onmessage = (e: MessageEvent<YeuCauToMau>) => {
  const { id, kieu, z, y, width, height, data, mau } = e.data;
  try {
    const px = toMau(tinhDoDocHuong({ width, height, data }, z, y), kieu, mau);
    (self as unknown as Worker).postMessage({ id, px }, [px.buffer]);
  } catch (loi) {
    (self as unknown as Worker).postMessage({ id, loi: String(loi) });
  }
};
