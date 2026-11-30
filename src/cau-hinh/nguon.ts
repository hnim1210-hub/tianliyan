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
    '<a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a> · Copernicus GLO-30',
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
} as const;

/** Id lớp, xếp từ dưới lên trên. Thêm lớp mới phải chèn đúng vị trí trong mảng này. */
export const THU_TU_LOP = [
  'nen',
  've-tinh',
  'do-bong',
  'duong',
  'dong-muc-duong',
  'nuoc-duong',
  'nuoc-vung',
  'duong-cau',
  'khoi-nha',
  'duong-ten',
  'dong-muc-nhan',
] as const;

export type IdLop = (typeof THU_TU_LOP)[number];
