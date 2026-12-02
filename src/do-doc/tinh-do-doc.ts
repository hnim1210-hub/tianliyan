// Độ dốc và hướng sườn (GOAL C3) từ một ô cao độ. Hàm thuần, không phụ thuộc MapLibre/DOM → test bằng Node.
// Phương pháp Horn (1981) trên cửa sổ 3×3 (viền ô lấy từ ô kề), khoảng cách điểm ảnh tính theo vĩ độ TỪNG HÀNG (Web Mercator: càng xa xích
// đạo, một điểm ảnh càng ít mét).
// Ví dụ đời thường: đặt một tấm ván nhỏ lên từng ô đất rồi đo xem ván nghiêng bao nhiêu độ và nghiêng về hướng nào.
import type { OCaoDo } from '../cao-do/doc-cao-do.ts';

const BAN_KINH_XICH_DAO = 6_378_137;

/** Ngưỡng các bậc độ dốc (độ). Dưới bậc đầu = gần phẳng, không tô. Mỗi bậc là nửa khoảng [a, b). */
export const BAC_DO_DOC = [5, 10, 15, 20, 30, 40] as const;
/** Tên 8 hướng sườn (hướng mặt dốc nhìn ra = hướng nước chảy xuống), bắt đầu từ Bắc, theo chiều kim đồng hồ. */
export const TEN_HUONG = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'] as const;
export const TEN_HUONG_NGAN = ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB'] as const;

/** Vĩ độ (độ) tại tâm hàng điểm ảnh `j` của ô (z, y) cao `cao` điểm ảnh. */
export function viDoHang(z: number, yO: number, j: number, cao: number): number {
  const y = (yO + (j + 0.5) / cao) / 2 ** z;
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}

export interface DoDocHuong {
  /** Độ dốc (độ, 0–90) từng điểm ảnh; NaN nếu thiếu dữ liệu. */
  doDoc: Float32Array;
  /** Hướng sườn (độ, 0 = Bắc, theo chiều kim đồng hồ, hướng xuống dốc); NaN nếu thiếu dữ liệu hoặc phẳng tuyệt đối. */
  huong: Float32Array;
}

/** Lấy ô kề theo hướng (dx, dy) ∈ {-1, 0, 1}²; null = không có (ngoài lưới, lỗi tải). */
export type LayOKe = (dx: number, dy: number) => OCaoDo | null;

/**
 * Ghép viền 1 điểm ảnh quanh ô từ 8 ô kề → lưới (w+2)×(h+2), để Horn ở mép ô dùng đúng điểm ảnh của ô bên cạnh
 * (không có đường nối giả ở ranh giới ô). Thiếu ô kề thì ngoại suy tuyến tính (2·mép − trong; góc = cạnh + cạnh − mép),
 * giữ đúng mặt phẳng.
 */
export function themVien(o: OCaoDo, layKe: LayOKe): OCaoDo {
  const { width: w, height: h } = o;
  const W = w + 2;
  const H = h + 2;
  const p = new Float32Array(W * H);
  const dat = (i: number, j: number, v: number) => (p[(j + 1) * W + i + 1] = v);
  const lay = (i: number, j: number) => p[(j + 1) * W + i + 1];
  for (let j = 0; j < h; j++) p.set(o.data.subarray(j * w, j * w + w), (j + 1) * W + 1);
  const ke = (dx: number, dy: number) => {
    const k = layKe(dx, dy);
    return k && k.width === w && k.height === h ? k : null;
  };
  // Bốn cạnh
  const tren = ke(0, -1), duoi = ke(0, 1), trai = ke(-1, 0), phai = ke(1, 0);
  for (let i = 0; i < w; i++) {
    dat(i, -1, tren ? tren.data[(h - 1) * w + i] : 2 * lay(i, 0) - lay(i, Math.min(1, h - 1)));
    dat(i, h, duoi ? duoi.data[i] : 2 * lay(i, h - 1) - lay(i, Math.max(h - 2, 0)));
  }
  for (let j = 0; j < h; j++) {
    dat(-1, j, trai ? trai.data[j * w + w - 1] : 2 * lay(0, j) - lay(Math.min(1, w - 1), j));
    dat(w, j, phai ? phai.data[j * w] : 2 * lay(w - 1, j) - lay(Math.max(w - 2, 0), j));
  }
  // Bốn góc
  for (const [dx, dy, i, j, iKe, jKe] of [
    [-1, -1, -1, -1, w - 1, h - 1],
    [1, -1, w, -1, 0, h - 1],
    [-1, 1, -1, h, w - 1, 0],
    [1, 1, w, h, 0, 0],
  ] as const) {
    const k = ke(dx, dy);
    const iM = i < 0 ? 0 : w - 1; // điểm ảnh mép ở góc này
    const jM = j < 0 ? 0 : h - 1;
    dat(i, j, k ? k.data[jKe * w + iKe] : lay(i, jM) + lay(iM, j) - lay(iM, jM));
  }
  return { width: W, height: H, data: p };
}

/**
 * Tính độ dốc + hướng sườn cho ô DEM ở (z, yO) (yO = số hàng ô, cần để biết vĩ độ).
 * @param luoi ô đã ghép viền (`themVien`): (w+2)×(h+2); kết quả là w×h điểm ảnh bên trong.
 */
export function tinhDoDocHuong(luoi: OCaoDo, z: number, yO: number): DoDocHuong {
  const W = luoi.width;
  const data = luoi.data;
  const w = W - 2;
  const h = luoi.height - 2;
  const doDoc = new Float32Array(w * h);
  const huong = new Float32Array(w * h);
  const chuVi = 2 * Math.PI * BAN_KINH_XICH_DAO;
  for (let j = 0; j < h; j++) {
    const m = (chuVi * Math.cos((viDoHang(z, yO, j, h) * Math.PI) / 180)) / (w * 2 ** z);
    const tren = j * W; // hàng phía bắc trong lưới có viền
    const giua = tren + W;
    const duoi = giua + W;
    const chia = 8 * m; // Horn: trọng số 1-2-1, nhịp 2 điểm ảnh
    for (let i = 0; i < w; i++) {
      const idx = j * w + i;
      const a = data[tren + i], b = data[tren + i + 1], c = data[tren + i + 2];
      const d = data[giua + i], e = data[giua + i + 1], f = data[giua + i + 2];
      const g = data[duoi + i], hh = data[duoi + i + 1], k = data[duoi + i + 2];
      const dzDong = (c + 2 * f + k - (a + 2 * d + g)) / chia;
      const dzBac = (a + 2 * b + c - (g + 2 * hh + k)) / chia; // hàng trên là phía bắc
      if (!Number.isFinite(dzDong) || !Number.isFinite(dzBac) || !Number.isFinite(e)) {
        doDoc[idx] = Number.NaN;
        huong[idx] = Number.NaN;
        continue;
      }
      doDoc[idx] = (Math.atan(Math.sqrt(dzDong * dzDong + dzBac * dzBac)) * 180) / Math.PI; // sqrt nhanh hơn hypot nhiều lần
      // Hướng xuống dốc = ngược gradient; góc phương vị tính từ Bắc theo chiều kim đồng hồ.
      huong[idx] =
        dzDong === 0 && dzBac === 0 ? Number.NaN : ((Math.atan2(-dzDong, -dzBac) * 180) / Math.PI + 360) % 360;
    }
  }
  return { doDoc, huong };
}

/** Bậc độ dốc: -1 = dưới bậc đầu (không tô) hoặc thiếu dữ liệu; 0…5 theo BAC_DO_DOC (nửa khoảng [a, b)). */
export function bacDoDoc(doDoc: number): number {
  return doDoc >= 0 && doDoc <= 90 ? BANG_BAC[Math.floor(doDoc)] : -1;
}

/** Tra bậc theo phần nguyên của độ (ngưỡng đều là số nguyên nên floor giữ đúng nửa khoảng [a, b)) – nhanh khi tô 262 nghìn điểm ảnh/ô. */
const BANG_BAC = Int8Array.from({ length: 91 }, (_, d) => bacDoDocCham(d));

function bacDoDocCham(doDoc: number): number {
  if (!(doDoc >= BAC_DO_DOC[0])) return -1;
  let k = 0;
  while (k + 1 < BAC_DO_DOC.length && doDoc >= BAC_DO_DOC[k + 1]) k++;
  return k;
}

/** Hướng 8 phương: 0 = Bắc [337,5°; 22,5°), 1 = Đông Bắc [22,5°; 67,5°)… 7 = Tây Bắc; -1 nếu không xác định. */
export function huong8(goc: number): number {
  if (!(goc >= 0 && goc < 360)) {
    if (!Number.isFinite(goc)) return -1;
    goc = ((goc % 360) + 360) % 360;
  }
  return Math.floor((goc + 22.5) / 45) & 7;
}

export type KieuDiaThe = 'do-doc' | 'huong-suon';
export type MauRgb = readonly [number, number, number];

/**
 * Tô màu ô: RGBA cho từng điểm ảnh. Độ dốc dùng `mau[bac]`; hướng sườn dùng `mau[huong8]`, chỉ tô chỗ dốc ≥ bậc đầu
 * (chỗ gần phẳng không có hướng rõ ràng). Chỗ không tô = trong suốt.
 */
export function toMau(dh: DoDocHuong, kieu: KieuDiaThe, mau: readonly MauRgb[]): Uint8ClampedArray<ArrayBuffer> {
  const n = dh.doDoc.length;
  const kq = new Uint8ClampedArray(new ArrayBuffer(n * 4));
  for (let p = 0; p < n; p++) {
    const bac = bacDoDoc(dh.doDoc[p]);
    if (bac < 0) continue;
    const lop = kieu === 'do-doc' ? bac : huong8(dh.huong[p]);
    if (lop < 0) continue;
    const [r, g, b] = mau[lop];
    kq[p * 4] = r;
    kq[p * 4 + 1] = g;
    kq[p * 4 + 2] = b;
    kq[p * 4 + 3] = 255;
  }
  return kq;
}

/** "#rrggbb" (hoặc "#rgb") → [r, g, b]. Màu lấy từ token, nên chỉ nhận dạng hex. */
export function hexSangRgb(hex: string): MauRgb {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Màu token phải dạng hex, nhận "${hex}"`);
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => Number.parseInt(s.slice(i, i + 2), 16)) as unknown as MauRgb;
}
