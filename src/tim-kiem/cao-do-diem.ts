// Hiện cao độ tại điểm chạm (tablet) hoặc điểm rê chuột (máy tính) – GOAL B8.
// Dùng bộ đọc cao độ dùng chung (`taoBoDocCaoDo`, đọc ô DEM gốc, KHÔNG nhân độ phóng đại, chạy cả ở 2D).
// Ví dụ đời thường: cây thước đặt thẳng xuống nền nhà – số đọc là chiều cao thật, dù tấm ảnh
// 3D bên trên có được "kéo cao" thế nào.
import type { Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import { toaDoHopLe, taoBoDocCaoDo } from '../cao-do/doc-cao-do.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { DEM } from '../cau-hinh/nguon.ts';
import { layTrangThai, theoDoi } from '../trang-thai/trang-thai.ts';
import {
  chuKhongCoSo,
  dinhDangSoCaoDo,
  taoBoDocMoiNhat,
  type DocFn,
  type KetQuaDoc,
  type NguonDoc,
} from './doc-moi-nhat.ts';
import { dinhDangToaDo } from './toa-do.ts';

/**
 * Đọc cao độ có phân biệt lý do không có số. Dùng đúng bộ đọc chung và nguồn DEM chung (cùng bộ đệm ô);
 * chỉ bọc thêm việc ghi nhận "ô không tải được" để tách khỏi "điểm không có dữ liệu".
 */
export const docChiTiet: DocFn = async (lng, lat) => {
  if (!toaDoHopLe(lng, lat)) return { kieu: 'ngoai-pham-vi' };
  let loiTai = false;
  const doc = taoBoDocCaoDo(async (z, x, y) => {
    try {
      return await nguonDem.getDemTile(z, x, y);
    } catch (e) {
      loiTai = true;
      throw e;
    }
  }, DEM.maxzoom);
  const kq = await doc(lng, lat);
  if (kq) return { kieu: 'ok', kq };
  return { kieu: loiTai ? 'loi-tai' : 'khong-co-du-lieu' };
};

/**
 * Quá xa để đo chính xác = điểm ảnh tại đó phủ quá nhiều mặt đất: mỗi điểm ảnh rộng hơn bấy nhiêu lần so với khi nhìn thẳng
 * từ trên xuống (đo thực: ở 70° dải 40 % phía trên vẫn dưới 35; sát chân trời hàng trăm–hàng nghìn).
 */
const NGUONG_PHU_DIEM_ANH = 40;
/** Phòng hờ: điểm cách tâm bản đồ quá bấy nhiêu lần bán kính khung nhìn là vô lý bất kể độ phủ. */
const BOI_SO_VO_LY = 15;
const MET_MOT_DIEM_ANH_ZOOM0 = 78_271.517; // MapLibre: ô 512 px
/** Từ góc nghiêng / phóng đại này trở lên, dưới số đo có dòng nhắc "đo chính xác nhất ở 2D". */
const NGHIENG_NHAC_DO = 60;
const PHONG_DAI_NHAC = 1.5;

export const CHU_BAU_TROI = 'Chạm vào mặt đất để đo (chỗ bạn chạm là bầu trời).';
export const CHU_QUA_XA = 'Điểm này quá xa để đo chính xác – hãy giảm góc nghiêng hoặc chuyển 2D.';
export const CHU_NHAC_2D = 'Đo chính xác nhất ở chế độ 2D.';
export const CHU_CON_TRO_TREN_TROI = 'Con trỏ đang ở trên bầu trời – di chuyển xuống mặt đất để đo.';

export interface TuyChonCaoDo {
  doc?: DocFn;
  /** Gọi khi một điểm được chọn (chạm/nhấp) để nơi khác đặt dấu. */
  khiChon?: (lng: number, lat: number) => void;
  /** Gọi khi ô cao độ bị xoá/đóng (nơi khác bỏ dấu điểm). */
  khiDong?: () => void;
  /**
   * Cho nơi khác xử lý một cú chạm/nhấp trước (ví dụ chạm vào chấm "vị trí của tôi"): trả true nếu đã xử lý
   * thì ô cao độ không chọn điểm theo cú chạm đó nữa.
   */
  chanChon?: (e: MapMouseEvent) => boolean;
}

/** Tuỳ chỉnh một lần chọn điểm. */
export interface TuyChonChon {
  /** Nhãn ô cao độ (mặc định "Cao độ tại điểm đã chọn"). */
  nhan?: string;
  /** Dòng ghi chú phụ dưới số (ví dụ độ chính xác định vị). */
  ghiChu?: string;
  /** Không đặt dấu điểm (chấm vị trí đã tự là dấu). */
  khongDatDau?: boolean;
  /** Điểm lấy từ chạm/rê trên hình 3D: kèm dòng nhắc "đo chính xác nhất ở 2D" khi đang nghiêng/phóng đại nhiều. */
  nhacChinhXac?: boolean;
}

export interface DieuKhienCaoDo {
  /** Chọn một điểm (ví dụ kết quả tìm kiếm): hiện "đang đọc…", đọc cao độ, đặt dấu. */
  chon(lng: number, lat: number, tuyChon?: TuyChonChon): void;
  /** Hiện một thông báo trong ô (ví dụ đang/lỗi định vị) thay cho số cao độ; `loi` = chữ báo lỗi. Bỏ mọi lần đọc đang chạy. */
  baoTin(nhan: string, chu: string, loi?: boolean): void;
  /** Ẩn ô cao độ và bỏ điểm đã chọn (khi bắt đầu tìm kiếm mới). Bỏ mọi lần đọc đang chạy. */
  xoa(): void;
}

/**
 * Gắn ô cao độ vào bản đồ.
 * Chạm/nhấp: dùng sự kiện `click` của MapLibre – chỉ bắn khi chạm nhanh, không bắn khi kéo/xoay,
 * nên không cản thao tác kéo bản đồ.
 *
 * Quy tắc "kết quả về muộn": mỗi lần chọn/xoá/đóng/báo tin tăng `phien`. Kết quả của điểm đã chọn chỉ được hiện nếu nó vẫn là
 * điểm đang chọn; kết quả rê chuột chỉ được hiện nếu cùng phiên, không có điểm chọn đang chờ và ô không đang hiện thông báo.
 */
export function khoiTaoCaoDoDiem(map: BanDo, o: HTMLElement, tuyChon: TuyChonCaoDo = {}): DieuKhienCaoDo {
  o.classList.add('tk-cao-do');
  o.setAttribute('role', 'status');
  o.setAttribute('aria-live', 'polite');
  const tao = <K extends keyof HTMLElementTagNameMap>(tag: K, lop?: string, chu?: string) => {
    const e = document.createElement(tag);
    if (lop) e.className = lop;
    if (chu) e.textContent = chu;
    return e;
  };
  const nhan = tao('span', 'chu-phu tk-nhan');
  const nutDong = tao('button', 'nut tk-dong', '×');
  nutDong.type = 'button';
  nutDong.setAttribute('aria-label', 'Đóng ô cao độ');
  const dau = tao('div', 'tk-cao-do-dau');
  dau.append(nhan, nutDong);
  const than = tao('div', 'tk-cao-do-than');
  o.append(dau, than);
  o.hidden = true;

  let daDong = false; // người dùng đã đóng: rê chuột không tự mở lại, chỉ chọn điểm mới mới mở
  let phien = 0;
  let choDocChon = false; // đang chờ số của một điểm đã chọn
  let dangBaoTin = false; // ô đang hiện thông báo (lỗi định vị, bầu trời…)
  let choPhepNhac = false; // số đang hiện là kết quả chạm/rê trên hình (có thể kèm dòng nhắc 2D)
  const dongNhac = tao('div', 'chu-phu tk-nhac', CHU_NHAC_2D);
  /** Dòng nhắc 2D hiện/ẩn theo chế độ, góc nghiêng, phóng đại HIỆN TẠI (đổi chế độ thì cập nhật ngay, không chờ lần đọc sau). */
  function capNhatNhac() {
    const can = choPhepNhac && !o.hidden && canNhac2D(map);
    if (can && !dongNhac.isConnected) than.append(dongNhac);
    if (!can && dongNhac.isConnected) dongNhac.remove();
  }
  theoDoi(capNhatNhac);
  map.on('pitch', capNhatNhac);
  const metaChon = new Map<string, TuyChonChon>(); // khoá "lng,lat" → nhãn/ghi chú của điểm đang chọn

  const hien = (kq: KetQuaDoc, lng: number, lat: number, nguon: NguonDoc, meta?: TuyChonChon) => {
    nhan.textContent = nguon === 'con-tro' ? 'Cao độ tại con trỏ' : (meta?.nhan ?? 'Cao độ tại điểm đã chọn');
    than.replaceChildren();
    if (kq.kieu === 'ok') {
      than.append(tao('strong', undefined, dinhDangSoCaoDo(kq.kq.caoDo)), tao('span', undefined, ` · ${dinhDangToaDo(lat, lng)}`));
    } else {
      than.append(
        tao('span', kq.kieu === 'loi-tai' ? 'chu-loi' : undefined, chuKhongCoSo(kq.kieu)),
        tao('span', undefined, ` · ${dinhDangToaDo(lat, lng)}`),
      );
    }
    if (meta?.ghiChu) than.append(tao('div', 'chu-phu tk-canh-bao', meta.ghiChu));
    o.dataset.lng = String(lng);
    o.dataset.lat = String(lat);
    o.dataset.nguon = nguon;
    o.hidden = false;
    choPhepNhac = kq.kieu === 'ok' && (nguon === 'con-tro' || !!meta?.nhacChinhXac);
    capNhatNhac();
  };

  const doc = tuyChon.doc ?? docChiTiet;
  const doMoiNhat = taoBoDocMoiNhat(doc, (kq, lng, lat, nguon, phienYeuCau) => {
    if (nguon === 'diem-chon') {
      const k = `${lng},${lat}`;
      const meta = metaChon.get(k);
      if (!meta) return; // điểm này không còn là điểm đang chọn (đã xoá/chọn chỗ khác/đóng) → bỏ
      metaChon.delete(k);
      choDocChon = false;
      hien(kq, lng, lat, 'diem-chon', meta);
      return;
    }
    if (phienYeuCau !== phien || choDocChon || dangBaoTin || daDong) return; // kết quả rê chuột đã cũ hoặc bị chặn
    hien(kq, lng, lat, 'con-tro');
  });

  function chon(lng: number, lat: number, tc: TuyChonChon = {}) {
    phien++;
    daDong = false;
    dangBaoTin = false;
    choDocChon = true;
    nhan.textContent = tc.nhan ?? 'Cao độ tại điểm đã chọn';
    choPhepNhac = false;
    than.textContent = 'Đang đọc cao độ…';
    delete o.dataset.lng;
    o.hidden = false;
    metaChon.clear();
    metaChon.set(`${lng},${lat}`, tc);
    if (!tc.khongDatDau) tuyChon.khiChon?.(lng, lat);
    void doMoiNhat(lng, lat, 'diem-chon', phien);
  }

  function baoTin(nhanMoi: string, chu: string, loi = false) {
    phien++;
    daDong = false;
    dangBaoTin = true;
    choDocChon = false;
    metaChon.clear();
    nhan.textContent = nhanMoi;
    choPhepNhac = false;
    than.replaceChildren(tao('span', loi ? 'chu-loi' : undefined, chu));
    delete o.dataset.lng;
    o.hidden = false;
  }

  function xoa() {
    phien++;
    dangBaoTin = false;
    choDocChon = false;
    metaChon.clear();
    o.hidden = true;
    delete o.dataset.lng;
    tuyChon.khiDong?.();
  }

  nutDong.addEventListener('click', () => {
    xoa();
    daDong = true;
  });

  // Rê chuột (chỉ chuột thật; bỏ qua sự kiện chuột do trình duyệt tự phát sau khi chạm).
  map.on('mousemove', (e) => {
    const goc = e.originalEvent as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } };
    if (goc.sourceCapabilities?.firesTouchEvents) return;
    const loai = phanLoaiDiem(map, e);
    if (loai !== 'ok') {
      phien++; // bỏ mọi lần đọc rê chuột đang chạy: con trỏ đã rời mặt đất / ra quá xa
      if (!daDong && !choDocChon && !dangBaoTin) {
        nhan.textContent = 'Cao độ tại con trỏ';
        choPhepNhac = false;
        than.replaceChildren(tao('span', 'chu-phu', loai === 'troi' ? CHU_CON_TRO_TREN_TROI : CHU_QUA_XA));
        delete o.dataset.lng;
        o.hidden = false;
      }
      return;
    }
    void doMoiNhat(e.lngLat.lng, e.lngLat.lat, 'con-tro', phien);
  });

  map.on('click', (e: MapMouseEvent) => {
    if (layTrangThai().congCuCham !== 'cao-do') return; // Q2: chạm đang dùng cho công cụ khác (mặt cắt)
    if (tuyChon.chanChon?.(e)) return;
    const loai = phanLoaiDiem(map, e);
    if (loai !== 'ok') {
      // Bầu trời hoặc quá xa: không hiện số, không đặt dấu.
      baoTin('Cao độ', loai === 'troi' ? CHU_BAU_TROI : CHU_QUA_XA);
      tuyChon.khiDong?.(); // bỏ dấu điểm cũ: số không còn của điểm đó
      return;
    }
    // Đo ĐÚNG điểm MapLibre chiếu ra tại chỗ chạm (không đoán ý người chạm, không dời điểm).
    chon(e.lngLat.lng, e.lngLat.lat, { nhacChinhXac: true });
  });

  return { chon, baoTin, xoa };
}

/** Dung sai (điểm ảnh) giữa chỗ chạm và hình chiếu ngược của điểm đo được; vượt quá thì đó là bầu trời. */
const DUNG_SAI_TROI_PX = 12; // mặt đất thật lệch 0–1 điểm ảnh; bầu trời lệch hàng nghìn

/** Đang ở 3D mà nghiêng ≥ 60° hoặc phóng đại > 1.5: số đo từ chạm/rê kém chắc chắn hơn → nhắc dùng 2D. */
function canNhac2D(map: BanDo): boolean {
  const t = layTrangThai();
  return t.cheDo === '3d' && (map.getPitch() >= NGHIENG_NHAC_DO || t.phongDai > PHONG_DAI_NHAC);
}

/**
 * Phân loại điểm chạm/rê:
 * - 'troi': chạm bầu trời ở 3D nghiêng (`unproject` trả điểm phía sau camera, chiếu ngược lại không trùng chỗ chạm);
 * - 'xa': sát chân trời (một điểm ảnh phủ > 40 lần mặt đất so với nhìn thẳng từ trên xuống) hoặc vô lý (> 15 lần bán kính khung nhìn);
 * - 'ok': đo bình thường.
 */
export function phanLoaiDiem(map: BanDo, e: MapMouseEvent): 'ok' | 'troi' | 'xa' {
  const pitch = map.getPitch();
  if (pitch < 1) return 'ok';
  const q = map.project(e.lngLat);
  const huuHan = [q.x, q.y, e.lngLat.lng, e.lngLat.lat].every(Number.isFinite);
  if (!huuHan || Math.hypot(q.x - e.point.x, q.y - e.point.y) > DUNG_SAI_TROI_PX) return 'troi';
  const tam = map.getCenter();
  const cv = map.getCanvas();
  const cosVi = Math.cos((tam.lat * Math.PI) / 180);
  const metMotDiemAnh = (MET_MOT_DIEM_ANH_ZOOM0 * cosVi) / 2 ** map.getZoom();
  const khoang = (a: { lng: number; lat: number }, b: { lng: number; lat: number }) =>
    Math.hypot((a.lng - b.lng) * 111_320 * cosVi, (a.lat - b.lat) * 110_540);
  // Độ phủ của một điểm ảnh: lấy bên NHỎ hơn trong hai phía (±2 điểm ảnh) để chạm sát đường viền núi (một phía liên tục) không bị
  // coi là sát chân trời; chỉ khi cả hai phía đều phủ rộng (mặt phẳng sát chân trời) mới bị chặn.
  const tren = map.unproject([e.point.x, Math.max(0, e.point.y - 2)]);
  const duoi = map.unproject([e.point.x, Math.min(cv.clientHeight, e.point.y + 2)]);
  const phu = Math.min(khoang(e.lngLat, tren), khoang(e.lngLat, duoi)) / 2 / metMotDiemAnh;
  if (!Number.isFinite(phu) || phu > NGUONG_PHU_DIEM_ANH) return 'xa';
  const banKinhKhungNhin = 0.5 * Math.hypot(cv.clientWidth, cv.clientHeight) * metMotDiemAnh;
  return khoang(e.lngLat, tam) > BOI_SO_VO_LY * banKinhKhungNhin ? 'xa' : 'ok';
}
