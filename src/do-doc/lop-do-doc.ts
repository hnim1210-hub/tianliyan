// Lớp tô màu địa thế (GOAL C3): độ dốc theo bậc độ, hoặc hướng sườn theo 8 hướng. Bật/tắt trong bảng "Lớp ▾", có chú giải.
// Ô màu tính ngay trong trình duyệt từ ĐÚNG ô DEM chung (cùng bộ đệm với 3D/đổ bóng/đồng mức → không tải thêm dữ liệu),
// qua một giao thức ô riêng; lớp raster tự phủ lên địa hình 3D.
// Ví dụ đời thường: tô màu bản đồ ruộng bậc thang – chỗ càng dốc tô càng đậm; hoặc tô theo hướng mặt ruộng nhìn ra.
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo } from 'maplibre-gl';
import { lopNgayTren } from '../ban-do/tao-ban-do.ts';
import { DEM, ID_NGUON } from '../cau-hinh/nguon.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import { datTrangThai, layTrangThai, theoDoi, type DiaThe } from '../trang-thai/trang-thai.ts';
import { BAC_DO_DOC, TEN_HUONG, TEN_HUONG_NGAN, hexSangRgb, type KieuDiaThe, type MauRgb } from './tinh-do-doc.ts';
import type { YeuCauToMau } from './worker-dia-the.ts';
import './do-doc.css';

const GIAO_THUC = 'tly-dia-the';
const ID_LOP = 'dia-the';
/** Dưới mức zoom này ô DEM thô hơn (≥ ~40 m/điểm ảnh) nên độ dốc hiện thoải hơn thực tế → nhắc phóng to. */
const ZOOM_CHINH_XAC = 11;

const TOKEN_DO_DOC = [1, 2, 3, 4, 5, 6].map((i) => `--ban-do-do-doc-${i}` as const);
const TOKEN_HUONG = ['b', 'db', 'd', 'dn', 'n', 'tn', 't', 'tb'].map((h) => `--ban-do-huong-${h}` as const);

let bangMau: Record<KieuDiaThe, MauRgb[]> | null = null;
/** Màu lớp đọc từ token một lần (màu bản đồ không đổi theo sáng/tối). */
function layBangMau(): Record<KieuDiaThe, MauRgb[]> {
  bangMau ??= {
    'do-doc': TOKEN_DO_DOC.map((t) => hexSangRgb(docToken(t))),
    'huong-suon': TOKEN_HUONG.map((t) => hexSangRgb(docToken(t))),
  };
  return bangMau;
}

let worker: Worker | null = null;
let soYeuCau = 0;
const dangCho = new Map<number, { xong: (px: Uint8ClampedArray<ArrayBuffer>) => void; hong: (e: Error) => void }>();

/** Gửi ô cao độ sang worker tô màu (tạo worker ở lần dùng đầu). */
function toMauTrongWorker(yc: Omit<YeuCauToMau, 'id'>): Promise<Uint8ClampedArray<ArrayBuffer>> {
  if (!worker) {
    worker = new Worker(new URL('./worker-dia-the.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; px?: Uint8ClampedArray<ArrayBuffer>; loi?: string }>) => {
      const cho = dangCho.get(e.data.id);
      dangCho.delete(e.data.id);
      if (e.data.px) cho?.xong(e.data.px);
      else cho?.hong(new Error(e.data.loi ?? 'Worker địa thế lỗi'));
    };
  }
  const id = ++soYeuCau;
  return new Promise((xong, hong) => {
    dangCho.set(id, { xong, hong });
    worker!.postMessage({ ...yc, id }, [yc.data.buffer]);
  });
}

/** Giao thức ô: tly-dia-the://<kiểu>/<z>/<x>/<y> → ảnh RGBA đã giải mã (không cần mã hoá PNG). */
async function taiODiaThe(thamSo: { url: string }, huy: AbortController) {
  const m = /^tly-dia-the:\/\/(do-doc|huong-suon)\/(\d+)\/(\d+)\/(\d+)$/.exec(thamSo.url);
  if (!m) throw new Error(`URL ô địa thế sai: ${thamSo.url}`);
  const kieu = m[1] as KieuDiaThe;
  const [z, x, y] = [m[2], m[3], m[4]].map(Number);
  const o = await nguonDem.getDemTile(z, x, y, huy);
  // Chép mảng cao độ trước khi chuyển sang worker: không đụng tới bản ô có thể đang nằm trong bộ đệm dùng chung.
  const px = await toMauTrongWorker({ kieu, z, y, width: o.width, height: o.height, data: new Float32Array(o.data), mau: layBangMau()[kieu] });
  if (huy.signal.aborted) throw new DOMException('Đã huỷ', 'AbortError');
  return { data: await createImageBitmap(new ImageData(px, o.width, o.height)) };
}

function datLop(map: BanDo, diaThe: DiaThe) {
  if (map.getLayer(ID_LOP)) map.removeLayer(ID_LOP);
  if (map.getSource(ID_NGUON.diaThe)) map.removeSource(ID_NGUON.diaThe);
  if (diaThe === 'tat') return;
  map.addSource(ID_NGUON.diaThe, {
    type: 'raster',
    tiles: [`${GIAO_THUC}://${diaThe}/{z}/{x}/{y}`],
    tileSize: DEM.tileSize,
    maxzoom: DEM.maxzoom,
    attribution: DEM.ghiNguon,
  });
  map.addLayer(
    {
      id: ID_LOP,
      type: 'raster',
      source: ID_NGUON.diaThe,
      paint: {
        'raster-opacity': docTokenSo('--ban-do-do-mo-dia-the'),
        // Hướng sườn là loại (không có màu "giữa hai hướng") → không nội suy màu; độ dốc là bậc liên tục → làm mịn.
        'raster-resampling': diaThe === 'huong-suon' ? 'nearest' : 'linear',
      },
    },
    lopNgayTren(map, 'dia-the'),
  );
}

const tao = <K extends keyof HTMLElementTagNameMap>(tag: K, lop?: string, chu?: string) => {
  const e = document.createElement(tag);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};

/** Ô màu chú giải: màu đặt bằng biến CSS trỏ tới token (không viết mã màu trong TS). */
function oMau(token: string): HTMLSpanElement {
  const o = tao('span', 'dt-o-mau');
  o.style.setProperty('--mau-o', `var(${token})`);
  o.setAttribute('aria-hidden', 'true');
  return o;
}

function taoChuGiaiDoDoc(): HTMLElement {
  const ds = tao('ul', 'dt-ds-doc');
  BAC_DO_DOC.forEach((nguong, i) => {
    const sau = BAC_DO_DOC[i + 1];
    const li = tao('li');
    li.append(oMau(TOKEN_DO_DOC[i]), tao('span', undefined, sau ? `${nguong}–${sau}°` : `≥ ${nguong}°`));
    ds.append(li);
  });
  return ds;
}

/** Chú giải hướng sườn xếp như la bàn (Bắc ở trên) để nhìn là thấy hướng. */
function taoChuGiaiHuong(): HTMLElement {
  const luoi = tao('div', 'dt-la-ban');
  // Thứ tự ô lưới 3×3 từ trên trái: TB, B, ĐB / T, (giữa), Đ / TN, N, ĐN.
  for (const i of [7, 0, 1, 6, -1, 2, 5, 4, 3]) {
    if (i < 0) {
      luoi.append(tao('span', 'dt-giua chu-phu', '·'));
      continue;
    }
    const o = tao('span', 'dt-huong');
    o.title = TEN_HUONG[i];
    o.setAttribute('aria-label', TEN_HUONG[i]);
    o.append(oMau(TOKEN_HUONG[i]), tao('span', undefined, TEN_HUONG_NGAN[i]));
    luoi.append(o);
  }
  return luoi;
}

/**
 * Gắn lớp địa thế: nút trong bảng "Lớp ▾" + chú giải trong khu trên.
 * @param bangLop bảng lớp của thanh công cụ (#bang-lop)
 * @param khe nơi đặt chú giải (#khe-chu-giai)
 */
export function khoiTaoDiaThe(map: BanDo, bangLop: HTMLElement, khe: HTMLElement): void {
  maplibregl.addProtocol(GIAO_THUC, taiODiaThe);

  // Nút: hai công tắc loại trừ nhau (một lúc chỉ một kiểu tô màu, chồng hai lớp màu sẽ không đọc được).
  const nhom = tao('div', 'nhom');
  nhom.setAttribute('role', 'group');
  nhom.setAttribute('aria-label', 'Địa thế');
  const nut = (['do-doc', 'huong-suon'] as const).map((k) => {
    const b = tao('button', 'nut', k === 'do-doc' ? 'Độ dốc' : 'Hướng sườn');
    b.type = 'button';
    b.dataset.id = k;
    b.addEventListener('click', () => datTrangThai({ diaThe: layTrangThai().diaThe === k ? 'tat' : k }));
    nhom.append(b);
    return [k, b] as const;
  });
  bangLop.append(nhom);

  // Chú giải
  const chuGiai = tao('section', 'the dt-chu-giai');
  chuGiai.hidden = true;
  const tieuDe = tao('strong', 'dt-tieu-de');
  const than = tao('div');
  const ghiChu = tao('div', 'chu-phu dt-ghi-chu');
  const nhacPhongTo = tao('div', 'chu-phu dt-ghi-chu', 'Đang nhìn xa: dốc tính trên lưới thô nên hiện thoải hơn thực tế. Phóng to để chính xác hơn.');
  chuGiai.append(tieuDe, than, ghiChu, nhacPhongTo);
  khe.append(chuGiai);
  const cacChuGiai = { 'do-doc': taoChuGiaiDoDoc(), 'huong-suon': taoChuGiaiHuong() };
  const capNhatNhac = () => (nhacPhongTo.hidden = map.getZoom() >= ZOOM_CHINH_XAC);
  map.on('zoomend', capNhatNhac);

  const apDung = (diaThe: DiaThe, doiLop: boolean) => {
    for (const [k, b] of nut) b.setAttribute('aria-pressed', String(diaThe === k));
    if (doiLop) datLop(map, diaThe);
    chuGiai.hidden = diaThe === 'tat';
    if (diaThe === 'tat') return;
    tieuDe.textContent = diaThe === 'do-doc' ? 'Độ dốc' : 'Hướng sườn (hướng mặt dốc nhìn ra)';
    chuGiai.setAttribute('aria-label', `Chú giải ${tieuDe.textContent}`);
    than.replaceChildren(cacChuGiai[diaThe]);
    ghiChu.textContent =
      diaThe === 'do-doc' ? 'Dưới 5°: gần phẳng, không tô.' : 'Chỉ tô chỗ dốc từ 5° (chỗ phẳng không rõ hướng).';
    capNhatNhac();
  };
  apDung(layTrangThai().diaThe, false);
  const batDau = () => {
    apDung(layTrangThai().diaThe, true);
    theoDoi((t, cu) => {
      if (t.diaThe !== cu.diaThe) apDung(t.diaThe, true);
    });
  };
  if (map.loaded()) batDau();
  else map.once('load', batDau);
}
