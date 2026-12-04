// Hình học lô đất (C7) – hàm thuần, không phụ thuộc DOM/bản đồ (có test).
// Tâm lô = TRỌNG TÂM DIỆN TÍCH của đa giác trên mặt phẳng chiếu cục bộ (đẳng cự quanh lô, sai số không đáng kể với lô đất vài
// trăm mét), KHÔNG phải trung bình các góc: lô chữ L, lô có nhiều góc dồn một phía vẫn ra đúng tâm.
// Ví dụ đời thường: cắt tấm bìa đúng hình lô rồi đặt lên đầu ngón tay – điểm giữ được thăng bằng là tâm lô.

export type Goc = [number, number]; // [kinh độ, vĩ độ]

export interface LoDat {
  /** Các góc theo thứ tự vẽ. */
  goc: Goc[];
  /** Đã bấm "Xong" (lô khép kín, không thêm góc nữa). */
  dong: boolean;
}

/** Bán kính Trái Đất trung bình (m). */
const R = 6_371_008.8;
const RAD = Math.PI / 180;
/** Tối đa số góc nhận từ dữ liệu lưu (chặn dữ liệu hỏng/khổng lồ). */
export const SO_GOC_TOI_DA = 200;

/** Chiếu cục bộ quanh điểm gốc (đẳng cự theo kinh tuyến/vĩ tuyến tại vĩ độ gốc): toạ độ mét. */
function chieu(goc: Goc[]) {
  const lng0 = goc[0][0], lat0 = goc.reduce((s, g) => s + g[1], 0) / goc.length;
  const kx = R * RAD * Math.cos(lat0 * RAD), ky = R * RAD;
  // Kinh độ liền mạch qua kinh tuyến 180° (lô vắt qua đường đổi ngày).
  const lien = (lng: number) => lng0 + ((((lng - lng0 + 180) % 360) + 360) % 360) - 180;
  return {
    xy: goc.map(([lng, lat]): [number, number] => [(lien(lng) - lng0) * kx, (lat - lat0) * ky]),
    nguoc: ([x, y]: [number, number]): Goc => {
      const lng = lng0 + x / kx;
      return [((((lng + 180) % 360) + 360) % 360) - 180, lat0 + y / ky];
    },
  };
}

/** Diện tích có dấu (m², dương = ngược chiều kim đồng hồ) của đa giác trên mặt phẳng chiếu. */
function dienTichCoDau(xy: [number, number][]): number {
  let s = 0;
  for (let i = 0; i < xy.length; i++) {
    const [x1, y1] = xy[i], [x2, y2] = xy[(i + 1) % xy.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

/**
 * Tâm lô: trọng tâm diện tích đa giác (công thức shoelace). Ít hơn 3 góc, hoặc các góc thẳng hàng (diện tích ~0): trung bình
 * các góc (lô chưa thành hình – vẫn có một điểm để hiện). Không có góc → null.
 */
export function tamLo(goc: readonly Goc[]): Goc | null {
  if (!goc.length) return null;
  const { xy, nguoc } = chieu([...goc]);
  const tb = (): Goc => nguoc([xy.reduce((s, p) => s + p[0], 0) / xy.length, xy.reduce((s, p) => s + p[1], 0) / xy.length]);
  if (goc.length < 3) return tb();
  const A = dienTichCoDau(xy);
  // Ngưỡng tương đối theo bao: tránh chia cho số gần 0 khi các góc gần thẳng hàng.
  const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
  const bao = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  if (Math.abs(A) < 1e-9 * Math.max(bao, 1)) return tb();
  let cx = 0, cy = 0;
  for (let i = 0; i < xy.length; i++) {
    const [x1, y1] = xy[i], [x2, y2] = xy[(i + 1) % xy.length];
    const k = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * k;
    cy += (y1 + y2) * k;
  }
  return nguoc([cx / (6 * A), cy / (6 * A)]);
}

/** Khoảng cách (m) giữa hai điểm (haversine) – dùng cho test/kiểm sai số đặt la bàn. */
export function khoangCachM(a: Goc, b: Goc): number {
  const dLat = (b[1] - a[1]) * RAD, dLng = (b[0] - a[0]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Chuẩn hoá lô đọc từ máy: sai cấu trúc → null; góc hỏng/ngoài phạm vi bị bỏ; lô "đã xong" phải có ≥ 3 góc. */
export function chuanHoaLo(tho: unknown): LoDat | null {
  if (!tho || typeof tho !== 'object' || Array.isArray(tho)) return null;
  const { goc, dong } = tho as Record<string, unknown>;
  if (!Array.isArray(goc)) return null;
  const sach = goc
    .filter((g): g is Goc => Array.isArray(g) && g.length === 2 && g.every((x) => typeof x === 'number' && Number.isFinite(x)))
    .filter(([lng, lat]) => lng >= -180 && lng <= 180 && lat >= -85 && lat <= 85)
    .slice(0, SO_GOC_TOI_DA)
    .map(([lng, lat]): Goc => [lng, lat]);
  if (!sach.length) return null;
  return { goc: sach, dong: dong === true && sach.length >= 3 };
}
