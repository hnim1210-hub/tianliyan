// Tạo bản đồ và nối trạng thái dùng chung → bản đồ (2D/3D, phóng đại, bật/tắt lớp, ảnh vệ tinh).
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ID_NGUON, OSM, THU_TU_LOP, type IdLop } from '../cau-hinh/nguon.ts';
import { ganGhiNguonFabdem } from '../cao-do/ghi-nguon-fabdem.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { NHAN_MAPLIBRE } from '../giao-dien/nhan-maplibre.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import { apDungLop, khoiTaoLop } from '../lop/ap-dung-lop.ts';
import { taoLop, taoNguon } from '../lop/cac-lop.ts';
import { LoiOVeTinh, taoBoTaiOVeTinh } from '../lop/o-ve-tinh.ts';
import { cauHinhEox, layCauHinhVeTinh, type CauHinhVeTinh } from '../lop/ve-tinh.ts';
import { datTrangThai, layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';

/** Góc nghiêng khi mở/chuyển sang 3D: 45° tải nhanh hơn 60° (~3,1 s so với ~4,5–5,3 s, xem docs/hieu-nang.md). */
const NGHIENG_3D = 45;
const NGHIENG_TOI_DA = 85;
/** Số ô Esri lỗi liên tiếp trước khi tự chuyển sang EOX (B11). */
const SO_LOI_CHUYEN_EOX = 3;
/**
 * Giao thức tải ô ảnh Esri: MapLibre coi ô trả 404 là "ô trống" và KHÔNG phát sự kiện `error`
 * (đã kiểm: 403 và ảnh hỏng thì có phát). Tự tải để lỗi thật (khóa, hạn mức, 5xx, mạng) thành lỗi → bộ đếm lỗi
 * liên tiếp thấy được và chuyển EOX; còn ô thiếu vùng phủ (404 / ảnh "chưa có dữ liệu") thì thay bằng ô tổ tiên phóng to.
 */
const GIAO_THUC_ESRI = 'tly-esri';

export function taoBanDo(khung: HTMLElement): BanDo {
  maplibregl.setWorkerUrl(workerUrl);
  nguonDem.setupMaplibre(maplibregl);
  maplibregl.addProtocol(GIAO_THUC_ESRI, taiOEsri);

  const tt = layTrangThai();
  const map = new maplibregl.Map({
    container: khung,
    hash: true,
    center: [103.7753, 22.3031], // Fansipan
    zoom: 12.5,
    pitch: tt.cheDo === '3d' ? NGHIENG_3D : 0,
    maxPitch: tt.cheDo === '3d' ? NGHIENG_TOI_DA : 0,
    attributionControl: { compact: true },
    locale: NHAN_MAPLIBRE, // nhãn trợ năng tiếng Việt (P2)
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
  // La bàn sẵn tắt: dùng mũi tên chỉ Bắc của giao diện (src/giao-dien/chi-bac.ts, main.ts thêm vào).
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  // Thước dài tối đa theo token: thước mặc định (100 px) chạm mép ghi nguồn khi mở ở màn 375 px (tích hợp GĐ2).
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: docTokenSo('--rong-thuoc-toi-da') }), 'bottom-left');

  map.once('load', () => {
    ganGhiNguonFabdem(map);
    khoiTaoLop(map);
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
  apDungLop(map, moi, cu); // lớp của P3: đường, khối nhà, khoảng đồng mức, làm nhạt khi bật vệ tinh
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

/**
 * Đếm ô Esri lỗi LIÊN TIẾP theo thứ tự phản hồi mạng (trong giao thức GIAO_THUC_ESRI):
 * ô ảnh thật đã giải mã (kể cả ô tổ tiên) → về 0; lỗi thật (khóa/hạn mức/5xx/không phải ảnh/ảnh hỏng/mạng, hoặc lùi tới z10 vẫn không có ảnh) → +1; thiếu vùng phủ, ảnh "chưa có dữ liệu", ô bị huỷ → không đếm; đủ SO_LOI_CHUYEN_EOX → gọi khiEsriHong.
 * Không đếm theo sự kiện của MapLibre: ô lỗi về nhanh còn ô tốt phải giải mã ảnh nên về sau,
 * làm 3 lỗi luôn "đứng liền nhau" dù xen kẽ với ô tốt (đã kiểm bằng Playwright).
 */
let soLoiEsri = 0;
let khiEsriHong: (() => void) | null = null;

function ghiKetQuaEsri(thanhCong: boolean) {
  if (thanhCong) {
    soLoiEsri = 0;
    return;
  }
  if (++soLoiEsri < SO_LOI_CHUYEN_EOX) return;
  const f = khiEsriHong;
  khiEsriHong = null; // chỉ chuyển một lần
  f?.();
}

/**
 * Kết quả từng lần tải mạng của bộ tải được xếp hàng theo THỨ TỰ GỬI và xử lý lần lượt: chỉ ảnh thật đã giải mã mới về 0,
 * lỗi thật +1, thiếu vùng phủ / bị huỷ bỏ qua. (Xếp hàng để ô lỗi về nhanh không "vượt" ô tốt đang giải mã.)
 */
let hangDoiKetQua: Promise<unknown> = Promise.resolve();
const taiOVeTinh = taoBoTaiOVeTinh({
  ghiKetQua: (kq) => {
    hangDoiKetQua = hangDoiKetQua.then(() => kq).then((v) => {
      if (v !== null) ghiKetQuaEsri(v);
    });
  },
});

async function taiOEsri(thamSo: { url: string }, huy: AbortController) {
  const url = thamSo.url.slice(GIAO_THUC_ESRI.length + 3);
  try {
    const kq = await taiOVeTinh(url, huy.signal);
    if (kq.loai === 'phong-to') return { data: kq.data };
    // Giữ thông tin bộ đệm HTTP của ô để MapLibre biết khi nào ô hết hạn.
    return { data: kq.data, cacheControl: kq.cacheControl, expires: kq.expires };
  } catch (e) {
    // Bộ đếm đã nhận kết quả qua ghiKetQua. Lùi tới z10 vẫn không có ảnh → LoiOVeTinh 404: đã tính lỗi, MapLibre hiện ô trống.
    // Không đưa URL thật vào lỗi: URL có ?token=… và MapLibre in lỗi ô ra console.
    if (e instanceof LoiOVeTinh && e.status) throw new maplibregl.AJAXError(e.status, e.message, boKhoa(url), new Blob());
    throw e;
  }
}

/** Bỏ tham số token khỏi URL (để ghi lỗi/nhật ký không lộ khóa). */
function boKhoa(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.delete('token');
    return u.toString();
  } catch {
    return '(url ô Esri)';
  }
}

/** Chèn (hoặc thay) nguồn + lớp ảnh vệ tinh, đúng vị trí trong THU_TU_LOP. */
function ganVeTinh(map: BanDo, ch: CauHinhVeTinh) {
  soLoiEsri = 0;
  khiEsriHong =
    ch.nguon === 'esri'
      ? () => ganVeTinh(map, cauHinhEox('Ảnh vệ tinh chính bị lỗi – đã tự chuyển sang ảnh dự phòng (độ nét thấp hơn).'))
      : null;
  if (map.getLayer('ve-tinh')) map.removeLayer('ve-tinh');
  if (map.getSource(ID_NGUON.veTinh)) map.removeSource(ID_NGUON.veTinh);
  map.addSource(ID_NGUON.veTinh, {
    type: 'raster',
    tiles: ch.nguon === 'esri' ? ch.tiles.map((t) => `${GIAO_THUC_ESRI}://${t}`) : ch.tiles,
    tileSize: ch.tileSize,
    maxzoom: ch.maxzoom,
    attribution: ch.ghiNguon,
  });
  map.addLayer(
    { id: 've-tinh', type: 'raster', source: ID_NGUON.veTinh, layout: { visibility: layTrangThai().veTinh ? 'visible' : 'none' } },
    lopNgayTren(map, 've-tinh'),
  );
  datTrangThai({ nguonVeTinh: ch.nguon, thongBao: ch.lyDoDuPhong });
}

/** Id lớp đang có trên bản đồ nằm ngay trên `id` theo THU_TU_LOP (để addLayer chèn trước nó). */
export function lopNgayTren(map: BanDo, id: IdLop): string | undefined {
  return THU_TU_LOP.slice(THU_TU_LOP.indexOf(id) + 1).find((l) => map.getLayer(l));
}
