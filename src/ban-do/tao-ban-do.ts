// Tạo bản đồ và nối trạng thái dùng chung → bản đồ (2D/3D, phóng đại, bật/tắt lớp, ảnh vệ tinh).
import * as maplibregl from 'maplibre-gl';
import type { ErrorEvent, Map as BanDo, MapSourceDataEvent } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ID_NGUON, OSM, THU_TU_LOP, type IdLop } from '../cau-hinh/nguon.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { docToken } from '../giao-dien/token.ts';
import { taoLop, taoNguon } from '../lop/cac-lop.ts';
import { cauHinhEox, layCauHinhVeTinh, type CauHinhVeTinh } from '../lop/ve-tinh.ts';
import { datTrangThai, layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';

/** Góc nghiêng khi mở/chuyển sang 3D: 45° tải nhanh hơn 60° (~3,1 s so với ~4,5–5,3 s, xem docs/hieu-nang.md). */
const NGHIENG_3D = 45;
const NGHIENG_TOI_DA = 85;
/** Số ô Esri lỗi liên tiếp trước khi tự chuyển sang EOX (B11). */
const SO_LOI_CHUYEN_EOX = 3;

export function taoBanDo(khung: HTMLElement): BanDo {
  maplibregl.setWorkerUrl(workerUrl);
  nguonDem.setupMaplibre(maplibregl);

  const tt = layTrangThai();
  const map = new maplibregl.Map({
    container: khung,
    hash: true,
    center: [103.7753, 22.3031], // Fansipan
    zoom: 12.5,
    pitch: tt.cheDo === '3d' ? NGHIENG_3D : 0,
    maxPitch: tt.cheDo === '3d' ? NGHIENG_TOI_DA : 0,
    attributionControl: { compact: true },
    style: {
      version: 8,
      glyphs: OSM.glyphs,
      sources: taoNguon(),
      layers: taoLop(),
      sky: {
        'sky-color': docToken('--ban-do-bau-troi'),
        'horizon-color': docToken('--ban-do-chan-troi'),
        'sky-horizon-blend': 0.6,
      },
    },
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

  map.once('load', () => {
    // Ghi nguồn bản thu gọn: MapLibre mở sẵn lúc đầu, màn hẹp thì đóng lại để khỏi che nội dung.
    if (khung.clientWidth < 640)
      khung.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    apDung(map, layTrangThai(), null);
    theoDoi((moi, cu) => apDung(map, moi, cu));
  });
  return map;
}

function hien(map: BanDo, ids: IdLop[], bat: boolean) {
  for (const id of ids)
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', bat ? 'visible' : 'none');
}

function apDung(map: BanDo, moi: TrangThai, cu: TrangThai | null) {
  const doi = (k: keyof TrangThai) => !cu || cu[k] !== moi[k];

  if (doi('cheDo') || doi('phongDai')) {
    if (moi.cheDo === '3d') {
      map.setTerrain({ source: ID_NGUON.diaHinh, exaggeration: moi.phongDai });
      if (doi('cheDo')) {
        map.setMaxPitch(NGHIENG_TOI_DA);
        if (cu) map.easeTo({ pitch: NGHIENG_3D, duration: 600 });
      }
    } else {
      map.setTerrain(null);
      if (!cu) {
        map.setMaxPitch(0); // lần đầu: khóa ngay, không có hiệu ứng chuyển cảnh
      } else {
        // Gắn trước easeTo (moveend có thể bắn ngay trong easeTo). Khóa nghiêng sau khi hạ về 0°,
        // trừ khi người dùng đã bấm lại 3D trong lúc chuyển cảnh.
        map.once('moveend', () => {
          if (layTrangThai().cheDo === '2d') map.setMaxPitch(0);
        });
        map.easeTo({ pitch: 0, duration: 400 });
      }
    }
  }
  if (doi('doBong')) hien(map, ['do-bong'], moi.doBong);
  if (doi('dongMuc')) hien(map, ['dong-muc-duong', 'dong-muc-nhan'], moi.dongMuc);
  if (doi('nuoc')) hien(map, ['nuoc-vung', 'nuoc-duong'], moi.nuoc);
  if (doi('veTinh')) {
    if (moi.veTinh && !map.getLayer('ve-tinh')) void napVeTinh(map);
    else hien(map, ['ve-tinh'], moi.veTinh);
  }
}

let dangNap = false;
async function napVeTinh(map: BanDo) {
  if (dangNap) return;
  dangNap = true;
  try {
    ganVeTinh(map, await layCauHinhVeTinh(import.meta.env.VITE_ESRI_API_KEY));
  } finally {
    dangNap = false;
  }
}

/** Gỡ lắng nghe lỗi ô Esri của lần gắn trước (null = không có). */
let goTheoDoiLoi: (() => void) | null = null;

/** Chèn (hoặc thay) nguồn + lớp ảnh vệ tinh, đúng vị trí trong THU_TU_LOP. */
function ganVeTinh(map: BanDo, ch: CauHinhVeTinh) {
  goTheoDoiLoi?.();
  goTheoDoiLoi = null;
  if (map.getLayer('ve-tinh')) map.removeLayer('ve-tinh');
  if (map.getSource(ID_NGUON.veTinh)) map.removeSource(ID_NGUON.veTinh);
  map.addSource(ID_NGUON.veTinh, {
    type: 'raster',
    tiles: ch.tiles,
    tileSize: ch.tileSize,
    maxzoom: ch.maxzoom,
    attribution: ch.ghiNguon,
  });
  map.addLayer(
    { id: 've-tinh', type: 'raster', source: ID_NGUON.veTinh, layout: { visibility: layTrangThai().veTinh ? 'visible' : 'none' } },
    lopNgayTren(map, 've-tinh'),
  );
  datTrangThai({ nguonVeTinh: ch.nguon, thongBao: ch.lyDoDuPhong });

  if (ch.nguon === 'esri') {
    // Đếm lỗi LIÊN TIẾP: một ô Esri tải thành công thì đếm lại từ 0.
    let soLoi = 0;
    const loi = (e: ErrorEvent) => {
      if ((e as ErrorEvent & { sourceId?: string }).sourceId !== ID_NGUON.veTinh) return;
      if (++soLoi >= SO_LOI_CHUYEN_EOX)
        ganVeTinh(map, cauHinhEox('Ảnh Esri lỗi hoặc hết hạn mức – đã tự chuyển sang ảnh EOX.'));
    };
    const taiDuoc = (e: MapSourceDataEvent) => {
      if (e.sourceId === ID_NGUON.veTinh && e.tile) soLoi = 0;
    };
    map.on('error', loi);
    map.on('sourcedata', taiDuoc);
    goTheoDoiLoi = () => {
      map.off('error', loi);
      map.off('sourcedata', taiDuoc);
    };
  }
}

/** Id lớp đang có trên bản đồ nằm ngay trên `id` theo THU_TU_LOP (để addLayer chèn trước nó). */
function lopNgayTren(map: BanDo, id: IdLop): string | undefined {
  return THU_TU_LOP.slice(THU_TU_LOP.indexOf(id) + 1).find((l) => map.getLayer(l));
}
