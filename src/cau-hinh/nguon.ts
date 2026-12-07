// Hợp đồng tích hợp: id nguồn dữ liệu, id lớp và thứ tự lớp.
// Mọi mảng (P2/P3/P4) dùng các hằng ở đây, không tự đặt id mới cho cùng một nguồn.
// Chi tiết: docs/hop-dong-tich-hop.md

/** Ô cao độ Mapterhorn (terrarium, nền Copernicus GLO-30). */
export const DEM = {
  url: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
  encoding: 'terrarium' as const,
  tileSize: 512,
  /** Việt Nam chỉ có tới z12 (z13 trả 404); dùng chung z12 cho cả nước. */
  maxzoom: 12,
  ghiNguon:
    '<a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a> · Copernicus&nbsp;GLO-30', // &nbsp;: không ngắt dòng giữa tên (P2)
};

/**
 * Mặt đất trần FABDEM V1-2 cho Việt Nam (+ lề 0,1°, Hoàng Sa, Trường Sa): ô terrarium cùng định dạng Mapterhorn,
 * dựng bằng scripts/fabdem/ (workflow du-lieu-fabdem.yml), lưu trên Cloudflare R2 (URL r2.dev công khai, không bí mật).
 * Ô nào có FABDEM thì app dùng FABDEM, còn lại dùng Mapterhorn (src/cao-do/chon-nguon.ts). Chi tiết: docs/mat-dat-tran.md
 */
export const FABDEM = {
  /** Thư mục phiên bản trên R2 = THU_MUC_PHIEN_BAN trong scripts/fabdem/xay_ca_nuoc.py (test kiểm khớp). */
  goc: 'https://pub-87543be5f7af48bcadf8eae3110bb974.r2.dev/fabdem-v1-2-r2',
  ghiNguon:
    '<a href="https://pub-87543be5f7af48bcadf8eae3110bb974.r2.dev/fabdem-v1-2-r2/LICENSE.txt" target="_blank" rel="noopener">FABDEM V1-2</a> (Univ. Bristol/Fathom, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>) · produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA',
};

/** Vector tile OpenStreetMap qua OpenFreeMap (lớp water, waterway, transportation, transportation_name, building). */
export const OSM = {
  tilejson: 'https://tiles.openfreemap.org/planet',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  font: 'Noto Sans Regular',
  ghiNguon:
    '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>',
};

/** Ảnh vệ tinh Esri World Imagery (có khóa): URL ô ảnh lấy từ style JSON Basemap Styles v2. */
export const ESRI = {
  styleUrl: 'https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery',
  /** Trần mức ô xin Esri (GM chốt 07/12/2026): Việt Nam chưa có z20, z19→z20 để MapLibre tự phóng to (đỡ 1 yêu cầu 404/ô).
   *  Nơi chỉ có tới z18 (Đà Lạt, Fansipan): ô z19 404 → ô tổ tiên phóng to (lop/o-ve-tinh.ts). */
  maxzoom: 19,
  ghiNguon:
    'Ảnh vệ tinh: <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics và cộng đồng GIS',
};

/** Ảnh vệ tinh dự phòng EOX Sentinel-2 cloudless 2025 (CC BY-NC-SA 4.0, dùng phi thương mại). */
export const EOX = {
  url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg',
  maxzoom: 15,
  ghiNguon:
    '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless – s2maps.eu</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2025)',
};

/** Id nguồn trong style MapLibre. */
export const ID_NGUON = {
  /** raster-dem cho địa hình 3D. */
  diaHinh: 'dem-dia-hinh',
  /** raster-dem cho đổ bóng (tách nguồn theo khuyến nghị MapLibre; cùng bộ đệm ô nên không tải lại). */
  doBong: 'dem-do-bong',
  dongMuc: 'dong-muc',
  osm: 'osm',
  veTinh: 've-tinh',
  /** GeoJSON rỗng chỉ để mang dòng ghi nguồn FABDEM; lớp của nó bật khi khung nhìn có ô FABDEM. */
  ghiNguonFabdem: 'ghi-nguon-fabdem',
  /** Raster độ dốc / hướng sườn (Q2), tính trong trình duyệt từ ô DEM chung qua giao thức riêng. */
  diaThe: 'dia-the',
  /** GeoJSON đường mặt cắt A–B (Q2). */
  matCat: 'mat-cat',
  /** GeoJSON lô đất người dùng vẽ (C7): đa giác + đường ranh. */
  loDat: 'lo-dat',
} as const;

/** Id lớp, xếp từ dưới lên trên. Thêm lớp mới phải chèn đúng vị trí trong mảng này. */
export const THU_TU_LOP = [
  'nen',
  've-tinh',
  'do-bong',
  'dia-the', // Q2: độ dốc / hướng sườn (raster tính từ ô DEM chung)
  'lo-dat-nen', // C7: nền mờ trong lô đất (dưới đường, đồng mức: vẫn đọc được đồng mức trong lô)
  'duong',
  'dong-muc-duong',
  'nuoc-duong',
  'nuoc-vung',
  'duong-cau',
  'khoi-nha',
  'duong-ten',
  'dong-muc-nhan',
  'lo-dat-vien-ngoai', // C7: viền sáng của đường ranh lô
  'lo-dat-vien', // C7: đường ranh lô (trên nhãn đồng mức, dưới mặt cắt)
  'mat-cat-vien', // Q2: viền trắng của đường mặt cắt A–B
  'mat-cat-duong', // Q2: đường mặt cắt A–B (trên nhãn đồng mức để luôn thấy)
  'ghi-nguon-fabdem',
] as const;

export type IdLop = (typeof THU_TU_LOP)[number];
