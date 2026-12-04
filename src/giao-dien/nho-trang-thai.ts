// Nhớ trạng thái trên máy (N2): vị trí bản đồ, chế độ 2D/3D, góc nghiêng, phóng đại, các lớp, sáng/tối.
// Ví dụ đời thường: kẹp trang sách – mở lại là đúng trang, đúng chỗ đang đọc.
// Lưu bằng localStorage (bọc try/catch: chế độ ẩn danh/chặn lưu thì app vẫn chạy, chỉ không nhớ).
import type { Map as BanDo } from 'maplibre-gl';
import { chuanHoaLo } from '../lo-dat/hinh-lo.ts';
import { TRANG_THAI_DAU, chuanHoaDoMo, datTrangThai, layTrangThai, theoDoi, type CheDo, type TrangThai } from '../trang-thai/trang-thai.ts';

const KHOA = 'tianliyan:trang-thai:v1';
/** Góc nghiêng mặc định khi mở 3D từ link thiếu góc nghiêng (khớp NGHIENG_3D trong tao-ban-do.ts). */
const NGHIENG_MO_3D = 45;
const CHO_LUU_MS = 400;

/** Các trường được nhớ. nguonVeTinh, thongBao là trạng thái tạm thời: không nhớ. */
const TRUONG_NHO = [
  'cheDo', 'phongDai', 'doBong', 'dongMuc', 'nuoc', 'veTinh', 'cheDoMau', 'duong', 'khoiNha', 'khoangDongMuc',
  'diaThe', // Q2: lớp độ dốc / hướng sườn (congCuCham là thao tác tạm thời: không nhớ)
  'doMoLaBan', // Q1: độ mờ mặt la bàn
  'loDat', // Q1: lô đất người dùng vẽ (C7)
] as const;
type TruongNho = (typeof TRUONG_NHO)[number];

export interface DuLieuLuu {
  trangThai: Partial<Pick<TrangThai, TruongNho>>;
  /** Vị trí dạng hash MapLibre "zoom/lat/lng[/bearing[/pitch]]" (không có dấu #). */
  viTri?: string;
}

const GIA_TRI_HOP_LE: Partial<Record<TruongNho, readonly unknown[]>> = {
  cheDo: ['2d', '3d'],
  cheDoMau: ['tu-dong', 'sang', 'toi'],
  khoangDongMuc: ['tu-dong', 5, 10, 20, 50],
  diaThe: ['tat', 'do-doc', 'huong-suon'],
};

/** Lọc dữ liệu đọc từ máy: bỏ trường lạ, sai kiểu, ngoài phạm vi (hàm thuần, có test). */
export function locTrangThai(tho: unknown): Partial<Pick<TrangThai, TruongNho>> {
  const kq: Record<string, unknown> = {};
  if (!tho || typeof tho !== 'object') return kq;
  for (const k of TRUONG_NHO) {
    const v = (tho as Record<string, unknown>)[k];
    // khoangDongMuc là chữ ('tu-dong') hoặc số: chỉ kiểm theo danh sách hợp lệ.
    if (k !== 'khoangDongMuc' && typeof v !== typeof TRANG_THAI_DAU[k]) continue;
    const ds = GIA_TRI_HOP_LE[k];
    if (ds && !ds.includes(v)) continue;
    if (k === 'phongDai' && !((v as number) >= 1 && (v as number) <= 3)) continue;
    if (k === 'loDat') {
      // null = không có lô; còn lại phải qua chuanHoaLo (góc hỏng bị bỏ, sai cấu trúc → bỏ cả lô).
      const lo = v === null ? null : chuanHoaLo(v);
      if (v === null || lo) kq[k] = lo;
      continue;
    }
    if (k === 'doMoLaBan') {
      // Ngoài 20–100 (dữ liệu hỏng/tay sửa) thì kẹp về giới hạn gần nhất, không bỏ hẳn.
      const d = chuanHoaDoMo(v);
      if (d !== null) kq[k] = d;
      continue;
    }
    kq[k] = v;
  }
  return kq as Partial<Pick<TrangThai, TruongNho>>;
}

/** Giới hạn từng phần của hash (khớp kiểm tra của MapLibre: zoom ≤ maxZoom 22, hướng ±180, nghiêng ≤ 85). */
const GIOI_HAN = { zoom: [0, 22], lat: [-90, 90], lng: [-180, 180], bearing: [-180, 180], pitch: [0, 85] } as const;

export interface ViTriHash {
  zoom: number;
  lat: number;
  lng: number;
  bearing: number;
  pitch: number;
  /** Hash có ghi góc nghiêng (đủ 5 phần) hay không. */
  coNghieng: boolean;
}

/**
 * Đọc hash vị trí "zoom/lat/lng[/bearing[/pitch]]" (hàm thuần, có test). Sai định dạng, thiếu phần ("#12//103"),
 * ngoài phạm vi → null. Ví dụ đời thường: đọc địa chỉ trên phong bì – thiếu số nhà hay sai tên phố thì trả lại, không đoán.
 */
export function docHash(hash: string): ViTriHash | null {
  const p = hash.replace(/^#/, '').split('/');
  if (p.length < 3 || p.length > 5 || p.some((x) => x.trim() === '' || !Number.isFinite(Number(x)))) return null;
  const [zoom, lat, lng, bearing = 0, pitch = 0] = p.map(Number);
  const v = { zoom, lat, lng, bearing, pitch };
  for (const [k, [nho, lon]] of Object.entries(GIOI_HAN)) {
    const x = v[k as keyof typeof v];
    if (x < nho || x > lon) return null;
  }
  return { ...v, coNghieng: p.length === 5 };
}

export const viTriHopLe = (hash: string): boolean => docHash(hash) !== null;

/** Hash vị trí hợp lệ nhưng không ghi góc nghiêng (MapLibre bỏ phần này khi nghiêng = 0). */
export const thieuGocNghieng = (hash: string): boolean => docHash(hash)?.coNghieng === false;

/**
 * Quy tắc chế độ khi mở LINK (hoặc khi hash đổi ngay trong trang) – hàm thuần, có test:
 * - Hash ghi góc nghiêng > 0 → 3D đúng góc đó (kể cả máy đang nhớ 2D).
 * - Hash ghi rõ góc nghiêng 0 ("…/0/0") → 2D (không để "3D phẳng").
 * - Hash thiếu góc nghiêng: đang/được nhớ 3D → 3D nghiêng NGHIENG_MO_3D; đang 2D → giữ 2D.
 * - Hash hỏng/không có → giữ chế độ.
 * `nghieng` là góc cần đặt khi chế độ là 3D.
 */
export function quyetDinhMo(hash: string, cheDoHienTai: CheDo): { cheDo: CheDo; nghieng?: number } {
  const v = docHash(hash);
  if (!v) return { cheDo: cheDoHienTai };
  if (v.coNghieng) return v.pitch > 0 ? { cheDo: '3d', nghieng: v.pitch } : { cheDo: '2d' };
  if (cheDoHienTai === '3d') return { cheDo: '3d', nghieng: NGHIENG_MO_3D };
  return { cheDo: cheDoHienTai };
}

/** Kiểm dữ liệu thô đọc từ máy (hàm thuần, có test). Sai cấu trúc → null (dữ liệu sẽ bị bỏ). */
export function docDuLieuLuu(chuoi: string | null): DuLieuLuu | null {
  if (!chuoi) return null;
  let tho: unknown;
  try {
    tho = JSON.parse(chuoi);
  } catch {
    return null;
  }
  if (!tho || typeof tho !== 'object' || Array.isArray(tho)) return null;
  const { trangThai, viTri } = tho as Record<string, unknown>;
  return {
    trangThai: locTrangThai(trangThai),
    viTri: typeof viTri === 'string' && viTriHopLe(viTri) ? viTri : undefined,
  };
}

/** Vị trí hiện tại dạng hash đủ 5 phần (luôn ghi góc nghiêng, khác hash MapLibre bỏ phần bằng 0). */
function viTriTuBanDo(map: BanDo): string {
  const c = map.getCenter();
  const lam = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
  return [lam(map.getZoom(), 2), lam(c.lat, 5), lam(c.lng, 5), lam(map.getBearing(), 1), Math.round(map.getPitch())].join('/');
}

function xoaMay(): void {
  try {
    localStorage.removeItem(KHOA);
  } catch {
    /* bị chặn: bỏ qua */
  }
}

function ghiMay(d: DuLieuLuu): void {
  try {
    localStorage.setItem(KHOA, JSON.stringify(d));
  } catch {
    /* hết chỗ hoặc bị chặn: bỏ qua, app vẫn chạy */
  }
}

/** Bỏ phần #hash khỏi URL (không tải lại trang, không thêm vào lịch sử). */
function boHash(): void {
  history.replaceState(history.state, '', location.pathname + location.search);
}

/**
 * Gọi TRƯỚC khi tạo bản đồ (bản đồ đọc chế độ 2D/3D lúc tạo). Thứ tự ưu tiên (bảng trong hợp đồng, mục 7):
 * - Có link hợp lệ (#hash): vị trí theo link, chế độ theo quyetDinhMo().
 * - Không có link, hoặc link hỏng: bỏ link hỏng, về vị trí + chế độ + góc nghiêng đã nhớ (không có thì mặc định).
 * Dữ liệu nhớ hỏng thì bỏ đi (hoặc ghi lại bản sạch) và mở như lần đầu.
 * Trả về góc nghiêng cần đặt sau khi tạo bản đồ (nếu có) cho batDauNho().
 */
export function khoiPhucTrangThai(): number | undefined {
  let d: DuLieuLuu | null = null;
  try {
    let chuoi: string | null = null;
    try {
      chuoi = localStorage.getItem(KHOA);
    } catch {
      /* bị chặn: coi như chưa nhớ gì */
    }
    d = docDuLieuLuu(chuoi);
    if (chuoi !== null && !d) xoaMay();
    // Có trường sai (đã bị lọc bỏ) → ghi lại bản sạch ngay, không để bản hỏng nằm lại trên máy.
    else if (d && JSON.stringify(d) !== chuoi) ghiMay(d);
    if (d) datTrangThai(d.trangThai);
  } catch {
    xoaMay();
  }
  if (viTriHopLe(location.hash)) {
    const qd = quyetDinhMo(location.hash, layTrangThai().cheDo);
    datTrangThai({ cheDo: qd.cheDo });
    return qd.nghieng;
  }
  // Không có link hợp lệ: vị trí đã nhớ là trạng thái của chính người dùng → giữ nguyên cả góc nghiêng đã nhớ.
  if (d?.viTri) history.replaceState(history.state, '', `#${d.viTri}`);
  else if (location.hash) boHash();
  return undefined;
}

/**
 * Gọi NGAY SAU khi tạo bản đồ: đặt góc nghiêng theo quy tắc mở link, áp cùng quy tắc khi hash đổi ngay trong trang,
 * rồi tự lưu mỗi khi trạng thái đổi hoặc bản đồ dừng di chuyển.
 */
export function batDauNho(map: BanDo, nghiengLucMo: number | undefined): void {
  if (nghiengLucMo !== undefined && layTrangThai().cheDo === '3d') map.jumpTo({ pitch: nghiengLucMo });

  // Đổi hash ngay trong trang (dán link vào thanh địa chỉ, bấm link nội bộ). MapLibre nghe trước nhưng BỎ QUA hash có
  // góc nghiêng lớn hơn maxPitch (ở 2D = 0) và lại CHẤP NHẬN hash thiếu phần ("#12//103" → vĩ độ 0). Nên ở đây tự
  // nhảy tới đủ tâm/zoom/hướng/nghiêng đọc từ hash; hash hỏng thì quay về vị trí trước đó.
  let viTriCuoi = viTriTuBanDo(map);
  // Cập nhật trễ một nhịp: khi hash hỏng, MapLibre nhảy (và phát moveend) NGAY trong lượt hashchange, trước khi hàm
  // dưới chạy → nếu cập nhật ngay, viTriCuoi đã bị ghi đè bằng vị trí hỏng.
  map.on('moveend', () => setTimeout(() => (viTriCuoi = viTriTuBanDo(map))));
  // Đọc hash GỐC từ e.newURL: MapLibre nhảy trước rồi ghi lại location.hash ngay (bỏ phần "/0/0", sửa "#12//103"
  // thành "#12/0/103"), nên location.hash lúc này không còn là link người dùng đưa vào.
  addEventListener('hashchange', (e: HashChangeEvent) => {
    const hashGoc = new URL(e.newURL).hash;
    const v = docHash(hashGoc);
    const dich = v ?? docHash(viTriCuoi);
    if (!dich) return;
    const qd = v ? quyetDinhMo(hashGoc, layTrangThai().cheDo) : { cheDo: layTrangThai().cheDo, nghieng: dich.pitch };
    datTrangThai({ cheDo: qd.cheDo });
    // jumpTo dừng hiệu ứng chuyển 2D/3D đang chạy (do datTrangThai gây ra) và đặt đúng cảnh của link.
    map.jumpTo({
      center: [dich.lng, dich.lat],
      zoom: dich.zoom,
      bearing: dich.bearing,
      pitch: qd.cheDo === '3d' ? (qd.nghieng ?? dich.pitch) : 0,
    });
  });

  const ghiNgay = () => {
    const t = layTrangThai();
    ghiMay({ trangThai: Object.fromEntries(TRUONG_NHO.map((k) => [k, t[k]])), viTri: viTriTuBanDo(map) });
  };
  let hen: ReturnType<typeof setTimeout> | undefined;
  const luu = () => {
    clearTimeout(hen);
    hen = setTimeout(ghiNgay, CHO_LUU_MS);
  };
  theoDoi(luu);
  map.on('moveend', luu);

  // Ở 2D, MapLibre ghi hash thiếu "/hướng/nghiêng" khi chúng bằng 0 → chép link ở 2D, máy khác (đang nhớ 3D) mở ra 3D.
  // Ghi đè hash đủ 5 phần ("…/<hướng>/0") để link chép từ 2D luôn mở 2D (quy tắc "…/0/0" → 2D trong quyetDinhMo).
  // Chờ quá 300 ms: MapLibre ghi hash có hẹn giờ 300 ms, phải ghi SAU nó. replaceState không phát hashchange.
  let henHash: ReturnType<typeof setTimeout> | undefined;
  const ghiHash2d = () => {
    clearTimeout(henHash);
    henHash = setTimeout(() => {
      if (layTrangThai().cheDo === '2d') history.replaceState(history.state, '', `#${viTriTuBanDo(map)}`);
    }, 350);
  };
  map.on('moveend', ghiHash2d);
  theoDoi((moi, cu) => moi.cheDo !== cu.cheDo && ghiHash2d());
  ghiHash2d();
  // Tab bị ẩn/đóng ngay sau khi kéo: lưu luôn, không chờ hẹn giờ.
  addEventListener('pagehide', () => {
    clearTimeout(hen);
    ghiNgay();
  });
}
