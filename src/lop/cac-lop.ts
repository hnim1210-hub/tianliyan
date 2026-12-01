// Định nghĩa nguồn + lớp: đổ bóng, đường giao thông, nước (phân loại), đồng mức, khối nhà 3D.
// Màu, độ rộng nét, độ mờ lấy từ token (token.css); id lấy từ cau-hinh/nguon.ts.
import type {
  AllPaintProperties,
  ExpressionSpecification,
  LayerSpecification,
  SourceSpecification,
  VectorSourceSpecification,
} from 'maplibre-gl';
import { DEM, ID_NGUON, OSM, type IdLop } from '../cau-hinh/nguon.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import type { KhoangDongMuc, TrangThai } from '../trang-thai/trang-thai.ts';
import { nguongDongMuc, type DiaHinhKhungNhin } from './nguong-dong-muc.ts';
import { bieuThucNhanMet } from './nhan-met.ts';

/** Zoom tối thiểu hiện khối nhà 3D (yêu cầu P3). */
export const ZOOM_KHOI_NHA = 15;
/**
 * Phóng đại lớn hơn mức này thì ẩn khối nhà: fill-extrusion đặt cả khối ở một cao độ, trên sườn dốc bị phóng
 * đại thì một phần nhà chìm vào sườn (giới hạn của MapLibre). Đề xuất chờ GM duyệt.
 */
export const PHONG_DAI_TOI_DA_KHOI_NHA = 1.5;

/** Khối nhà chỉ hiện ở 3D, khi bật lớp và phóng đại ≤ PHONG_DAI_TOI_DA_KHOI_NHA. */
export function hienKhoiNha(t: Pick<TrangThai, 'khoiNha' | 'cheDo' | 'phongDai'>): boolean {
  return t.khoiNha && t.cheDo === '3d' && t.phongDai <= PHONG_DAI_TOI_DA_KHOI_NHA;
}
/** Nhà thiếu chiều cao trong OSM: OpenMapTiles đã điền sẵn (theo số tầng, hoặc 5 m); đây là lưới an toàn cuối. */
const CAO_NHA_MAC_DINH_M = 6;
/** Zoom bắt đầu hiện tên đường. */
const ZOOM_TEN_DUONG = 14;

/** URL ô đồng mức (sinh trong web worker từ ô DEM dùng chung) theo khoảng cao đều đang chọn. */
export function urlDongMuc(chon: KhoangDongMuc, dh: DiaHinhKhungNhin | null): string {
  return nguonDem.contourProtocolUrl({
    thresholds: nguongDongMuc(chon, dh),
    contourLayer: 'dong-muc',
    elevationKey: 'ele',
    levelKey: 'level',
    overzoom: 1,
  });
}

/** Nguồn đồng mức: được thêm SAU khi địa hình khung nhìn đầu đã tải (xem ap-dung-lop.ts). */
export function taoNguonDongMuc(chon: KhoangDongMuc, dh: DiaHinhKhungNhin | null): VectorSourceSpecification {
  return { type: 'vector', tiles: [urlDongMuc(chon, dh)], maxzoom: 15, attribution: DEM.ghiNguon };
}

/** Nguồn có sẵn lúc mở bản đồ (đồng mức và vệ tinh được thêm sau). */
export function taoNguon(): Record<string, SourceSpecification> {
  const dem = {
    type: 'raster-dem' as const,
    tiles: [nguonDem.sharedDemProtocolUrl],
    encoding: DEM.encoding,
    tileSize: DEM.tileSize,
    maxzoom: DEM.maxzoom,
    attribution: DEM.ghiNguon,
  };
  return {
    [ID_NGUON.diaHinh]: dem,
    [ID_NGUON.doBong]: dem,
    [ID_NGUON.osm]: { type: 'vector', url: OSM.tilejson, attribution: OSM.ghiNguon },
  };
}

// --- Nước: OpenMapTiles `water.class` (ocean, river, lake, pond, dock, swimming_pool)
//     và `waterway.class` (river, stream, canal, ditch, drain); `intermittent = 1` là nước theo mùa.
const MAU_NUOC_VUNG = (): ExpressionSpecification => [
  'match',
  ['get', 'class'],
  'ocean',
  docToken('--ban-do-nuoc-bien'),
  ['river', 'dock'],
  docToken('--ban-do-nuoc-song-vung'),
  ['pond', 'swimming_pool'],
  docToken('--ban-do-nuoc-ao'),
  docToken('--ban-do-nuoc-vung'), // lake và loại khác
];
const MAU_NUOC_DUONG = (): ExpressionSpecification => [
  'match',
  ['get', 'class'],
  'river',
  docToken('--ban-do-nuoc-duong'),
  'stream',
  docToken('--ban-do-nuoc-suoi'),
  docToken('--ban-do-nuoc-kenh'), // canal, ditch, drain
];
const NET_NUOC_DUONG = (): ExpressionSpecification => {
  const theoLoai = (h: number): ExpressionSpecification => [
    'match',
    ['get', 'class'],
    'river',
    docTokenSo('--ban-do-net-song') * h,
    'stream',
    docTokenSo('--ban-do-net-suoi') * h,
    'canal',
    docTokenSo('--ban-do-net-kenh') * h,
    docTokenSo('--ban-do-net-muong') * h, // ditch, drain
  ];
  return ['interpolate', ['exponential', 1.5], ['zoom'], 8, theoLoai(0.25), 14, theoLoai(1), 18, theoLoai(3)];
};

// --- Đường giao thông: OpenMapTiles `transportation.class`. Việt Nam: cao tốc = motorway; quốc lộ
//     thường gắn trunk/primary; tỉnh lộ = secondary; còn lại là đường nhỏ.
const LOAI_DUONG = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track', 'rail'];
const theoCapDuong = (caoToc: unknown, quocLo: unknown, tinhLo: unknown, sat: unknown, nho: unknown) =>
  [
    'match',
    ['get', 'class'],
    'motorway',
    caoToc,
    ['trunk', 'primary'],
    quocLo,
    'secondary',
    tinhLo,
    'rail',
    sat,
    nho,
  ] as ExpressionSpecification;
const NET_DUONG = (): ExpressionSpecification => {
  const theoLoai = (h: number) =>
    theoCapDuong(
      docTokenSo('--ban-do-net-cao-toc') * h,
      docTokenSo('--ban-do-net-quoc-lo') * h,
      docTokenSo('--ban-do-net-tinh-lo') * h,
      docTokenSo('--ban-do-net-duong-sat') * h,
      docTokenSo('--ban-do-net-duong-nho') * h,
    );
  return ['interpolate', ['exponential', 1.5], ['zoom'], 6, theoLoai(0.15), 14, theoLoai(1), 18, theoLoai(3)];
};
/** Đường nhỏ chỉ hiện khi đủ gần (tránh rối khi nhìn rộng). */
const LOC_DUONG: ExpressionSpecification = [
  'any',
  ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
  ['all', ['==', ['get', 'class'], 'secondary'], ['>=', ['zoom'], 9]],
  ['all', ['==', ['get', 'class'], 'rail'], ['>=', ['zoom'], 10]],
  ['all', ['match', ['get', 'class'], ['tertiary', 'minor'], true, false], ['>=', ['zoom'], 12]],
  ['all', ['match', ['get', 'class'], ['service', 'track'], true, false], ['>=', ['zoom'], 14]],
];

/** Lớp đường (một phần theo `loc`): đường thường và cầu dùng chung kiểu vẽ; đoạn hầm vẽ mờ. */
function lopDuong(id: 'duong' | 'duong-cau', loc: ExpressionSpecification): LayerSpecification {
  return {
    id,
    type: 'line',
    source: ID_NGUON.osm,
    'source-layer': 'transportation',
    filter: ['all', ['in', ['get', 'class'], ['literal', LOAI_DUONG]], LOC_DUONG, loc],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': theoCapDuong(
        docToken('--ban-do-duong-cao-toc'),
        docToken('--ban-do-duong-quoc-lo'),
        docToken('--ban-do-duong-tinh-lo'),
        docToken('--ban-do-duong-sat'),
        docToken('--ban-do-duong-nho'),
      ),
      'line-width': NET_DUONG(),
      'line-opacity': [
        'case',
        ['==', ['get', 'brunnel'], 'tunnel'],
        docTokenSo('--ban-do-do-mo-ham'),
        docTokenSo('--ban-do-do-mo-duong'),
      ],
    },
  };
}

/** Các lớp có sẵn lúc mở, đúng thứ tự THU_TU_LOP (trừ ve-tinh, dong-muc-* được chèn sau). */
export function taoLop(): LayerSpecification[] {
  return [
    { id: 'nen', type: 'background', paint: { 'background-color': docToken('--ban-do-nen') } },
    {
      id: 'do-bong',
      type: 'hillshade',
      source: ID_NGUON.doBong,
      paint: {
        'hillshade-shadow-color': docToken('--ban-do-bong-toi'),
        'hillshade-highlight-color': docToken('--ban-do-bong-sang'),
        'hillshade-accent-color': docToken('--ban-do-bong-nhan'),
        'hillshade-exaggeration': docTokenSo('--ban-do-do-bong-dam'),
      },
    },
    lopDuong('duong', ['!=', ['get', 'brunnel'], 'bridge']),
    {
      id: 'nuoc-duong',
      type: 'line',
      source: ID_NGUON.osm,
      'source-layer': 'waterway',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': MAU_NUOC_DUONG(),
        'line-width': NET_NUOC_DUONG(),
        // Đoạn chảy ngầm (cống, hầm) và nước theo mùa (intermittent): mờ hơn phần nổi.
        'line-opacity': [
          'case',
          ['==', ['get', 'brunnel'], 'tunnel'],
          docTokenSo('--ban-do-do-mo-ham'),
          ['==', ['get', 'intermittent'], 1],
          docTokenSo('--ban-do-do-mo-nuoc-theo-mua'),
          1,
        ],
      },
    },
    {
      id: 'nuoc-vung',
      type: 'fill',
      source: ID_NGUON.osm,
      'source-layer': 'water',
      paint: { 'fill-color': MAU_NUOC_VUNG(), 'fill-opacity': docTokenSo('--ban-do-do-mo-nuoc-vung') },
    },
    // Cầu nằm trên nước để không bị vùng sông che mất.
    lopDuong('duong-cau', ['==', ['get', 'brunnel'], 'bridge']),
    {
      id: 'khoi-nha',
      type: 'fill-extrusion',
      source: ID_NGUON.osm,
      'source-layer': 'building',
      minzoom: ZOOM_KHOI_NHA,
      filter: ['!=', ['get', 'hide_3d'], true],
      paint: {
        'fill-extrusion-color': docToken('--ban-do-nha'),
        'fill-extrusion-opacity': docTokenSo('--ban-do-do-mo-nha'),
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], CAO_NHA_MAC_DINH_M],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      },
    },
    {
      id: 'duong-ten',
      type: 'symbol',
      source: ID_NGUON.osm,
      'source-layer': 'transportation_name',
      minzoom: ZOOM_TEN_DUONG,
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'], true, false],
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:vi'], ['get', 'name'], ['get', 'ref']],
        'text-font': [OSM.font],
        'text-size': docTokenSo('--co-chu-nhan-duong'),
        'text-pitch-alignment': 'viewport',
        'text-max-angle': docTokenSo('--ban-do-goc-cong-nhan-toi-da'),
      },
      paint: {
        'text-color': docToken('--ban-do-duong-chu'),
        'text-halo-color': docToken('--ban-do-duong-chu-vien'),
        'text-halo-width': docTokenSo('--ban-do-vien-chu'),
      },
    },
  ];
}

/** Hai lớp đồng mức (đường + nhãn), thêm sau khi địa hình đầu đã tải. */
export function taoLopDongMuc(): [LayerSpecification, LayerSpecification] {
  return [
    {
      id: 'dong-muc-duong',
      type: 'line',
      source: ID_NGUON.dongMuc,
      'source-layer': 'dong-muc',
      // Không vẽ đường ≤ 0 m: ở cửa sông, đầm, bờ biển chúng là nhiễu (mặt nước, triều) chứ không phải địa hình.
      filter: ['>', ['get', 'ele'], 0],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': docToken('--ban-do-dong-muc'),
        'line-opacity': docTokenSo('--ban-do-do-mo-dong-muc'),
        'line-width': [
          'match',
          ['get', 'level'],
          1,
          docTokenSo('--ban-do-net-dong-muc-cai'),
          docTokenSo('--ban-do-net-dong-muc-con'),
        ],
      },
    },
    {
      id: 'dong-muc-nhan',
      type: 'symbol',
      source: ID_NGUON.dongMuc,
      'source-layer': 'dong-muc',
      filter: ['all', ['>', ['get', 'level'], 0], ['>', ['get', 'ele'], 0]],
      layout: {
        'symbol-placement': 'line',
        'text-field': bieuThucNhanMet(['get', 'ele']),
        'text-font': [OSM.font],
        'text-size': docTokenSo('--co-chu-nhan-dong-muc'),
        // Ở 3D: chữ quay mặt về người xem (không bị ép dẹt theo mặt đất nghiêng), luôn xuôi chiều đọc.
        'text-pitch-alignment': 'viewport',
        'text-keep-upright': true,
        // Đo ở Fansipan nghiêng 70°, ×3: góc cong tối đa 25° chỉ đặt được 2 nhãn, 45° đặt được 26.
        'text-max-angle': docTokenSo('--ban-do-goc-cong-nhan-toi-da'),
        'symbol-spacing': docTokenSo('--ban-do-khoang-nhan-dong-muc'),
      },
      paint: {
        'text-color': docToken('--ban-do-dong-muc'),
        'text-halo-color': docToken('--ban-do-dong-muc-nhan-vien'),
        'text-halo-width': docTokenSo('--ban-do-vien-chu'),
      },
    },
  ];
}

/**
 * Thuộc tính paint đổi theo ảnh vệ tinh: bật ảnh thì làm nhạt đổ bóng; đồng mức đổi sang màu sáng.
 * Vùng nước KHÔNG làm nhạt: phải che hẳn tim sông nằm dưới (sông rộng không còn vạch giữa).
 */
export function paintTheoAnh(veTinh: boolean): [IdLop, keyof AllPaintProperties, string | number][] {
  const a = (thuong: `--${string}`, anh: `--${string}`) => (veTinh ? anh : thuong);
  return [
    ['do-bong', 'hillshade-exaggeration', docTokenSo(a('--ban-do-do-bong-dam', '--ban-do-do-bong-dam-anh'))],
    ['dong-muc-duong', 'line-color', docToken(a('--ban-do-dong-muc', '--ban-do-dong-muc-anh'))],
    ['dong-muc-duong', 'line-opacity', docTokenSo(a('--ban-do-do-mo-dong-muc', '--ban-do-do-mo-dong-muc-anh'))],
    ['dong-muc-nhan', 'text-color', docToken(a('--ban-do-dong-muc', '--ban-do-dong-muc-anh'))],
    ['khoi-nha', 'fill-extrusion-opacity', docTokenSo(a('--ban-do-do-mo-nha', '--ban-do-do-mo-nha-anh'))],
    ['dong-muc-nhan', 'text-halo-color', docToken(a('--ban-do-dong-muc-nhan-vien', '--ban-do-dong-muc-nhan-vien-anh'))],
  ];
}
