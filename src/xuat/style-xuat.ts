// Style MapLibre của BẢN XUẤT – hàm thuần, có test (GOAL C5, phương án a).
// Lấy style đang hiện của bản đồ thật (đúng lớp đang bật, đúng màu, đúng khoảng đồng mức), rồi:
//  - chuyển mọi ô DEM sang nguồn xuất (Copernicus qua Mapterhorn, không qua bộ chuyển FABDEM),
//  - bỏ nguồn không được phép thương mại (EOX, FABDEM) và lớp tính từ ô FABDEM (độ dốc / hướng sườn),
//  - thay dữ liệu lô đất / mặt cắt bằng dữ liệu chụp lúc xuất (la bàn, dấu góc lô, tâm lô, A/B vẽ chồng sau – chup-ban-do.ts).
// Ví dụ đời thường: photocopy tờ bản đồ đang treo, nhưng thay các miếng dán "chỉ dùng nội bộ" bằng bản được phép in cho khách.
import type { LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl';
import type { Feature, FeatureCollection } from 'geojson';
import { EOX, FABDEM, ID_NGUON } from '../cau-hinh/nguon.ts';

type Goc = [number, number];

/** Chuỗi URL bị cấm trong bản xuất (FABDEM, EOX, ô độ dốc tính từ FABDEM) – viết thường. */
export const URL_CAM_XUAT: readonly string[] = [new URL(FABDEM.goc).hostname, new URL(EOX.url).hostname, 'tly-dia-the://'].map((u) =>
  u.toLowerCase(),
);

/** Chuẩn hoá để so: giải mã %xx (nếu được) rồi viết thường – tên máy chủ không phân biệt hoa/thường. */
function chuanHoaSo(s: string): string {
  let t = s;
  try {
    t = decodeURIComponent(s);
  } catch {
    /* chuỗi có % lẻ: so nguyên văn */
  }
  return t.toLowerCase();
}

/** Tìm chuỗi bị cấm trong style (kiểm cuối cùng trước khi vẽ bản xuất). Rỗng = sạch. */
export function timUrlCam(style: unknown): string[] {
  const s = chuanHoaSo(JSON.stringify(style));
  return URL_CAM_XUAT.filter((u) => s.includes(u));
}

/** Một URL ô (mạng) có bị cấm trong bản xuất không (transformRequest, URL cuối sau chuyển hướng). Không phân biệt hoa/thường. */
export const laUrlCam = (url: string): boolean => {
  const s = chuanHoaSo(url);
  return URL_CAM_XUAT.some((u) => s.includes(u));
};

/** Giao thức ảnh vệ tinh riêng của bản xuất (không dùng chung `tly-esri` + bộ đếm lỗi của bản đồ đang xem). */
export const GIAO_THUC_ANH_XUAT = 'tly-anh-xuat';
/** Giao thức luôn báo lỗi: URL cấm bị đổi sang đây → không tải, bản xuất bị từ chối. */
export const GIAO_THUC_CHAN_XUAT = 'tly-chan-xuat';
/** Giao thức ảnh Esri của bản đồ đang xem (ban-do/tao-ban-do.ts). */
const GIAO_THUC_ESRI_SONG = 'tly-esri';

/** transformRequest của bản đồ xuất: URL cấm → ghi lại + đổi sang giao thức chặn (không tải). */
export function bienDoiYeuCauXuat(url: string, ghiCam: (u: string) => void): { url: string } {
  if (!laUrlCam(url)) return { url };
  ghiCam(url);
  return { url: `${GIAO_THUC_CHAN_XUAT}://${encodeURIComponent(url)}` };
}

export interface TuyChonStyleXuat {
  /** Tiền tố giao thức DEM của bản đồ thật và của nguồn xuất (`…-shared`, `…-contour`). */
  giaoThucSong: { dem: string; dongMuc: string };
  giaoThucXuat: { dem: string; dongMuc: string };
  /** Giữ ảnh vệ tinh (chỉ khi đang dùng Esri và đọc được ghi nguồn Esri). */
  giuVeTinh: boolean;
  /** Paint thường (khi không có ảnh vệ tinh) để trả lại khi bỏ ảnh: `paintTheoAnh(false)` của lop/cac-lop.ts. */
  paintKhongAnh?: [string, string, string | number][];
  loDat?: { goc: Goc[]; dong: boolean; tam: Goc | null } | null;
  matCat?: { duong: Goc[] } | null;
}

/** Phần bị bỏ khỏi bản xuất (để in ghi chú cho người đọc). */
export type BoQua = 've-tinh-eox' | 'dia-the';

const rong = (): FeatureCollection => ({ type: 'FeatureCollection', features: [] });

function doiTienTo(url: string, cu: string, moi: string): string {
  return url.startsWith(cu + '://') ? moi + url.slice(cu.length) : url;
}

/** Lớp đang hiện (không có `visibility: none`). */
const dangHien = (l: LayerSpecification) => (l.layout as { visibility?: string } | undefined)?.visibility !== 'none';

export function taoStyleXuat(song: StyleSpecification, tc: TuyChonStyleXuat): { style: StyleSpecification; boQua: BoQua[] } {
  const style = structuredClone(song);
  delete style.terrain; // bản xuất đặt địa hình riêng cho ảnh 2D / 3D
  const boQua = new Set<BoQua>();
  const boNguon = (id: string, ghi?: BoQua) => {
    if (!style.sources[id]) return;
    if (ghi && style.layers.some((l) => 'source' in l && l.source === id && dangHien(l))) boQua.add(ghi);
    delete style.sources[id];
    style.layers = style.layers.filter((l) => !('source' in l) || l.source !== id);
  };

  for (const [id, nguon] of Object.entries(style.sources)) {
    const n = nguon as SourceSpecification & { tiles?: string[]; url?: string };
    if (n.tiles)
      n.tiles = n.tiles.map((t) =>
        doiTienTo(
          doiTienTo(doiTienTo(t, tc.giaoThucSong.dem, tc.giaoThucXuat.dem), tc.giaoThucSong.dongMuc, tc.giaoThucXuat.dongMuc),
          GIAO_THUC_ESRI_SONG,
          GIAO_THUC_ANH_XUAT,
        ),
      );
    if (id === ID_NGUON.veTinh && !tc.giuVeTinh) boNguon(id, 've-tinh-eox');
    else if (id === ID_NGUON.diaThe) boNguon(id, 'dia-the');
    else if (id === ID_NGUON.ghiNguonFabdem) boNguon(id);
    // Lưới an toàn: nguồn nào còn chứa URL cấm (FABDEM, EOX) thì bỏ hẳn.
    else if (timUrlCam(n).length) boNguon(id, id === ID_NGUON.veTinh ? 've-tinh-eox' : undefined);
  }
  if (boQua.has('ve-tinh-eox') && tc.paintKhongAnh)
    for (const [idLop, k, v] of tc.paintKhongAnh) {
      const l = style.layers.find((x) => x.id === idLop) as { paint?: Record<string, unknown> } | undefined;
      if (l) l.paint = { ...l.paint, [k]: v };
    }

  // Lô đất + mặt cắt: dữ liệu chụp lúc xuất (không phụ thuộc dữ liệu GeoJSON nằm trong style của bản đồ thật).
  const lo = tc.loDat;
  const fLo: Feature[] = [];
  if (lo && lo.goc.length >= 2) {
    const vong = lo.goc.length >= 3 ? [...lo.goc, lo.goc[0]] : lo.goc;
    if (lo.goc.length >= 3 && lo.tam) fLo.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [vong] } });
    fLo.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: lo.dong ? vong : lo.goc } });
  }
  if (style.sources[ID_NGUON.loDat]) style.sources[ID_NGUON.loDat] = { type: 'geojson', data: { type: 'FeatureCollection', features: fLo } };
  const mc = tc.matCat;
  if (style.sources[ID_NGUON.matCat])
    style.sources[ID_NGUON.matCat] = {
      type: 'geojson',
      data: mc && mc.duong.length >= 2
        ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: mc.duong } }] }
        : rong(),
    };

  return { style, boQua: [...boQua] };
}
