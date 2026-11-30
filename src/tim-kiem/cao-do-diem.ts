// Hiện cao độ tại điểm chạm (tablet) hoặc điểm rê chuột (máy tính) – GOAL B8.
// Dùng bộ đọc cao độ dùng chung (`taoBoDocCaoDo`, đọc ô DEM gốc, KHÔNG nhân độ phóng đại, chạy cả ở 2D).
// Ví dụ đời thường: cây thước đặt thẳng xuống nền nhà – số đọc là chiều cao thật, dù tấm ảnh
// 3D bên trên có được "kéo cao" thế nào.
import type { Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import { toaDoHopLe, taoBoDocCaoDo } from '../cao-do/doc-cao-do.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { DEM } from '../cau-hinh/nguon.ts';
import { docTokenSo } from '../giao-dien/token.ts';
import { chonDiemCham, khoangCachM, type Diem, type DiemDo, type KieuChon } from './chon-diem.ts';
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

/** Độ nhạy: lệch trên mặt đất lớn hơn K lần bề rộng vùng chạm (tính theo mét/điểm ảnh) thì coi là có thể sát đường viền núi. */
const HE_SO_CHAN_TROI = 5;
/** Dò quanh ngón tay: số hướng và số vòng (bán kính chia đều tới nửa vùng chạm). */
const SO_HUONG = 8;
const SO_VONG = 3;
const MET_MOT_DIEM_ANH_ZOOM0 = 78_271.517; // MapLibre: ô 512 px
/** Điểm chạm cách tâm bản đồ quá bấy nhiêu lần cạnh dài của màn hình thì coi là sát chân trời cực xa. */
const BOI_SO_XA_BAT_THUONG = 10;

export const CHU_CHAN_TROI = 'Điểm chạm sát đường viền núi trên nền trời – đã chọn điểm gần nhất trên sườn núi.';
export const CHU_XIEN =
  'Nghiêng quá nhiều: điểm chạm ở xa, sát chân trời, mỗi điểm ảnh phủ nhiều km nên vị trí đo có thể lệch xa chỗ chạm. Hãy giảm góc nghiêng hoặc chuyển 2D để đo chính xác.';
export const CHU_BAU_TROI = 'Chạm vào mặt đất để đo (chỗ bạn chạm là bầu trời).';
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
    if (laBauTroi(map, e)) {
      phien++; // bỏ mọi lần đọc rê chuột đang chạy: con trỏ đã rời mặt đất
      if (!daDong && !choDocChon && !dangBaoTin) {
        nhan.textContent = 'Cao độ tại con trỏ';
        than.replaceChildren(tao('span', 'chu-phu', CHU_CON_TRO_TREN_TROI));
        delete o.dataset.lng;
        o.hidden = false;
      }
      return;
    }
    void doMoiNhat(e.lngLat.lng, e.lngLat.lat, 'con-tro', phien);
  });

  map.on('click', (e: MapMouseEvent) => {
    if (tuyChon.chanChon?.(e)) return;
    if (laBauTroi(map, e)) {
      baoTin('Cao độ', CHU_BAU_TROI);
      tuyChon.khiDong?.(); // bỏ dấu điểm cũ: số không còn của điểm đó
      return;
    }
    const { diem, kieu } = chonDiemChamTrenBanDo(map, e);
    chon(diem.lng, diem.lat, {
      ghiChu: kieu === 'chan-troi' ? CHU_CHAN_TROI : kieu === 'xien' ? CHU_XIEN : undefined,
    });
  });

  return { chon, baoTin, xoa };
}

/** Chạm/rê vào bầu trời (ở 3D nghiêng): `unproject` trả điểm phía sau camera, chiếu ngược lại không trùng chỗ chạm. */
function laBauTroi(map: BanDo, e: MapMouseEvent): boolean {
  if (map.getPitch() < 1) return false;
  const q = map.project(e.lngLat);
  const dung = Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(e.lngLat.lng) && Number.isFinite(e.lngLat.lat);
  if (!dung) return true;
  return Math.hypot(q.x - e.point.x, q.y - e.point.y) > 2 * banKinhDo();
}

/** Bán kính dò quanh ngón tay ≈ nửa vùng chạm (16 điểm ảnh khi vùng chạm 44 px). */
const banKinhDo = () => docTokenSo('--nut-toi-thieu') / 2.75;

/** Dò vòng điểm quanh chỗ chạm bằng cách "bắn tia" qua bản đồ (có tính địa hình 3D) rồi chọn điểm hợp lý. */
function chonDiemChamTrenBanDo(map: BanDo, e: MapMouseEvent): { diem: Diem; kieu: KieuChon } {
  const trungTam: Diem = { lng: e.lngLat.lng, lat: e.lngLat.lat };
  try {
    const ban = banKinhDo();
    const vong: DiemDo[] = [];
    for (let v = 1; v <= SO_VONG; v++) {
      const r = (ban * v) / SO_VONG;
      for (let k = 0; k < SO_HUONG; k++) {
        const goc = (k * 2 * Math.PI) / SO_HUONG;
        const l = map.unproject([e.point.x + r * Math.cos(goc), e.point.y + r * Math.sin(goc)]);
        vong.push({ lng: l.lng, lat: l.lat, banKinh: r });
      }
    }
    const pitch = map.getPitch();
    const metMotDiemAnh = (MET_MOT_DIEM_ANH_ZOOM0 * Math.cos((trungTam.lat * Math.PI) / 180)) / 2 ** map.getZoom();
    const keoDai = 1 / Math.max(Math.cos((pitch * Math.PI) / 180), 0.2);
    const nguong = HE_SO_CHAN_TROI * ban * metMotDiemAnh * keoDai;
    const tam = map.getCenter();
    const canh = Math.max(map.getCanvas().clientWidth, map.getCanvas().clientHeight);
    const xaBatThuong =
      pitch >= 1 && khoangCachM(trungTam, { lng: tam.lng, lat: tam.lat }) > BOI_SO_XA_BAT_THUONG * canh * metMotDiemAnh;
    return chonDiemCham(trungTam, vong, {
      huongNhinDo: map.getBearing(),
      nguongM: nguong,
      nghiengDo: pitch,
      xaBatThuong,
      cao: (d) => map.queryTerrainElevation([d.lng, d.lat]),
    });
  } catch {
    return { diem: trungTam, kieu: 'ro' };
  }
}
