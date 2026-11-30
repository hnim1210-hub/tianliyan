// Hiện cao độ tại điểm chạm (tablet) hoặc điểm rê chuột (máy tính) – GOAL B8.
// Dùng bộ đọc cao độ dùng chung (`taoBoDocCaoDo`, đọc ô DEM gốc, KHÔNG nhân độ phóng đại, chạy cả ở 2D).
// Ví dụ đời thường: cây thước đặt thẳng xuống nền nhà – số đọc là chiều cao thật, dù tấm ảnh
// 3D bên trên có được "kéo cao" thế nào.
import type { Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import { toaDoHopLe, taoBoDocCaoDo } from '../cao-do/doc-cao-do.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { DEM } from '../cau-hinh/nguon.ts';
import { docTokenSo } from '../giao-dien/token.ts';
import { chonDiemCham, type Diem, type DiemDo } from './chon-diem.ts';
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

/** Độ nhạy: lệch trên mặt đất lớn hơn K lần bề rộng vùng chạm (tính theo mét/điểm ảnh) thì coi là sát đường chân núi. */
const HE_SO_CHAN_TROI = 5;
/** Dò quanh ngón tay: số hướng và số vòng (bán kính chia đều tới nửa vùng chạm). */
const SO_HUONG = 8;
const SO_VONG = 3;
const MET_MOT_DIEM_ANH_ZOOM0 = 78_271.517; // MapLibre: ô 512 px

export interface TuyChonCaoDo {
  doc?: DocFn;
  /** Gọi khi một điểm được chọn (chạm/nhấp) để nơi khác đặt dấu. */
  khiChon?: (lng: number, lat: number) => void;
  /** Gọi khi người dùng đóng ô cao độ (nơi khác bỏ dấu điểm). */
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
  /** Hiện một thông báo trong ô (ví dụ lỗi định vị) thay cho số cao độ; `loi` = chữ báo lỗi. */
  baoTin(nhan: string, chu: string, loi?: boolean): void;
  /** Ẩn ô cao độ và bỏ điểm đã chọn (khi bắt đầu tìm kiếm mới). */
  xoa(): void;
}

/**
 * Gắn ô cao độ vào bản đồ.
 * Chạm/nhấp: dùng sự kiện `click` của MapLibre – chỉ bắn khi chạm nhanh, không bắn khi kéo/xoay,
 * nên không cản thao tác kéo bản đồ.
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

  const hien = (kq: KetQuaDoc, lng: number, lat: number, nguon: NguonDoc, meta?: TuyChonChon) => {
    if (daDong && nguon === 'con-tro') return;
    const canhBao = meta?.ghiChu;
    nhan.textContent = nguon === 'con-tro' ? 'Cao độ tại con trỏ' : (meta?.nhan ?? 'Cao độ tại điểm đã chọn');
    than.replaceChildren();
    if (kq.kieu === 'ok') {
      const so = tao('strong', undefined, dinhDangSoCaoDo(kq.kq.caoDo));
      const toaDo = tao('span', undefined, ` · ${dinhDangToaDo(lat, lng)}`);
      than.append(so, toaDo);
    } else {
      than.append(
        tao('span', kq.kieu === 'loi-tai' ? 'chu-loi' : undefined, chuKhongCoSo(kq.kieu)),
        tao('span', undefined, ` · ${dinhDangToaDo(lat, lng)}`),
      );
    }
    if (canhBao) than.append(tao('div', 'chu-phu tk-canh-bao', canhBao));
    o.dataset.lng = String(lng);
    o.dataset.lat = String(lat);
    o.dataset.nguon = nguon;
    o.hidden = false;
  };

  const metaChon = new Map<string, TuyChonChon>(); // khoá "lng,lat" → nhãn/ghi chú cho lần đọc điểm chọn
  const doc = tuyChon.doc ?? docChiTiet;
  const doMoiNhat = taoBoDocMoiNhat(doc, (kq, lng, lat, nguon) => {
    const k = `${lng},${lat}`;
    hien(kq, lng, lat, nguon, metaChon.get(k));
    if (nguon === 'diem-chon') metaChon.delete(k);
  });

  function chon(lng: number, lat: number, tc: TuyChonChon = {}) {
    daDong = false;
    nhan.textContent = tc.nhan ?? 'Cao độ tại điểm đã chọn';
    than.textContent = 'Đang đọc cao độ…';
    delete o.dataset.lng;
    o.hidden = false;
    metaChon.clear();
    metaChon.set(`${lng},${lat}`, tc);
    if (!tc.khongDatDau) tuyChon.khiChon?.(lng, lat);
    void doMoiNhat(lng, lat, 'diem-chon');
  }

  function baoTin(nhanMoi: string, chu: string, loi = false) {
    daDong = false;
    nhan.textContent = nhanMoi;
    than.replaceChildren(tao('span', loi ? 'chu-loi' : undefined, chu));
    delete o.dataset.lng;
    o.hidden = false;
  }

  function xoa() {
    o.hidden = true;
    delete o.dataset.lng;
    metaChon.clear();
    tuyChon.khiDong?.();
  }

  nutDong.addEventListener('click', () => {
    daDong = true;
    xoa();
  });

  // Rê chuột (chỉ chuột thật; bỏ qua sự kiện chuột do trình duyệt tự phát sau khi chạm).
  map.on('mousemove', (e) => {
    const goc = e.originalEvent as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } };
    if (goc.sourceCapabilities?.firesTouchEvents) return;
    void doMoiNhat(e.lngLat.lng, e.lngLat.lat, 'con-tro');
  });

  map.on('click', (e: MapMouseEvent) => {
    if (tuyChon.chanChon?.(e)) return;
    const { diem, moHo } = chonDiemChamTrenBanDo(map, e);
    chon(diem.lng, diem.lat, {
      ghiChu: moHo
        ? 'Chạm sát đường chân núi (3D) nên đã lấy điểm gần hơn. Chuyển sang 2D hoặc giảm độ nghiêng để chọn chính xác.'
        : undefined,
    });
  });

  return { chon, baoTin, xoa };
}

/** Dò vòng điểm quanh chỗ chạm bằng cách "bắn tia" qua bản đồ (có tính địa hình 3D) rồi chọn điểm hợp lý. */
function chonDiemChamTrenBanDo(map: BanDo, e: MapMouseEvent) {
  const trungTam: Diem = { lng: e.lngLat.lng, lat: e.lngLat.lat };
  try {
    const ban = docTokenSo('--nut-toi-thieu') / 2.75; // bán kính dò ≈ nửa vùng chạm (16 px khi vùng chạm 44 px)
    const vong: DiemDo[] = [];
    for (let v = 1; v <= SO_VONG; v++) {
      const r = (ban * v) / SO_VONG;
      for (let k = 0; k < SO_HUONG; k++) {
        const goc = (k * 2 * Math.PI) / SO_HUONG;
        const l = map.unproject([e.point.x + r * Math.cos(goc), e.point.y + r * Math.sin(goc)]);
        vong.push({ lng: l.lng, lat: l.lat, banKinh: r });
      }
    }
    const metMotDiemAnh = (MET_MOT_DIEM_ANH_ZOOM0 * Math.cos((trungTam.lat * Math.PI) / 180)) / 2 ** map.getZoom();
    const keoDai = 1 / Math.max(Math.cos((map.getPitch() * Math.PI) / 180), 0.2);
    const nguong = HE_SO_CHAN_TROI * ban * metMotDiemAnh * keoDai;
    return chonDiemCham(trungTam, vong, map.getBearing(), nguong);
  } catch {
    return { diem: trungTam, moHo: false };
  }
}
