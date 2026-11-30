// Ghi nguồn FABDEM chỉ hiện khi khung nhìn đang dùng ô FABDEM (GOAL B10: ghi nguồn đúng theo dữ liệu đang hiện).
// Cách làm: một nguồn GeoJSON rỗng mang dòng ghi nguồn + một lớp rỗng; MapLibre chỉ ghi nguồn của nguồn có lớp
// đang bật, nên bật/tắt lớp này theo khung nhìn là đủ.
import type { Map as BanDo } from 'maplibre-gl';
import { FABDEM, ID_NGUON, type IdLop } from '../cau-hinh/nguon.ts';
import { coO, THOI_GIAN_CHUYEN, type VungPhu } from './chon-nguon.ts';

const ID_LOP: IdLop = 'ghi-nguon-fabdem';
/** Tối đa số ô xét mỗi lần (khung nhìn 3D nghiêng có thể rất rộng). */
const SO_O_TOI_DA = 2000;

/** Khung nhìn ở mức zoom `zoom` có chạm ô FABDEM nào không. */
export function khungCoFabdem(
  vp: VungPhu | null,
  zoom: number,
  khung: { w: number; s: number; e: number; n: number },
): boolean {
  if (!vp) return false;
  const z = Math.min(Math.floor(zoom), vp.maxzoom);
  if (z < vp.minzoom) return false;
  const n = 2 ** z;
  const ox = (lng: number) => Math.min(n - 1, Math.max(0, Math.floor(((lng + 180) / 360) * n)));
  const oy = (lat: number) => {
    const r = (Math.max(-85.05, Math.min(85.05, lat)) * Math.PI) / 180;
    return Math.min(n - 1, Math.max(0, Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n)));
  };
  const [x0, x1, y0, y1] = [ox(khung.w), ox(khung.e), oy(khung.n), oy(khung.s)];
  let dem = 0;
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      if (coO(vp, z, x, y)) return true;
      if (++dem > SO_O_TOI_DA) return false;
    }
  return false;
}

/** Gắn nguồn + lớp ghi nguồn FABDEM (lớp cuối cùng trong THU_TU_LOP nên thêm lên trên cùng). */
export function ganGhiNguonFabdem(map: BanDo): void {
  map.addSource(ID_NGUON.ghiNguonFabdem, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    attribution: FABDEM.ghiNguon,
  });
  map.addLayer({ id: ID_LOP, type: 'circle', source: ID_NGUON.ghiNguonFabdem, layout: { visibility: 'none' } });
  let vp: VungPhu | null = null;
  const capNhat = () => {
    const b = map.getBounds();
    const bat = khungCoFabdem(vp, map.getZoom(), { w: b.getWest(), s: b.getSouth(), e: b.getEast(), n: b.getNorth() });
    if ((map.getLayoutProperty(ID_LOP, 'visibility') === 'visible') !== bat)
      map.setLayoutProperty(ID_LOP, 'visibility', bat ? 'visible' : 'none');
  };
  map.on('moveend', capNhat);
  fetch(`${FABDEM.goc}/vung-phu.json`, { signal: AbortSignal.timeout(THOI_GIAN_CHUYEN.hanChoVungPhuMs) })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<VungPhu>;
    })
    .then((v) => {
      vp = v;
      capNhat();
    })
    .catch((e: unknown) => {
      // Không có danh mục → app dùng Mapterhorn khắp nơi, không ghi nguồn FABDEM. Thường do CORS: R2 chỉ cho
      // https://hnim1210-hub.github.io, localhost:5173 (npm run dev), localhost:4173 (npm run preview).
      console.warn(
        `[Tianliyan] Không tải được ${FABDEM.goc}/vung-phu.json (${String(e)}) → đang dùng Mapterhorn (bề mặt) ở Việt Nam. ` +
          'Nếu chạy ở cổng/tên miền khác 5173, 4173, github.io thì R2 chặn CORS.',
      );
    });
}
