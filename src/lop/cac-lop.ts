// Định nghĩa nguồn + lớp thử tối thiểu (P3 hoàn thiện): đổ bóng, nước, đồng mức.
// Màu lấy từ token (token.css), id lấy từ cau-hinh/nguon.ts.
import type { LayerSpecification, SourceSpecification } from 'maplibre-gl';
import { DEM, ID_NGUON, OSM } from '../cau-hinh/nguon.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';

/** Khoảng cao đều [đường con, đường cái] theo zoom; đường cái = 5 × đường con (GOAL B5). */
export const NGUONG_DONG_MUC: Record<number, [number, number]> = {
  9: [100, 500],
  11: [50, 250],
  12: [20, 100],
  13: [10, 50],
  14: [5, 25],
};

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
    [ID_NGUON.dongMuc]: {
      type: 'vector',
      tiles: [
        nguonDem.contourProtocolUrl({
          thresholds: NGUONG_DONG_MUC,
          contourLayer: 'dong-muc',
          elevationKey: 'ele',
          levelKey: 'level',
          overzoom: 1,
        }),
      ],
      maxzoom: 15,
      attribution: DEM.ghiNguon,
    },
    [ID_NGUON.osm]: { type: 'vector', url: OSM.tilejson, attribution: OSM.ghiNguon },
  };
}

/** Các lớp theo đúng THU_TU_LOP (trừ lớp ve-tinh được chèn riêng). */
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
        'hillshade-exaggeration': 0.45,
      },
    },
    {
      id: 'nuoc-vung',
      type: 'fill',
      source: ID_NGUON.osm,
      'source-layer': 'water',
      paint: { 'fill-color': docToken('--ban-do-nuoc-vung'), 'fill-opacity': 0.85 },
    },
    {
      id: 'nuoc-duong',
      type: 'line',
      source: ID_NGUON.osm,
      'source-layer': 'waterway',
      paint: {
        'line-color': docToken('--ban-do-nuoc-duong'),
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 14, ['match', ['get', 'class'], 'river', 3, 1.5]],
      },
    },
    {
      id: 'dong-muc-duong',
      type: 'line',
      source: ID_NGUON.dongMuc,
      'source-layer': 'dong-muc',
      paint: {
        'line-color': docToken('--ban-do-dong-muc'),
        'line-opacity': 0.75,
        'line-width': ['match', ['get', 'level'], 1, 1.4, 0.6],
      },
    },
    {
      id: 'dong-muc-nhan',
      type: 'symbol',
      source: ID_NGUON.dongMuc,
      'source-layer': 'dong-muc',
      filter: ['>', ['get', 'level'], 0],
      layout: {
        'symbol-placement': 'line',
        'text-field': ['concat', ['number-format', ['get', 'ele'], {}], ' m'],
        'text-font': [OSM.font],
        'text-size': docTokenSo('--co-chu-nhan-dong-muc'),
      },
      paint: {
        'text-color': docToken('--ban-do-dong-muc'),
        'text-halo-color': docToken('--ban-do-dong-muc-nhan-vien'),
        'text-halo-width': 1.2,
      },
    },
  ];
}
