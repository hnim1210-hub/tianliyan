// Nguồn cao độ của BẢN XUẤT: Copernicus GLO-30 qua Mapterhorn, KHÔNG qua bộ chuyển FABDEM (GOAL C5 – phương án a).
// Bộ chuyển FABDEM (cao-do/chon-nguon.ts) chỉ thay `fetch` bên trong web worker của maplibre-contour. Nguồn xuất chạy trên luồng
// chính (`worker: false`) nên tải thẳng ô Mapterhorn bằng `fetch` của trang – không thể lọt sang FABDEM. Ở Việt Nam, Mapterhorn chỉ
// có nguồn Copernicus GLO-30 (đã kiểm attribution.json của Mapterhorn, ghi trong tien-do/q3-diem-va-xuat.md).
// Ví dụ đời thường: bếp riêng cho món giao khách – dùng đúng nguyên liệu có hoá đơn, không lấy chung tủ với bếp nhà.
import mlcontour from 'maplibre-contour';
import * as maplibregl from 'maplibre-gl';
import { DEM } from '../cau-hinh/nguon.ts';
import { taoBoDocCaoDo, type LayOCaoDo } from '../cao-do/doc-cao-do.ts';

type DemSource = InstanceType<typeof mlcontour.DemSource>;
let nguon: DemSource | null = null;

/** Nguồn DEM của bản xuất (tạo một lần, đăng ký giao thức `xuat-shared://`, `xuat-contour://` với MapLibre). */
export function layNguonXuat(): DemSource {
  if (!nguon) {
    nguon = new mlcontour.DemSource({
      url: DEM.url,
      encoding: DEM.encoding,
      maxzoom: DEM.maxzoom,
      id: 'xuat',
      worker: false,
      cacheSize: 120,
      timeoutMs: 20_000,
    });
    nguon.setupMaplibre(maplibregl);
  }
  return nguon;
}

/** Tiền tố giao thức (`xuat-shared`, `xuat-contour`) – cho style-xuat.ts. */
export function giaoThucXuat() {
  const n = layNguonXuat();
  return { dem: n.sharedDemProtocolId, dongMuc: n.contourProtocolId };
}

/** Đọc một ô DEM Copernicus (cùng kiểu với taoBoDocCaoDo / layMauMatCat). */
export const layOXuat: LayOCaoDo = (z, x, y) => layNguonXuat().getDemTile(z, x, y);

/** Cao độ Copernicus tại điểm (m) – cùng thuật toán với ô cao độ của app (nội suy song tuyến ô z12, không nhân phóng đại). */
export const docCaoDoXuat = taoBoDocCaoDo(layOXuat, DEM.maxzoom);
