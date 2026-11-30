// Một nguồn DEM duy nhất cho cả app: lớp 3D, đổ bóng, đồng mức và hàm đọc cao độ cùng dùng
// một bộ đệm ô (maplibre-contour), nên mỗi ô chỉ tải một lần.
// Ví dụ đời thường: cả nhà dùng chung một tủ lạnh, không ai phải đi chợ hai lần cho cùng món.
import mlcontour from 'maplibre-contour';
import { DEM } from '../cau-hinh/nguon.ts';
import { taoBoDocCaoDo } from './doc-cao-do.ts';

export const nguonDem = new mlcontour.DemSource({
  url: DEM.url,
  encoding: DEM.encoding,
  maxzoom: DEM.maxzoom,
  worker: true,
  cacheSize: 200,
  timeoutMs: 15_000,
});

/** Hàm đọc cao độ dùng chung: `await docCaoDo(lng, lat)` → { caoDo (m), lng, lat, z } | null. */
export const docCaoDo = taoBoDocCaoDo((z, x, y) => nguonDem.getDemTile(z, x, y), DEM.maxzoom);
