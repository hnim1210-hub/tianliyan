import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { StyleSpecification } from 'maplibre-gl';
import { EOX, FABDEM } from '../cau-hinh/nguon.ts';
import { laUrlCam, taoStyleXuat, timUrlCam, type TuyChonStyleXuat } from './style-xuat.ts';
import {
  GHI_NGUON_COPERNICUS,
  chuanHoaNguonAnhEsri,
  dongGhiNguon,
  dongGiayPhep,
} from './ghi-nguon-xuat.ts';

/** Style giống style thật của app (getStyle()): DEM qua giao thức chung, đồng mức, vệ tinh, độ dốc, ghi nguồn FABDEM. */
function styleSong(veTinh: 'esri' | 'eox'): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    terrain: { source: 'dem-dia-hinh', exaggeration: 1.5 },
    sources: {
      'dem-dia-hinh': { type: 'raster-dem', tiles: ['dem-shared://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 512, maxzoom: 12 },
      'dem-do-bong': { type: 'raster-dem', tiles: ['dem-shared://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 512, maxzoom: 12 },
      'dong-muc': { type: 'vector', tiles: ['dem-contour://{z}/{x}/{y}?thresholds=12*10*50&contourLayer=dong-muc'], maxzoom: 15 },
      osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      've-tinh': {
        type: 'raster',
        tiles: [veTinh === 'esri' ? 'tly-esri://https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=k' : EOX.url],
        tileSize: 256,
      },
      'dia-the': { type: 'raster', tiles: ['tly-dia-the://do-doc/{z}/{x}/{y}'], tileSize: 256 },
      'ghi-nguon-fabdem': { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, attribution: `<a href="${FABDEM.goc}/LICENSE.txt">FABDEM</a>` },
      'lo-dat': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      'mat-cat': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'nen', type: 'background', paint: { 'background-color': 'mau-nen-gia' } },
      { id: 've-tinh', type: 'raster', source: 've-tinh', layout: { visibility: 'visible' } },
      { id: 'do-bong', type: 'hillshade', source: 'dem-do-bong' },
      { id: 'dia-the', type: 'raster', source: 'dia-the', layout: { visibility: 'visible' } },
      { id: 'dong-muc-duong', type: 'line', source: 'dong-muc', 'source-layer': 'dong-muc', paint: { 'line-color': 'mau-dong-muc-gia', 'line-opacity': 0.4 } },
      { id: 'lo-dat-vien', type: 'line', source: 'lo-dat' },
      { id: 'mat-cat-duong', type: 'line', source: 'mat-cat' },
      { id: 'ghi-nguon-fabdem', type: 'fill', source: 'ghi-nguon-fabdem' },
    ],
  } as StyleSpecification;
}

const tc = (giuVeTinh: boolean, them: Partial<TuyChonStyleXuat> = {}): TuyChonStyleXuat => ({
  giaoThucSong: { dem: 'dem-shared', dongMuc: 'dem-contour' },
  giaoThucXuat: { dem: 'xuat-shared', dongMuc: 'xuat-contour' },
  giuVeTinh,
  ...them,
});

test('style xuất: DEM + đồng mức chuyển sang nguồn xuất (Copernicus), bỏ địa hình của bản đồ thật', () => {
  const { style } = taoStyleXuat(styleSong('esri'), tc(true));
  assert.deepEqual((style.sources['dem-dia-hinh'] as { tiles: string[] }).tiles, ['xuat-shared://{z}/{x}/{y}']);
  assert.deepEqual((style.sources['dem-do-bong'] as { tiles: string[] }).tiles, ['xuat-shared://{z}/{x}/{y}']);
  assert.match((style.sources['dong-muc'] as { tiles: string[] }).tiles[0], /^xuat-contour:\/\/\{z\}\/\{x\}\/\{y\}\?thresholds=12\*10\*50/);
  assert.equal(style.terrain, undefined);
  assert.equal(JSON.stringify(style).includes('dem-shared://'), false);
  assert.equal(JSON.stringify(style).includes('dem-contour://'), false);
});

test('style xuất: không còn FABDEM, EOX, độ dốc (tính từ FABDEM) – kể cả khi đang dùng EOX', () => {
  for (const nguon of ['esri', 'eox'] as const) {
    const song = styleSong(nguon);
    assert.ok(timUrlCam(song).length > 0, 'style thật có URL cấm (điều kiện của test)');
    const { style, boQua } = taoStyleXuat(song, tc(nguon === 'esri'));
    assert.deepEqual(timUrlCam(style), [], `${nguon}: còn URL cấm`);
    assert.equal(style.sources['ghi-nguon-fabdem'], undefined);
    assert.equal(style.sources['dia-the'], undefined);
    assert.ok(!style.layers.some((l) => l.id === 'dia-the' || l.id === 'ghi-nguon-fabdem'));
    assert.ok(boQua.includes('dia-the'));
    assert.equal(boQua.includes('ve-tinh-eox'), nguon === 'eox');
    assert.equal(!!style.sources['ve-tinh'], nguon === 'esri');
  }
});

test('style xuất: bỏ ảnh vệ tinh thì trả paint thường (không còn "làm nhạt theo ảnh")', () => {
  const { style } = taoStyleXuat(styleSong('eox'), tc(false, { paintKhongAnh: [['dong-muc-duong', 'line-opacity', 0.9]] }));
  const l = style.layers.find((x) => x.id === 'dong-muc-duong') as { paint: Record<string, unknown> };
  assert.equal(l.paint['line-opacity'], 0.9);
  assert.equal(l.paint['line-color'], 'mau-dong-muc-gia');
});

test('style xuất: lớp ẩn bị bỏ thì không ghi chú "đã bỏ"', () => {
  const song = styleSong('eox');
  for (const l of song.layers) if (l.id === 've-tinh' || l.id === 'dia-the') (l as { layout: object }).layout = { visibility: 'none' };
  assert.deepEqual(taoStyleXuat(song, tc(false)).boQua, []);
});

test('style xuất: lô đất (đã khép), mặt cắt lấy dữ liệu chụp lúc xuất', () => {
  const goc: [number, number][] = [[105, 21], [105.001, 21], [105.001, 21.001]];
  const { style } = taoStyleXuat(styleSong('esri'), tc(true, {
    loDat: { goc, dong: true, tam: [105.0007, 21.0003] },
    matCat: { duong: [[105, 21], [105.01, 21.01], [105.02, 21.02]] },
  }));
  const lo = (style.sources['lo-dat'] as { data: { features: { geometry: { type: string; coordinates: unknown } }[] } }).data.features;
  assert.deepEqual(lo.map((f) => f.geometry.type), ['Polygon', 'LineString']);
  assert.equal((lo[1].geometry.coordinates as unknown[]).length, 4, 'lô đã đóng: ranh khép kín');
  const mc = (style.sources['mat-cat'] as { data: { features: unknown[] } }).data.features;
  assert.equal(mc.length, 1);
  // Lô chưa khép, chưa có tâm (tự cắt): chỉ vẽ đường ranh hở, không tô nền.
  const { style: s2 } = taoStyleXuat(styleSong('esri'), tc(true, { loDat: { goc, dong: false, tam: null } }));
  const lo2 = (s2.sources['lo-dat'] as { data: { features: { geometry: { type: string; coordinates: unknown[] } }[] } }).data.features;
  assert.deepEqual(lo2.map((f) => [f.geometry.type, f.geometry.coordinates.length]), [['LineString', 3]]);
});

test('style xuất: không có lô / mặt cắt thì nguồn rỗng (không lấy dữ liệu cũ trong style thật)', () => {
  const song = styleSong('esri');
  (song.sources['lo-dat'] as { data: unknown }).data = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [1, 2] } }] };
  const { style } = taoStyleXuat(song, tc(true));
  assert.deepEqual((style.sources['lo-dat'] as { data: { features: unknown[] } }).data.features, []);
});

test('URL cấm: FABDEM, EOX bị chặn; Mapterhorn, Esri, OpenFreeMap không', () => {
  assert.ok(laUrlCam(`${FABDEM.goc}/12/3229/1806.webp`));
  assert.ok(laUrlCam(EOX.url.replace('{z}/{y}/{x}', '12/1806/3229')));
  assert.ok(!laUrlCam('https://tiles.mapterhorn.com/12/3229/1806.webp'));
  assert.ok(!laUrlCam('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/1/2/3'));
  assert.ok(!laUrlCam('https://tiles.openfreemap.org/planet'));
});

test('ghi nguồn xuất: Copernicus đúng nguyên văn, OSM, Esri "Powered by Esri" + nguồn đọc từ dữ liệu', () => {
  assert.equal(
    GHI_NGUON_COPERNICUS,
    'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved',
  );
  const nguonAnh = chuanHoaNguonAnhEsri('Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community');
  assert.equal(nguonAnh, 'Esri, Vantor, Earthstar Geographics, and the GIS User Community');
  const d = dongGhiNguon({ osm: true, nguonAnhEsri: nguonAnh }).join('\n');
  assert.ok(d.includes(GHI_NGUON_COPERNICUS));
  assert.ok(d.includes('© OpenStreetMap contributors'));
  assert.ok(d.includes('Powered by Esri · Esri, Vantor, Earthstar Geographics, and the GIS User Community'));
  assert.ok(!/fabdem|eox|sentinel/i.test(dongGhiNguon({ osm: true, nguonAnhEsri: nguonAnh }).join(' ')));
  const khongAnh = dongGhiNguon({ osm: false, nguonAnhEsri: null }).join('\n');
  assert.ok(!khongAnh.includes('Esri') && !khongAnh.includes('OpenStreetMap'));
  assert.ok(dongGiayPhep({ osm: true, nguonAnhEsri: 'x' }).some((l) => l.includes('ODbL')));
});

test('ghi nguồn Esri: rỗng / không phải chuỗi → null (thiếu ghi nguồn thì không xuất)', () => {
  for (const v of [undefined, null, '', '   ', 'Source:', 42, {}]) assert.equal(chuanHoaNguonAnhEsri(v), null);
  assert.equal(chuanHoaNguonAnhEsri('<b>Esri</b>, Vantor'), 'Esri, Vantor');
});

test('URL thông tin Esri suy từ mẫu ô ảnh (giữ token)', async () => {
  const { urlThongTinEsri } = await import('./ghi-nguon-xuat.ts');
  assert.equal(
    urlThongTinEsri('tly-esri://https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=ab%2Bc'),
    'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer?f=json&token=ab%2Bc',
  );
  assert.equal(urlThongTinEsri('https://x.com/MapServer/tile/{z}/{y}/{x}'), 'https://x.com/MapServer?f=json');
  assert.equal(urlThongTinEsri(EOX.url), null);
});

test('ảnh Esri trong bản xuất dùng giao thức RIÊNG (không chung bộ đếm lỗi / chuyển EOX của bản đồ đang xem)', async () => {
  const { GIAO_THUC_ANH_XUAT } = await import('./style-xuat.ts');
  const { style } = taoStyleXuat(styleSong('esri'), tc(true));
  const o = (style.sources['ve-tinh'] as { tiles: string[] }).tiles[0];
  assert.ok(o.startsWith(`${GIAO_THUC_ANH_XUAT}://https://ibasemaps-api.arcgis.com/`), o);
  assert.ok(!JSON.stringify(style).includes('tly-esri://'));
});

test('hàng rào yêu cầu: URL cấm bị CHẶN (đổi sang giao thức luôn lỗi) và được ghi lại; URL được phép đi thẳng', async () => {
  const { bienDoiYeuCauXuat, GIAO_THUC_CHAN_XUAT } = await import('./style-xuat.ts');
  const ghi: string[] = [];
  const eox = EOX.url.replace('{z}/{y}/{x}', '1/2/3');
  const r = bienDoiYeuCauXuat(eox, (u) => ghi.push(u));
  assert.ok(r.url.startsWith(`${GIAO_THUC_CHAN_XUAT}://`) && !r.url.startsWith('https:'));
  assert.deepEqual(ghi, [eox]);
  const f = `${FABDEM.goc}/12/1/2.webp`;
  assert.ok(bienDoiYeuCauXuat(`tly-anh-xuat://${f}`, (u) => ghi.push(u)).url.startsWith(`${GIAO_THUC_CHAN_XUAT}://`));
  const ok = 'https://tiles.mapterhorn.com/12/1/2.webp';
  assert.deepEqual(bienDoiYeuCauXuat(ok, (u) => ghi.push(u)), { url: ok });
  assert.equal(ghi.length, 2);
});

test('URL cấm: không phân biệt hoa/thường, kể cả mã hoá %', () => {
  assert.ok(laUrlCam('https://TILES.Maps.EOX.at/wmts/1.0.0/x/1/2/3.jpg'));
  assert.ok(laUrlCam(`tly-anh-xuat://${encodeURIComponent('https://tiles.maps.eox.at/a.jpg')}`));
  assert.ok(laUrlCam(FABDEM.goc.toUpperCase().replace('HTTPS', 'https') + '/1/2/3.webp'));
  assert.ok(!laUrlCam('https://tiles.mapterhorn.com/1/2/3.webp'));
  assert.deepEqual(timUrlCam({ a: 'HTTPS://TILES.MAPS.EOX.AT/x' }).length, 1);
});
