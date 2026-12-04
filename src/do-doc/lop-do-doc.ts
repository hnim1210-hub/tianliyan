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
import type { OCaoDo } from '../cao-do/doc-cao-do.ts';
import { BAC_DO_DOC, TEN_HUONG, TEN_HUONG_NGAN, hexSangRgb, themVien, type KieuDiaThe, type MauRgb } from './tinh-do-doc.ts';
import type { TinDenWorker, TinTuWorker, YeuCauToMau } from './worker-dia-the.ts';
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

/** Số ô gửi worker cùng lúc: ít để ô đang nhìn không phải xếp sau cả loạt ô cũ. */
const SO_O_DANG_TINH = 2;
const loiHuy = () => new DOMException('Đã huỷ', 'AbortError');

interface Viec {
  yc: Omit<YeuCauToMau, 'id'>;
  huy: AbortSignal;
  xong: (px: Uint8ClampedArray<ArrayBuffer>) => void;
  hong: (e: unknown) => void;
}
let worker: Worker | null = null;
let soYeuCau = 0;
let dangTinh = 0;
/** Hàng đợi LIFO: ô xin sau cùng thường là ô đang nhìn (kéo/zoom tới đâu xin tới đó) → tính trước. */
const hangDoi: Viec[] = [];
const dangCho = new Map<number, Viec>();

function layWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./worker-dia-the.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<TinTuWorker>) => {
    const v = dangCho.get(e.data.id);
    dangCho.delete(e.data.id);
    dangTinh--;
    if (v) {
      if ('px' in e.data) v.xong(e.data.px);
      else if ('daHuy' in e.data) v.hong(loiHuy());
      else v.hong(new Error(e.data.loi));
    }
    chay();
  };
  // Worker hỏng (không khởi động được, lỗi khi chạy, tin không giải mã được): mọi ô đang chờ báo lỗi, nhả chỗ trong hàng đợi và
  // bỏ worker – lần xin sau tạo worker mới. Không nhả thì dangTinh kẹt ở mức tối đa → lớp độ dốc treo vĩnh viễn.
  const hongWorker = () => {
    worker?.terminate();
    worker = null;
    for (const v of dangCho.values()) v.hong(new Error('Worker tô màu địa thế bị lỗi'));
    dangCho.clear();
    dangTinh = 0;
    chay();
  };
  worker.onerror = (e) => {
    e.preventDefault();
    hongWorker();
  };
  worker.onmessageerror = hongWorker;
  return worker;
}

function chay() {
  while (dangTinh < SO_O_DANG_TINH && hangDoi.length) {
    const v = hangDoi.pop()!;
    if (v.huy.aborted) {
      v.hong(loiHuy()); // ô đã bị MapLibre bỏ (kéo đi, đổi lớp) trước khi gửi: không gửi nữa
      continue;
    }
    const id = ++soYeuCau;
    dangTinh++;
    dangCho.set(id, v);
    // Đã gửi mà ô bị bỏ: báo worker huỷ theo id (worker bỏ qua nếu chưa bắt đầu tính).
    v.huy.addEventListener('abort', () => worker?.postMessage({ huy: id } satisfies TinDenWorker), { once: true });
    layWorker().postMessage({ ...v.yc, id } satisfies TinDenWorker, [v.yc.data.buffer]);
  }
}

/** Xếp ô vào hàng đợi tô màu của worker. */
function toMauTrongWorker(yc: Omit<YeuCauToMau, 'id'>, huy: AbortSignal): Promise<Uint8ClampedArray<ArrayBuffer>> {
  return new Promise((xong, hong) => {
    hangDoi.push({ yc, huy, xong, hong });
    chay();
  });
}

/** Giao thức ô: tly-dia-the://<kiểu>/<z>/<x>/<y> → ảnh RGBA đã giải mã (không cần mã hoá PNG). */
async function taiODiaThe(thamSo: { url: string }, huy: AbortController) {
  const m = /^tly-dia-the:\/\/(do-doc|huong-suon)\/(\d+)\/(\d+)\/(\d+)$/.exec(thamSo.url);
  if (!m) throw new Error(`URL ô địa thế sai: ${thamSo.url}`);
  const kieu = m[1] as KieuDiaThe;
  const [z, x, y] = [m[2], m[3], m[4]].map(Number);
  const n = 2 ** z;
  // Ô giữa + 8 ô kề (để Horn ở mép ô dùng đúng điểm ảnh bên cạnh). Ô kề đều nằm trong bộ đệm DEM chung khi đang xem vùng đó;
  // ô kề lỗi/ngoài lưới thì ngoại suy (themVien).
  const layO = (dx: number, dy: number) =>
    y + dy < 0 || y + dy >= n
      ? Promise.resolve(null)
      : nguonDem.getDemTile(z, (x + dx + n) % n, y + dy, huy).then((o) => o as OCaoDo, () => null);
  const cacDx = [-1, 0, 1];
  const cacO = await Promise.all(cacDx.flatMap((dy) => cacDx.map((dx) => layO(dx, dy))));
  if (huy.signal.aborted) throw loiHuy();
  const giua = cacO[4];
  if (!giua) throw new Error(`Không tải được ô cao độ ${z}/${x}/${y}`);
  const luoi = themVien(giua, (dx, dy) => cacO[(dy + 1) * 3 + dx + 1]);
  const px = await toMauTrongWorker(
    { kieu, z, y, width: luoi.width, height: luoi.height, data: luoi.data as Float32Array<ArrayBuffer>, mau: layBangMau()[kieu] },
    huy.signal,
  );
  if (huy.signal.aborted) throw loiHuy();
  return { data: await createImageBitmap(new ImageData(px, giua.width, giua.height)) };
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
  const nhacPhongTo = tao('div', 'chu-phu dt-ghi-chu', 'Đang nhìn xa: dốc tính trên lưới thô nên hiện thoải hơn thực tế. Phóng to để chính xác hơn.');
  chuGiai.append(tieuDe, than, nhacPhongTo);
  khe.append(chuGiai);
  const cacChuGiai = { 'do-doc': taoChuGiaiDoDoc(), 'huong-suon': taoChuGiaiHuong() };
  const capNhatNhac = () => (nhacPhongTo.hidden = map.getZoom() >= ZOOM_CHINH_XAC);
  // Gắn MỘT lần lúc khởi tạo (main.ts gọi khởi tạo một lần cho cả vòng đời trang); bật/tắt công cụ chỉ đổi trạng thái, không gắn lại
  // → không nhân bản khi mở lại. Rẻ (một phép so sánh) nên giữ cả khi chú giải ẩn.
  map.on('zoomend', capNhatNhac);

  const apDung = (diaThe: DiaThe, doiLop: boolean) => {
    for (const [k, b] of nut) b.setAttribute('aria-pressed', String(diaThe === k));
    if (doiLop) datLop(map, diaThe);
    chuGiai.hidden = diaThe === 'tat';
    if (diaThe === 'tat') return;
    // Ghi chú "dưới 5° không tô" gộp vào dòng tiêu đề: chú giải ngắn hơn một dòng (khu trên đỡ phải cuộn).
    tieuDe.textContent = diaThe === 'do-doc' ? 'Độ dốc · dưới 5° không tô' : 'Hướng sườn (mặt dốc nhìn ra) · dốc dưới 5° không tô';
    chuGiai.setAttribute('aria-label', `Chú giải ${tieuDe.textContent}`);
    than.replaceChildren(cacChuGiai[diaThe]);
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
