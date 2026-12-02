// Mặt cắt địa hình (GOAL C2): lấy mẫu cao độ dọc đoạn A–B và tính thống kê.
// Hàm thuần, không phụ thuộc MapLibre/DOM → test được bằng Node.
// Ví dụ đời thường: căng một sợi dây giữa hai cọc rồi cứ vài bước chân lại thả thước dây xuống đo độ cao mặt đất.
import { taoBoDocCaoDo, type LayOCaoDo, type OCaoDo } from '../cao-do/doc-cao-do.ts';

/** Bán kính xích đạo WGS84 (m) – cũng là bán kính Web Mercator. */
const BAN_KINH_XICH_DAO = 6_378_137;
/** Bán kính trung bình Trái Đất (m) cho khoảng cách đường tròn lớn. */
const BAN_KINH_TB = 6_371_008.8;
/** Số điểm mẫu tối đa: đoạn dài thì giãn bước để biểu đồ và số ô DEM phải tải vẫn vừa sức tablet. */
export const SO_DIEM_TOI_DA = 1000;

export type DiemLngLat = readonly [lng: number, lat: number];

export interface DiemMatCat {
  /** Khoảng cách từ A (m). */
  d: number;
  lng: number;
  lat: number;
  /** Cao độ (m, 1 chữ số lẻ, KHÔNG nhân phóng đại 3D); null = không có dữ liệu. */
  caoDo: number | null;
}

/** Mặt cắt dạng dữ liệu (mảng điểm) – cho biểu đồ, xuất ảnh, báo cáo (Q3). */
export interface MatCat {
  a: DiemLngLat;
  b: DiemLngLat;
  diem: DiemMatCat[];
  /** Tổng chiều dài A→B (m). */
  tongKhoangCach: number;
  /** Bước lấy mẫu (m). */
  buoc: number;
  /** Mức zoom ô DEM đã đọc. */
  z: number;
  /** Số điểm không có dữ liệu. */
  soDiemThieu: number;
  /** Có ô DEM không tải được (lỗi mạng/máy chủ) – khác với "ô có nhưng điểm trống". */
  loiTai: boolean;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Khoảng cách đường tròn lớn (haversine) giữa hai điểm, mét. */
export function khoangCachM(a: DiemLngLat, b: DiemLngLat): number {
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * BAN_KINH_TB * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Kích thước mặt đất (m) của một điểm ảnh ô DEM ở vĩ độ `lat`, mức `z`, ô rộng `kichThuocO` điểm ảnh. */
export function metMotDiemAnh(lat: number, z: number, kichThuocO: number): number {
  return (2 * Math.PI * BAN_KINH_XICH_DAO * Math.cos(rad(lat))) / (kichThuocO * 2 ** z);
}

/**
 * Bước lấy mẫu: bằng độ phân giải dữ liệu (một điểm ảnh DEM tại vĩ độ giữa đoạn); đoạn quá dài thì giãn để không
 * vượt SO_DIEM_TOI_DA điểm.
 */
export function buocLayMau(tong: number, latGiua: number, z: number, kichThuocO: number): number {
  return Math.max(metMotDiemAnh(latGiua, z, kichThuocO), tong / (SO_DIEM_TOI_DA - 1));
}

/** Vectơ đơn vị 3D của một điểm trên mặt cầu. */
function vecto(p: DiemLngLat): [number, number, number] {
  const lat = rad(p[1]);
  const lng = rad(p[0]);
  return [Math.cos(lat) * Math.cos(lng), Math.cos(lat) * Math.sin(lng), Math.sin(lat)];
}

/**
 * Các điểm mẫu dọc ĐƯỜNG TRÒN LỚN A–B (đường ngắn nhất trên mặt đất), cách đều; khoảng cách đúng theo đường tròn lớn.
 * Đi qua kinh tuyến 180° thì đi đường ngắn (179° Đ → 179° T là 2°, không phải 358°). Kinh độ trả về trong [-180, 180].
 * Giao diện vẽ đường mặt cắt bằng CHÍNH các điểm này (gấp khúc rất mịn) nên dấu khi rê biểu đồ luôn nằm trên đường vẽ.
 */
export function taoDiemMau(a: DiemLngLat, b: DiemLngLat, z: number, kichThuocO: number) {
  const tong = khoangCachM(a, b);
  const goc = tong / BAN_KINH_TB; // góc ở tâm Trái Đất (radian)
  const buoc0 = buocLayMau(tong, (a[1] + b[1]) / 2, z, kichThuocO);
  const n = Math.max(2, Math.ceil(tong / buoc0) + 1);
  const va = vecto(a);
  const vb = vecto(b);
  const sinGoc = Math.sin(goc);
  const diem: { d: number; lng: number; lat: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    let lng: number;
    let lat: number;
    if (i === 0) [lng, lat] = a;
    else if (i === n - 1) [lng, lat] = b;
    else if (sinGoc < 1e-12) [lng, lat] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; // A ≡ B
    else {
      const ka = Math.sin((1 - t) * goc) / sinGoc;
      const kb = Math.sin(t * goc) / sinGoc;
      const [x, y, zz] = [0, 1, 2].map((k) => ka * va[k] + kb * vb[k]);
      lat = deg(Math.atan2(zz, Math.hypot(x, y)));
      lng = deg(Math.atan2(y, x));
    }
    diem.push({ d: tong * t, lng, lat });
  }
  return { diem, tong, buoc: tong / (n - 1) };
}

/** Kinh độ liền mạch để vẽ đường qua kinh tuyến 180° (ví dụ 179 → 181 thay vì 179 → −179). */
export function kinhDoLienMach(lng: number[]): number[] {
  const kq: number[] = [];
  for (const v of lng) {
    if (!kq.length) kq.push(v);
    else {
      const truoc = kq[kq.length - 1];
      kq.push(v + 360 * Math.round((truoc - v) / 360));
    }
  }
  return kq;
}

/**
 * Lấy mẫu mặt cắt A→B. Dùng ĐÚNG bộ đọc cao độ chung (`taoBoDocCaoDo`: đọc ô gốc maxzoom, nội suy song tuyến, không
 * nhân phóng đại) nên số trên biểu đồ khớp số khi chạm bản đồ. Mỗi ô DEM chỉ xin một lần cho cả mặt cắt.
 * @param layO nơi lấy ô DEM (app: `nguonDem.getDemTile`; bản xuất có giấy phép riêng có thể truyền nguồn khác)
 */
export async function layMauMatCat(
  a: DiemLngLat,
  b: DiemLngLat,
  layO: LayOCaoDo,
  maxzoom: number,
  kichThuocO: number,
): Promise<MatCat> {
  const { diem, tong, buoc } = taoDiemMau(a, b, maxzoom, kichThuocO);
  const boNho = new Map<string, Promise<OCaoDo>>();
  let loiTai = false;
  const doc = taoBoDocCaoDo((z, x, y) => {
    const k = `${z}/${x}/${y}`;
    let p = boNho.get(k);
    if (!p) {
      p = layO(z, x, y).catch((e: unknown) => {
        loiTai = true;
        throw e;
      });
      boNho.set(k, p);
    }
    return p;
  }, maxzoom);
  const caoDo = await Promise.all(diem.map((p) => doc(p.lng, p.lat)));
  const ketQua = diem.map((p, i) => ({ ...p, caoDo: caoDo[i]?.caoDo ?? null }));
  return {
    a,
    b,
    diem: ketQua,
    tongKhoangCach: tong,
    buoc,
    z: maxzoom,
    soDiemThieu: ketQua.filter((p) => p.caoDo === null).length,
    loiTai,
  };
}

export interface ThongKeMatCat {
  caoNhat: DiemMatCat;
  thapNhat: DiemMatCat;
  /**
   * Cao nhất − thấp nhất (m), tính từ hai số ĐÃ LÀM TRÒN mét như đang hiện ("3 106 m" − "2 008 m" = "1 098 m"),
   * để người đọc tự trừ ra đúng số hiện (làm tròn riêng hiệu số có thể lệch 1 m).
   */
  chenhCao: number;
  /** Cao độ B − cao độ A (m, cùng quy tắc làm tròn); null nếu một đầu không có dữ liệu. */
  chenhAB: number | null;
}

/** Thống kê mặt cắt; null nếu không điểm nào có dữ liệu. */
export function thongKe(mc: MatCat): ThongKeMatCat | null {
  let caoNhat: DiemMatCat | null = null;
  let thapNhat: DiemMatCat | null = null;
  for (const p of mc.diem) {
    if (p.caoDo === null) continue;
    if (!caoNhat || p.caoDo > caoNhat.caoDo!) caoNhat = p;
    if (!thapNhat || p.caoDo < thapNhat.caoDo!) thapNhat = p;
  }
  if (!caoNhat || !thapNhat) return null;
  const dau = mc.diem[0].caoDo;
  const cuoi = mc.diem[mc.diem.length - 1].caoDo;
  return {
    caoNhat,
    thapNhat,
    chenhCao: Math.round(caoNhat.caoDo!) - Math.round(thapNhat.caoDo!),
    chenhAB: dau === null || cuoi === null ? null : Math.round(cuoi) - Math.round(dau),
  };
}

/** Các đoạn không có dữ liệu [từ, đến] (m), nới nửa bước mỗi bên để vùng tô trên biểu đồ phủ kín khoảng trống. */
export function doanThieu(mc: MatCat): [number, number][] {
  const kq: [number, number][] = [];
  const nua = mc.buoc / 2;
  let batDau: number | null = null;
  mc.diem.forEach((p, i) => {
    if (p.caoDo === null && batDau === null) batDau = Math.max(0, p.d - nua);
    const ketThuc = batDau !== null && (p.caoDo !== null || i === mc.diem.length - 1);
    if (ketThuc) {
      const den = p.caoDo === null ? mc.tongKhoangCach : Math.max(batDau!, mc.diem[i - 1].d + nua);
      kq.push([batDau!, Math.min(den, mc.tongKhoangCach)]);
      batDau = null;
    }
  });
  return kq;
}

/** Điểm mẫu gần khoảng cách `d` nhất (tìm nhị phân). */
export function diemGanNhat(mc: MatCat, d: number): DiemMatCat {
  const ds = mc.diem;
  let lo = 0;
  let hi = ds.length - 1;
  while (hi - lo > 1) {
    const giua = (lo + hi) >> 1;
    if (ds[giua].d <= d) lo = giua;
    else hi = giua;
  }
  return Math.abs(ds[lo].d - d) <= Math.abs(ds[hi].d - d) ? ds[lo] : ds[hi];
}

/** Phím trên biểu đồ (thanh trượt): mũi tên nhảy theo CHỈ SỐ mẫu (ít nhất 1 mẫu, ~1 % số mẫu), Home/End về hai đầu. */
export type PhimBieuDo = 'truoc' | 'sau' | 'dau' | 'cuoi';

/**
 * Chỉ số mẫu mới khi bấm phím, từ vị trí con trỏ hiện tại `d` (m; null = chưa có con trỏ → bắt đầu từ A).
 * Nhảy theo chỉ số (không theo mét) nên mặt cắt ít mẫu vẫn đi được từng mẫu – không bị "bật về chỗ cũ".
 */
export function chiSoSauPhim(mc: MatCat, d: number | null, phim: PhimBieuDo): number {
  const cuoi = mc.diem.length - 1;
  if (phim === 'dau') return 0;
  if (phim === 'cuoi') return cuoi;
  const hien = d === null ? 0 : mc.diem.indexOf(diemGanNhat(mc, d));
  if (d === null) return phim === 'sau' ? 0 : cuoi;
  const buoc = Math.max(1, Math.round(mc.diem.length / 100));
  return Math.min(cuoi, Math.max(0, hien + (phim === 'sau' ? buoc : -buoc)));
}
