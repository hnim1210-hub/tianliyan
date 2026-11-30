// Hàm đọc cao độ dùng chung (hợp đồng tích hợp).
// Đọc từ ô DEM gốc (mét trên mực nước biển), KHÔNG nhân độ phóng đại 3D, chạy được cả ở 2D.
// File này không phụ thuộc MapLibre để test được bằng Node (npm test).

/** Ô cao độ đã giải mã: mảng mét theo hàng (row-major), mỗi phần tử là tâm một điểm ảnh. */
export interface OCaoDo {
  width: number;
  height: number;
  data: Float32Array;
}

/** Nơi lấy ô cao độ theo z/x/y (thực tế: bộ đệm của maplibre-contour, dùng chung với lớp 3D). */
export type LayOCaoDo = (z: number, x: number, y: number) => Promise<OCaoDo>;

export interface KetQuaCaoDo {
  /** Cao độ (m), làm tròn 1 chữ số thập phân. */
  caoDo: number;
  lng: number;
  lat: number;
  /** Mức zoom của ô DEM đã dùng. */
  z: number;
}

/** Vĩ độ tối đa của lưới Web Mercator. */
export const VI_DO_TOI_DA = 85.0511287798;

/** Tọa độ ô (dạng số thực) của một điểm ở mức z: phần nguyên là số ô, phần lẻ là vị trí trong ô. */
export function toaDoO(lng: number, lat: number, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const rad = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n,
  };
}

/**
 * Nội suy song tuyến (bilinear) tại vị trí (px, py) tính theo điểm ảnh, gốc ở tâm điểm ảnh (0,0).
 * Ra ngoài mép thì kẹp vào điểm ảnh mép (sai số tối đa nửa điểm ảnh, ~10 m ở z12).
 */
export function noiSuySongTuyen(o: OCaoDo, px: number, py: number): number {
  const kep = (v: number, max: number) => Math.min(Math.max(v, 0), max);
  const x = kep(px, o.width - 1);
  const y = kep(py, o.height - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, o.width - 1);
  const y1 = Math.min(y0 + 1, o.height - 1);
  const tx = x - x0;
  const ty = y - y0;
  const g = (i: number, j: number) => o.data[j * o.width + i];
  const tren = g(x0, y0) * (1 - tx) + g(x1, y0) * tx;
  const duoi = g(x0, y1) * (1 - tx) + g(x1, y1) * tx;
  return tren * (1 - ty) + duoi * ty;
}

/** Kiểm tọa độ hợp lệ cho lưới Web Mercator. */
export function toaDoHopLe(lng: number, lat: number): boolean {
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    Math.abs(lat) <= VI_DO_TOI_DA
  );
}

/**
 * Tạo hàm đọc cao độ.
 * @param layO nơi lấy ô DEM (có bộ đệm)
 * @param maxzoom mức zoom chi tiết nhất của nguồn DEM
 * @returns hàm (lng, lat) → cao độ; null khi tọa độ ngoài lưới hoặc không có dữ liệu.
 */
export function taoBoDocCaoDo(layO: LayOCaoDo, maxzoom: number) {
  return async function docCaoDo(lng: number, lat: number): Promise<KetQuaCaoDo | null> {
    if (!toaDoHopLe(lng, lat)) return null;
    const z = maxzoom;
    const n = 2 ** z;
    const t = toaDoO(lng, lat, z);
    const x = Math.min(Math.floor(t.x), n - 1);
    const y = Math.min(Math.floor(t.y), n - 1);
    let o: OCaoDo;
    try {
      o = await layO(z, x, y);
    } catch {
      return null;
    }
    const px = (t.x - x) * o.width - 0.5;
    const py = (t.y - y) * o.height - 0.5;
    const caoDo = noiSuySongTuyen(o, px, py);
    if (!Number.isFinite(caoDo)) return null;
    return { caoDo: Math.round(caoDo * 10) / 10, lng, lat, z };
  };
}

export type DocCaoDo = ReturnType<typeof taoBoDocCaoDo>;
