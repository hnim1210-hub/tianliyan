// Web worker tô màu ô địa thế (độ dốc / hướng sườn): phần tính ~20–60 ms mỗi ô chạy ngoài luồng chính để kéo bản đồ không giật.
// Ví dụ đời thường: bếp sau nấu, bàn trước chỉ bưng món ra – khách (người dùng) không phải chờ đứng.
// Huỷ: luồng chính gửi { huy: id } khi MapLibre bỏ ô (kéo đi, đổi lớp). Mỗi ô tính xong worker NHƯỜNG một lượt (setTimeout 0)
// để kịp nhận tin huỷ trước khi bắt đầu ô kế → ô đã bỏ không bị tính.
import { HangDoiHuyDuoc } from './hang-doi.ts';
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
export type TinDenWorker = YeuCauToMau | { huy: number };
export type TinTuWorker = { id: number; px: Uint8ClampedArray<ArrayBuffer> } | { id: number; daHuy: true } | { id: number; loi: string };

const hangDoi = new HangDoiHuyDuoc<YeuCauToMau>();
const gui = (t: TinTuWorker, chuyen: Transferable[] = []) => (self as unknown as Worker).postMessage(t, chuyen);
let hen = 0;

function xuLy() {
  hen = 0;
  const { viec, boQua } = hangDoi.layKe();
  for (const id of boQua) gui({ id, daHuy: true });
  if (viec) {
    try {
      const px = toMau(tinhDoDocHuong({ width: viec.width, height: viec.height, data: viec.data }, viec.z, viec.y), viec.kieu, viec.mau);
      gui({ id: viec.id, px }, [px.buffer]);
    } catch (loi) {
      gui({ id: viec.id, loi: String(loi) });
    }
  }
  if (hangDoi.soViec && !hen) hen = setTimeout(xuLy, 0) as unknown as number;
}

self.onmessage = (e: MessageEvent<TinDenWorker>) => {
  if ('huy' in e.data) hangDoi.huy(e.data.huy);
  else hangDoi.them(e.data);
  if (!hen) hen = setTimeout(xuLy, 0) as unknown as number;
};
