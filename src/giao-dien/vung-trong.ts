// VÙNG TRỐNG của bản đồ: phần màn hình không bị thẻ, thông báo, ghi chú, nút bản đồ che – MỘT module chung (tích hợp GĐ2)
// cho mọi thứ cần luôn nhìn thấy trên bản đồ: la bàn (Q1: tâm, tay nắm, vòng ngoài), mặt cắt (Q2: A, B, con trỏ).
// Ví dụ đời thường: đặt hai tấm bản vẽ lên bàn đầy giấy tờ – đẩy cả bàn giấy ít nhất có thể sao cho phần quan trọng của
// CẢ HAI tấm không bị tờ nào đè; vẫn không vừa thì gập bớt tờ giấy của chính mình (thu gọn thẻ), không bao giờ thu nhỏ bản đồ.
import type { Map as BanDo } from 'maplibre-gl';

export interface HinhChuNhat {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const chongNhau = (a: HinhChuNhat, b: HinhChuNhat) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Tìm dịch chuyển (dx, dy) ngắn nhất đưa MỌI hình của một mức ưu tiên ra vùng trống: từng hình nằm trong khung (cách mép `le`)
 * và không chồng vật cản nào (cách `le`). Các hình xét riêng (khe giữa hai hình được phép có lớp phủ). Thử lần lượt các mức;
 * mức đầu tiên làm được thì dùng. Không chồng sẵn → {0, 0}. Không mức nào làm được → null.
 */
export function timDichChuyen(
  mucUuTien: HinhChuNhat[][],
  vatCan: HinhChuNhat[],
  khung: HinhChuNhat,
  le: number,
  /** Đã dịch sẵn bao nhiêu so với vị trí ban đầu: chọn lời giải có TỔNG quãng dịch ngắn nhất (giữ một vùng đích khi giải lặp). */
  daDich: { x: number; y: number } = { x: 0, y: 0 },
): { dx: number; dy: number; muc: number } | null {
  const can = vatCan.map((o) => ({ left: o.left - le, top: o.top - le, right: o.right + le, bottom: o.bottom + le }));
  for (let muc = 0; muc < mucUuTien.length; muc++) {
    const ds = mucUuTien[muc];
    if (!ds.length) return { dx: 0, dy: 0, muc };
    const hopLe = (dx: number, dy: number) =>
      ds.every((T) => {
        const r = { left: T.left + dx, top: T.top + dy, right: T.right + dx, bottom: T.bottom + dy };
        return r.left >= khung.left + le && r.right <= khung.right - le && r.top >= khung.top + le &&
          r.bottom <= khung.bottom - le && !can.some((o) => chongNhau(r, o));
      });
    if (hopLe(0, 0)) return { dx: 0, dy: 0, muc };
    // Ứng viên: đưa một hình sát mép một vật cản / mép khung theo mỗi trục (và về vị trí ban đầu); thử các cặp theo tổng quãng tăng dần.
    const ungVienX = new Set([0, -daDich.x]), ungVienY = new Set([0, -daDich.y]);
    for (const T of ds) {
      ungVienX.add(khung.left + le - T.left).add(khung.right - le - T.right);
      ungVienY.add(khung.top + le - T.top).add(khung.bottom - le - T.bottom);
      for (const o of can) {
        ungVienX.add(o.right - T.left).add(o.left - T.right);
        ungVienY.add(o.bottom - T.top).add(o.top - T.bottom);
      }
    }
    const gx = daDich.x, gy = daDich.y;
    const xs = [...ungVienX].sort((p, q) => Math.abs(p + gx) - Math.abs(q + gx));
    const ys = [...ungVienY].sort((p, q) => Math.abs(p + gy) - Math.abs(q + gy));
    let tot: { dx: number; dy: number } | null = null;
    let totDai = Infinity;
    for (const dx of xs) {
      if (Math.abs(dx + gx) >= totDai) break;
      for (const dy of ys) {
        if (Math.hypot(dx + gx, dy + gy) >= totDai) break;
        if (hopLe(dx, dy)) {
          tot = { dx, dy };
          totDai = Math.hypot(dx + gx, dy + gy);
        }
      }
    }
    if (tot) return { ...tot, muc };
  }
  return null;
}

/** Phóng/thu hình chữ nhật quanh điểm c theo hệ số f. */
export function phongQuanh(r: HinhChuNhat, c: { x: number; y: number }, f: number): HinhChuNhat {
  return {
    left: c.x + (r.left - c.x) * f,
    right: c.x + (r.right - c.x) * f,
    top: c.y + (r.top - c.y) * f,
    bottom: c.y + (r.bottom - c.y) * f,
  };
}

/** Thông tin một công cụ để xếp phương án giữ (hàm thuần, có test). */
export interface ThongTinXep {
  /** Số mức ưu tiên. */
  soMuc: number;
  /** Các mức đầu (0 … soMucTron−1) vẫn là giữ TRỌN công cụ (la bàn bỏ vòng ngoài vẫn còn tâm + tay nắm = trọn). */
  soMucTron: number;
  /** Giá của mức m. */
  gia(m: number): number;
  /** Công cụ người dùng vừa thao tác. */
  ganNhat: boolean;
}
/** Một phương án: các công cụ được giữ (chỉ số) và mức của từng công cụ. */
export interface PhuongAn {
  nhom: number[];
  muc: number[];
}

/**
 * Xếp các phương án giữ theo cam kết "giữ trọn ít nhất một công cụ":
 * truocThuGon: (a) mọi công cụ cùng TRỌN;
 * sauThuGon (sau khi tự thu gọn thẻ của công cụ mà vẫn không được): (c) công cụ vừa thao tác TRỌN (cùng công cụ khác ở mức giảm,
 * rồi đứng riêng) → công cụ kia trọn (cùng/riêng) → (d) các mức giảm (không công cụ nào trọn).
 * Trong mỗi bước: tổng giá tăng dần.
 */
export function xepPhuongAn(dt: ThongTinXep[]): { truocThuGon: PhuongAn[]; sauThuGon: PhuongAn[] } {
  const toHop = (nhom: number[]): PhuongAn[] => {
    let ds: number[][] = [[]];
    for (const i of nhom) ds = ds.flatMap((t) => Array.from({ length: dt[i].soMuc }, (_, m) => [...t, m]));
    return ds.map((muc) => ({ nhom, muc }));
  };
  const gia = (p: PhuongAn) => p.muc.reduce((x, m, j) => x + dt[p.nhom[j]].gia(m), 0);
  const tron = (p: PhuongAn, j: number) => p.muc[j] < dt[p.nhom[j]].soMucTron;
  const soTron = (p: PhuongAn) => p.muc.filter((_, j) => tron(p, j)).length;
  const ganTron = (p: PhuongAn) => p.nhom.some((i, j) => dt[i].ganNhat && tron(p, j));
  const theoGia = (a: PhuongAn, b: PhuongAn) => gia(a) - gia(b);
  const theoGan = (a: PhuongAn, b: PhuongAn) => Number(ganTron(b)) - Number(ganTron(a)) || theoGia(a, b);
  const tatCa = toHop(dt.map((_, i) => i));
  const truocThuGon = tatCa.filter((p) => soTron(p) === p.nhom.length).sort(theoGia);
  if (dt.length < 2) return { truocThuGon, sauThuGon: tatCa.filter((p) => soTron(p) === 0).sort(theoGia) };
  const motTron = tatCa.filter((p) => soTron(p) > 0 && soTron(p) < p.nhom.length);
  const rieng = dt.flatMap((_, i) => toHop([i]));
  const riengTron = rieng.filter((p) => soTron(p) === 1);
  // Công cụ vừa thao tác TRỌN đi trước (cùng công cụ khác ở mức giảm, rồi đứng riêng), sau mới tới công cụ kia trọn:
  // người dùng vừa chạm vào cái nào thì cái đó phải nguyên vẹn.
  const trongGan = [...motTron.filter(ganTron).sort(theoGia), ...riengTron.filter(ganTron).sort(theoGia)];
  const trongKhac = [...motTron.filter((p) => !ganTron(p)).sort(theoGia), ...riengTron.filter((p) => !ganTron(p)).sort(theoGia)];
  const giam = [...tatCa.filter((p) => soTron(p) === 0).sort(theoGia), ...rieng.filter((p) => soTron(p) === 0).sort(theoGan)];
  return { truocThuGon, sauThuGon: [...trongGan, ...trongKhac, ...giam] };
}

/** Một thứ cần giữ trong vùng trống (la bàn, mặt cắt…). */
export interface DoiTuongGiu {
  /**
   * Các mức ưu tiên (mức 0 = muốn nhất), mỗi mức là các hình (toạ độ màn hình, đo MỚI mỗi lần gọi) phải lộ ra – ở hệ số cỡ `f`
   * (1 = cỡ chuẩn; đối tượng không co được bỏ qua `f`). Trả null khi không cần giữ (đang ẩn).
   */
  hinh(f: number): HinhChuNhat[][] | null;
  /** Đối tượng đang nằm trên màn? (người dùng tự kéo bản đồ đưa nó ra ngoài thì chỉ kéo lại sau sự kiện bắt buộc). */
  trenMan(): boolean;
  /** Đối tượng co được: hệ số nhỏ nhất cho phép (≤ 1) và hàm đặt cỡ. */
  coToiThieu?(): number;
  /** "Giá" của việc hạ xuống mức `muc` (mặc định = số mức): bộ điều phối chọn tổ hợp có tổng giá nhỏ nhất. */
  giaMuc?(muc: number): number;
  /** Số mức đầu vẫn là giữ TRỌN công cụ (mặc định 1). */
  soMucTron?: number;
  /** Điểm địa lý đại diện [lng, lat] (tâm la bàn, giữa A–B): dùng để kéo công cụ đã văng khỏi màn (3D) về trước khi giải tinh. */
  neo?(): [number, number] | null;
  datCo?(f: number): void;
  /**
   * Hết cách: thu gọn lớp phủ của chính mình. Thường KHÔNG thu cái người dùng đã tự mở; `epBuoc` (công cụ KHÁC đang được thao tác
   * và không còn cách nào giữ trọn công cụ đó, hoặc màn thấp: một thẻ mở một lúc) thì thu cả cái người dùng đã mở. Trả true nếu đã thu.
   */
  thuGon?(epBuoc?: boolean): boolean;
}

/** Lớp phủ đè lên bản đồ. Khu trên đo từng thẻ con (khe/thanh trải hết bề ngang khu trên). */
const LOP_PHU_GOC = [
  '.maplibregl-ctrl-top-right > *',
  '.maplibregl-ctrl-top-left > *',
  '.maplibregl-ctrl-bottom-right > *',
  '.maplibregl-ctrl-bottom-left > *',
  '#phien-ban',
];
/** Vùng chứa lớp phủ: đổi cỡ thì tính lại. */
const VUNG_LOP_PHU = ['#khu-tren', '.maplibregl-ctrl-top-right', '.maplibregl-ctrl-bottom-right', '.maplibregl-ctrl-bottom-left'];

// Đo bằng hình học, không theo pointer-events: lớp phủ không nhận chạm (pointer-events:none) vẫn che mắt nhìn.
const hienThat = (e: HTMLElement) =>
  !!e.offsetParent && !e.hidden && e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden';

/** Hình chữ nhật (toạ độ màn hình) của mọi lớp phủ đang hiện. Phần khu trên đã cuộn khuất không tính. */
export function layVatCan(): HinhChuNhat[] {
  const kq: HinhChuNhat[] = [];
  const khuTren = document.getElementById('khu-tren');
  if (khuTren) {
    const k = khuTren.getBoundingClientRect();
    for (const con of khuTren.children as HTMLCollectionOf<HTMLElement>) {
      if (!hienThat(con)) continue;
      const chau = [...(con.children as HTMLCollectionOf<HTMLElement>)].filter(hienThat);
      for (const e of chau.length ? chau : [con]) {
        const r = e.getBoundingClientRect();
        const cat = { left: r.left, right: r.right, top: Math.max(r.top, k.top), bottom: Math.min(r.bottom, k.bottom) };
        if (cat.bottom > cat.top) kq.push(cat);
      }
    }
  }
  for (const s of LOP_PHU_GOC)
    for (const e of document.querySelectorAll<HTMLElement>(s)) if (hienThat(e)) kq.push(e.getBoundingClientRect());
  return kq;
}

/** Màn thấp (giữ khớp điểm ngắt màn thấp trong giao-dien.css / token --diem-ngat-man-nho). */
const MAN_THAP = '(max-height: 31.25em)';
/** Số lần đo lại sau hoạt ảnh / sau khi thu gọn thẻ. */
const SO_LAN_THU = 2;
/** Số bước nhảy thử khi giải vị trí bằng phản hồi (3D nghiêng). */
const SO_BUOC_GIAI = 20;
/** Trong khoảng này sau một sự kiện bắt buộc, lần đo lại khi bản đồ yên cũng là bắt buộc. */
const BAT_BUOC_SAU_MS = 5000;
/** Bước giảm hệ số cỡ khi thử co đối tượng. */
const BUOC_CO = 0.05;

export interface KetQuaGiu {
  dx: number;
  dy: number;
  /** Tổng số mức đã hạ của các công cụ (0 = giữ đủ mọi điểm). */
  muc: number;
  heSo: number;
  /** Chỉ số tổ hợp mức trong danh sách đã xếp (dùng nội bộ khi hạ mức). */
  chiSo?: number;
  /** Không giữ được mọi công cụ cùng lúc: chỉ giữ một công cụ (công cụ vừa thao tác được ưu tiên). */
  rieng?: boolean;
}

export interface BoGiu {
  dangKy(dt: DoiTuongGiu): DoiTuongGiu;
  /**
   * Yêu cầu tính lại (gộp trong một khung hình). batBuoc = sự kiện của app (đặt, thả, xoay, nghiêng, đổi cỡ màn): kéo đối tượng
   * vào kể cả khi nó đang ngoài màn; không bắt buộc (lớp phủ đổi cỡ): đối tượng ngoài màn thì để yên.
   */
  yeuCau(batBuoc?: boolean, nguon?: DoiTuongGiu): void;
  /** Kết quả lần tính gần nhất (cho script kiểm). */
  lanCuoi(): KetQuaGiu | null;
}

const boGiuTheoMap = new WeakMap<BanDo, BoGiu>();

/** Bộ điều phối vùng trống (một cho mỗi bản đồ). */
export function layBoGiu(map: BanDo): BoGiu {
  const co = boGiuTheoMap.get(map);
  if (co) return co;
  const ds: DoiTuongGiu[] = [];
  let the = 0; // "thế hệ" yêu cầu: lượt cũ (đang chờ moveend) thấy thế hệ đổi thì bỏ – không dùng toạ độ cũ
  let hen = 0;
  let batBuocCho = false;
  let lanCuoi: KetQuaGiu | null = null;
  /** Công cụ người dùng vừa thao tác: không giữ được tất cả cùng lúc thì ưu tiên nó. */
  let ganNhat: DoiTuongGiu | null = null;

  /** Lúc có sự kiện bắt buộc gần nhất: địa hình 3D nạp xong ngay sau đó (idle) vẫn tính là bắt buộc. */
  let lucBatBuoc = -Infinity;

  /**
   * Lượt do `idle` (bản đồ vừa yên) gây ra: nếu lượt trước cũng do idle mà không giải hết được thì thôi – không thử lại cho tới khi có
   * sự kiện thật (người dùng thao tác, sự kiện bắt buộc, lớp phủ đổi cỡ, cuộn). Nếu không: dịch nháp → quay về → địa hình 3D làm lệch
   * chút xíu → idle → thử lại… = vòng vẽ mãi khi app rảnh.
   */
  let chiIdleCho = true;
  let luotIdle = false;
  /** Lượt có sự kiện camera/khung (xoay, nghiêng, đổi cỡ màn) – chỉ khi đó mới được thu cả thẻ của công cụ đang dùng (xem cuối giu). */
  let suKienCho = false;
  let luotSuKien = false;
  let hongTuIdle = false;
  /** Phương án đang dùng (công cụ + mức): lượt do idle chỉ cần kiểm nó còn vừa không – còn thì không thử gì (không dịch nháp, không vẽ). */
  let paDangDung: { dt: DoiTuongGiu[]; muc: number[] } | null = null;

  function yeuCau(batBuoc = false, nguon?: DoiTuongGiu, tuIdle = false) {
    if (batBuoc && !tuIdle) lucBatBuoc = performance.now();
    batBuocCho ||= batBuoc;
    chiIdleCho &&= tuIdle;
    if (!tuIdle) hongTuIdle = false;
    if (nguon) {
      ganNhat = nguon;
      vanTayHong = ''; // người dùng vừa thao tác công cụ: luôn giải lại
      // Màn thấp (điện thoại ngang): một thẻ mở một lúc – thao tác công cụ này thì thẻ của công cụ kia thu gọn.
      if (matchMedia(MAN_THAP).matches) for (const d of ds) if (d !== nguon) d.thuGon?.(true);
    }
    // Đổi thế hệ NGAY (không đợi khung hình sau): mọi lượt đo lại / chờ moveend đã xếp trước đó bị huỷ từ lúc này.
    the++;
    if (hen) return;
    hen = requestAnimationFrame(() => {
      hen = 0;
      const bb = batBuocCho;
      batBuocCho = false;
      luotIdle = chiIdleCho;
      chiIdleCho = true;
      luotSuKien = suKienCho;
      suKienCho = false;
      chay(bb, 0, the);
    });
  }

  /** Con trỏ đang nhấn trên bản đồ (ngón tay, chuột): người dùng đang thao tác – kể cả giữ yên (chạm giữ đặt la bàn). */
  const dangNhan = new Set<number>();
  let choNha: (() => void) | null = null;
  const vungBanDo = map.getCanvasContainer?.();
  // Pha BẮT (capture): tay nắm/tâm la bàn chặn lan truyền pointerdown để MapLibre không kéo bản đồ – bộ điều phối vẫn phải biết
  // đang nhấn (không dịch bản đồ vì mặt cắt giữa lúc kéo la bàn).
  vungBanDo?.addEventListener('pointerdown', (e) => dangNhan.add(e.pointerId), true);
  const nha = (id?: number) => {
    if (id === undefined) dangNhan.clear();
    else dangNhan.delete(id);
    if (!dangNhan.size && choNha) {
      const f = choNha;
      choNha = null;
      f();
    }
  };
  for (const loai of ['pointerup', 'pointercancel'] as const) document.addEventListener(loai, (e) => nha(e.pointerId), true);
  // Thả ngoài cửa sổ / chuyển ứng dụng: có thể không bao giờ nhận pointerup → không để kẹt "đang nhấn".
  addEventListener('blur', () => nha());

  /**
   * Chạy một lượt giữ – nhưng không bao giờ giữa lúc người dùng thao tác: bản đồ đang chuyển động (kéo/xoay, hoạt ảnh) thì đợi
   * moveend; đang có con trỏ nhấn trên bản đồ (kể cả giữ yên) thì đợi nhả.
   */
  function chay(batBuoc: boolean, lanThu: number, theNay: number) {
    if (theNay !== the) return;
    if (dangNhan.size) {
      batBuocCho ||= batBuoc;
      suKienCho ||= luotSuKien;
      const idle = luotIdle;
      choNha = () => theNay === the && yeuCau(false, undefined, idle);
      return;
    }
    if (map.isMoving()) {
      // Giữ cờ bắt buộc cho lượt kế tiếp (một yêu cầu thường đến trong lúc chờ không được làm mất nó).
      batBuocCho ||= batBuoc;
      suKienCho ||= luotSuKien;
      const idle = luotIdle;
      map.once('moveend', () => theNay === the && yeuCau(false, undefined, idle));
      return;
    }
    giu(batBuoc, lanThu, theNay);
  }
  /** Đo lại sau một khung hình (cùng thế hệ: có yêu cầu mới thì lượt này tự bỏ). */
  const henLai = (batBuoc: boolean, lanThu: number, theNay: number) =>
    requestAnimationFrame(() => chay(batBuoc, lanThu, theNay));

  /**
   * "Dấu vân tay" của lần giải không cải thiện được gì: gặp lại y hệt thì thôi (tránh vòng lặp idle → giải → idle).
   * Gồm camera, cỡ khung, lớp phủ VÀ hình của từng công cụ – dời tay nắm, con trỏ, A/B… là trạng thái mới, phải giải lại.
   */
  let vanTayHong = '';
  /** Camera sau lần giữ gần nhất. */
  let camGiu = '';
  /** Công cụ được giữ ở lần giữ gần nhất. */
  let daGiu = new Set<DoiTuongGiu>();
  const camera = () => {
    const c = map.getCenter();
    return [c.lng.toFixed(7), c.lat.toFixed(7), map.getZoom().toFixed(3), map.getBearing().toFixed(2), map.getPitch().toFixed(2)].join('|');
  };
  const soHcn = (r: HinhChuNhat) => `${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}`;
  function vanTay(): string {
    const k = map.getContainer().getBoundingClientRect();
    return [camera(), k.width, k.height, ...layVatCan().map(soHcn),
      ...ds.map((d) => (d.hinh(1) ?? []).map((muc) => muc.map(soHcn).join(';')).join('/'))].join('|');
  }

  /** Đặt tâm bản đồ – CHỈ khi tâm thật sự đổi: jumpTo tới chính chỗ cũ vẫn phát move → vẽ lại → idle → lượt giữ mới (vòng vẽ mãi). */
  const datTam = (c: { lng: number; lat: number } | [number, number]) => {
    const [lng, lat] = Array.isArray(c) ? c : [c.lng, c.lat];
    const t = map.getCenter();
    if (Math.abs(t.lng - lng) > 1e-12 || Math.abs(t.lat - lat) > 1e-12) map.jumpTo({ center: [lng, lat] });
  };

  function giu(batBuoc: boolean, lanThu: number, theNay: number) {
    if (theNay !== the) return;
    if (vanTayHong && vanTay() === vanTayHong) return;
    if (luotIdle && hongTuIdle) return;
    // Camera chưa đổi từ lần giữ trước (người dùng không kéo bản đồ đi) mà điểm trôi ra ngoài – địa hình 3D nạp xong, thẻ giãn ra… –
    // thì công cụ đã được giữ lần trước vẫn được kéo về.
    const camCu = camGiu !== '' && camGiu === camera();
    const hoatDong = ds.filter((d) => d.hinh(1) && (batBuoc || d.trenMan() || (camCu && daGiu.has(d))));
    if (!hoatDong.length) return;
    // 3D nghiêng: sự kiện của app (đổi cỡ màn, xoay, nghiêng) có thể ném công cụ ra sau đường chân trời – ở đó phép chiếu vô nghĩa,
    // dịch theo điểm ảnh không kéo về được. Khi đó đặt TÂM bản đồ vào giữa các công cụ (giữ nguyên zoom, hướng, độ nghiêng) rồi
    // mới giải tinh như thường. 2D không cần: dịch điểm ảnh luôn đúng và ngắn nhất.
    if (batBuoc && lanThu === 0 && map.getPitch() > 1 && hoatDong.some((d) => !d.trenMan())) {
      const neo = hoatDong.map((d) => d.neo?.()).filter((n): n is [number, number] => !!n);
      if (neo.length)
        datTam([neo.reduce((x, n) => x + n[0], 0) / neo.length, neo.reduce((y, n) => y + n[1], 0) / neo.length]);
    }
    const c = map.getContainer().getBoundingClientRect();
    const khung = { left: c.left, top: c.top, right: c.right, bottom: c.bottom };
    const le = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--khoang-2')) || 0;
    const nhatKy = (globalThis as { __nhatKyVungTrong?: unknown[] }).__nhatKyVungTrong;
    /** Dịch dưới nửa điểm ảnh coi như 0 (sai số dấu phẩy động không được làm bộ giải chạy mãi). */
    const lam = (v: number) => (Math.abs(v) < 0.5 ? 0 : v);

    /** Lời giải cho MỘT phương án (đo lại lớp phủ mỗi lần – thẻ vừa thu gọn đổi cỡ): giữ cỡ lớn nhất có thể. */
    const timMot = (pa: PhuongAn, chiSo: number, daDich = { x: 0, y: 0 }): KetQuaGiu | null => {
      const nhomDt = pa.nhom.map((i) => hoatDong[i]);
      const fMin = Math.min(1, ...nhomDt.map((d) => d.coToiThieu?.() ?? 1));
      const vatCan = layVatCan();
      for (let f = 1; f >= fMin - 1e-9; f -= BUOC_CO) {
        const hinh = nhomDt.flatMap((d, j) => {
          const m = d.hinh(d.datCo ? Math.max(f, d.coToiThieu?.() ?? 1) : 1) ?? [[]];
          return m[Math.min(pa.muc[j], m.length - 1)];
        });
        const r = timDichChuyen([hinh], vatCan, khung, le, daDich);
        if (r) {
          const muc = pa.muc.reduce((x, y) => x + y, 0);
          return { dx: lam(r.dx), dy: lam(r.dy), muc, heSo: Math.round(f * 1000) / 1000, chiSo,
            ...(pa.nhom.length < hoatDong.length ? { rieng: true } : {}) };
        }
        if (fMin >= 1) break;
      }
      return null;
    };
    const datCo = (pa: PhuongAn, k: KetQuaGiu) => {
      for (const i of pa.nhom) hoatDong[i].datCo?.(Math.max(k.heSo, hoatDong[i].coToiThieu?.() ?? 1));
    };

    /**
     * Giải bằng PHẢN HỒI (dịch theo điểm ảnh chỉ đúng ở 2D; nghiêng 3D thì phối cảnh làm điểm xa tâm đi lệch): nhảy thử tức thì,
     * đo lại THẬT, giải lại – luôn chọn lời giải có TỔNG quãng dịch (từ vị trí ban đầu) ngắn nhất, nên không nhảy qua lại giữa hai
     * vùng trống; vọt lố thì giảm nửa bước, đúng chiều thì tăng lại. Giữ trạng thái TỐT NHẤT đã gặp (điểm vượt đường chân trời làm
     * phép chiếu vô nghĩa, bộ giải có thể đi xa) – xong mà chưa hết che thì quay về trạng thái đó. Các bước chạy liền trong một
     * khung hình nên chỉ thấy một lần dịch. (3D có địa hình: MapLibre tự tính lại zoom để giữ độ cao camera như khi người dùng tự
     * kéo; bộ điều phối không bao giờ tự gọi thu nhỏ.)
     */
    const giai = (pa: PhuongAn, kq0: KetQuaGiu): KetQuaGiu => {
      if (!kq0.dx && !kq0.dy) return kq0;
      let kq: KetQuaGiu | null = kq0;
      let tot = { do: Math.hypot(kq0.dx, kq0.dy), tam: map.getCenter(), kq: kq0 };
      const daDich = { x: 0, y: 0 };
      let buoc = 1, truoc = { dx: 0, dy: 0 }, vuaLui = false;
      for (let i = 0; i < SO_BUOC_GIAI && kq && (kq.dx || kq.dy); i++) {
        if (!vuaLui) buoc = kq.dx * truoc.dx + kq.dy * truoc.dy < 0 ? buoc / 2 : Math.min(1, buoc * 1.5);
        vuaLui = false;
        const d = { dx: kq.dx * buoc, dy: kq.dy * buoc };
        const tamTruoc = map.getCenter();
        map.panBy([-d.dx, -d.dy], { animate: false });
        const k = timMot(pa, kq0.chiSo ?? 0, { x: daDich.x + d.dx, y: daDich.y + d.dy });
        nhatKy?.push({ buoc: i, kq: k });
        if (!k) {
          // 3D: bước dài vọt vào chỗ "không vừa" (gần mép dưới hình phóng to theo phối cảnh) → lùi lại, nửa bước, thử tiếp.
          datTam(tamTruoc);
          buoc /= 2;
          vuaLui = true;
          if (buoc < 0.05) break;
          continue;
        }
        daDich.x += d.dx;
        daDich.y += d.dy;
        truoc = kq;
        kq = k;
        datCo(pa, kq);
        if (Math.hypot(kq.dx, kq.dy) < tot.do) tot = { do: Math.hypot(kq.dx, kq.dy), tam: map.getCenter(), kq };
      }
      if (!kq || Math.hypot(kq.dx, kq.dy) > tot.do) {
        datTam(tot.tam);
        kq = tot.kq;
        datCo(pa, kq);
      }
      return kq;
    };

    /**
     * Thử lần lượt các phương án, MỖI phương án bắt đầu từ cùng vị trí gốc (phương án trước giải dở có thể đã trôi xa);
     * trả lời giải hết che đầu tiên, hoặc (không có) quay về trạng thái của lời giải dở đầu tiên.
     */
    const tamGoc = map.getCenter();
    let dau: { kq: KetQuaGiu; tam: ReturnType<typeof map.getCenter>; pa: PhuongAn } | null = null;
    const thu = (dsPa: PhuongAn[]): { kq: KetQuaGiu | null; xong: boolean } => {
      for (const [i, pa] of dsPa.entries()) {
        datTam(tamGoc);
        const kq0 = timMot(pa, i);
        let kq = kq0 && (datCo(pa, kq0), nhatKy?.push({ lanThu, batBuoc, kq: kq0 }), giai(pa, kq0));
        if ((!kq || kq.dx || kq.dy) && map.getPitch() > 1) {
          // 3D: không vừa (dưới phối cảnh, cỡ hình đổi theo chỗ trên màn) hoặc giải dở → đặt tâm vào chính các công cụ của
          // phương án rồi thử lại một lần.
          const neo = pa.nhom.map((j) => hoatDong[j].neo?.()).filter((n): n is [number, number] => !!n);
          if (neo.length) {
            const tamDo = map.getCenter();
            datTam([neo.reduce((x, n) => x + n[0], 0) / neo.length, neo.reduce((y, n) => y + n[1], 0) / neo.length]);
            const kq1 = timMot(pa, i);
            const kq2 = kq1 && (datCo(pa, kq1), giai(pa, kq1));
            if (kq2 && (!kq || Math.hypot(kq2.dx, kq2.dy) < Math.hypot(kq.dx, kq.dy))) kq = kq2;
            else {
              datTam(tamDo);
              if (kq) datCo(pa, kq);
            }
          }
        }
        if (!kq) continue;
        if (!kq.dx && !kq.dy) {
          paDangDung = { dt: pa.nhom.map((j) => hoatDong[j]), muc: pa.muc };
          return { kq, xong: true };
        }
        dau ??= { kq, tam: map.getCenter(), pa };
      }
      if (dau) {
        datTam(dau.tam);
        datCo(dau.pa, dau.kq);
      } else datTam(tamGoc);
      return { kq: dau?.kq ?? null, xong: false };
    };

    // Lượt do idle: phương án đang dùng vẫn vừa ở vị trí hiện tại → giữ nguyên (tránh thử lại các phương án khác = dịch nháp = vẽ).
    if (luotIdle && paDangDung && paDangDung.dt.every((d) => hoatDong.includes(d))) {
      const pa = { nhom: paDangDung.dt.map((d) => hoatDong.indexOf(d)), muc: paDangDung.muc };
      const k = timMot(pa, 0);
      if (k && !k.dx && !k.dy && (pa.nhom.length === hoatDong.length || lanCuoi?.rieng)) return;
    }
    const xep = xepPhuongAn(hoatDong.map((d) => ({
      soMuc: d.hinh(1)?.length ?? 1,
      soMucTron: d.soMucTron ?? 1,
      gia: (m: number) => d.giaMuc?.(m) ?? m,
      ganNhat: d === ganNhat,
    })));
    // (a) mọi công cụ cùng trọn.
    let kq = thu(xep.truocThuGon);
    if (!kq.xong && lanThu < SO_LAN_THU && hoatDong.some((d) => d.thuGon?.())) {
      // (b) tự thu gọn thẻ của công cụ (trừ thẻ người dùng đã tự mở) rồi đo lại ở khung hình sau.
      nhatKy?.push({ thuGon: 'b', kq: kq.kq });
      henLai(batBuoc, lanThu + 1, theNay);
      return;
    }
    // (c) một công cụ trọn → (d) các mức giảm.
    if (!kq.xong) {
      const sau = thu(xep.sauThuGon);
      if (sau.xong || !kq.kq) kq = sau;
    }
    // Vẫn không giữ TRỌN được công cụ nào: ép thu gọn thẻ của công cụ KHÔNG vừa thao tác (kể cả thẻ người dùng đã mở trước đó)
    // rồi đo lại; vẫn không đủ thì thu nốt thẻ của công cụ đang dùng (về một dòng tóm tắt, bấm "Mở" lại được) – cam kết: luôn còn
    // ít nhất một công cụ nguyên vẹn trên bản đồ.
    const coTron = kq.xong && paDangDung !== null &&
      paDangDung.dt.some((d, j) => paDangDung!.muc[j] < (d.soMucTron ?? 1));
    if (!coTron && lanThu < SO_LAN_THU + 2) {
      const dangDung = ganNhat && hoatDong.includes(ganNhat) ? ganNhat : hoatDong[0];
      // Thẻ của công cụ đang dùng: chỉ ép thu sau sự kiện camera/khung (xoay, nghiêng, đổi cỡ) – không bao giờ ngay sau khi người
      // dùng vừa tự bấm "Mở" nó (lượt do đổi cỡ thẻ, không phải sự kiện camera).
      const daThu = hoatDong.filter((d) => d !== dangDung).some((d) => d.thuGon?.(true)) ||
        !!dangDung.thuGon?.(luotSuKien);
      if (daThu) {
        nhatKy?.push({ thuGon: 'ep', suKien: luotSuKien, kq: kq.kq, xong: kq.xong });
        suKienCho ||= luotSuKien; // thẻ đổi cỡ → ResizeObserver mở lượt mới: lượt đó vẫn thuộc sự kiện camera/khung này
        henLai(batBuoc, lanThu + 1, theNay);
        return;
      }
    }
    lanCuoi = kq.kq;
    if (!kq.kq) return;
    camGiu = camera();
    daGiu = new Set(hoatDong);
    if (!kq.xong) {
      vanTayHong = vanTay(); // không giải hết được: nhớ trạng thái để lần idle sau không giải lại y hệt
      hongTuIdle = true;
      return;
    }
    vanTayHong = '';
    // Đã dịch: đo lại sau một khung hình (địa hình 3D vừa nạp có thể làm dấu nhích đi).
    if (lanThu < SO_LAN_THU) henLai(true, lanThu + 1, theNay);
  }

  const ro = new ResizeObserver(() => yeuCau());
  const theoDoiLopPhu = () => {
    for (const s of VUNG_LOP_PHU) for (const e of document.querySelectorAll(s)) ro.observe(e);
    // Khu trên có chiều cao trần (cuộn khi chật): thẻ bên trong giãn ra không làm khu trên đổi cỡ → theo dõi từng khe và thẻ con
    // (đúng hai tầng mà layVatCan đo).
    for (const khe of document.getElementById('khu-tren')?.children ?? []) {
      ro.observe(khe);
      for (const the of khe.children) ro.observe(the);
    }
  };
  theoDoiLopPhu();
  map.once('load', theoDoiLopPhu);
  // Thẻ được tạo sau (la bàn, mặt cắt, chú giải...) → theo dõi thêm.
  const khuTren = document.getElementById('khu-tren');
  if (khuTren) new MutationObserver(theoDoiLopPhu).observe(khuTren, { childList: true, subtree: true });
  // Khu trên cuộn (màn thấp): phần thẻ che bản đồ đổi mà không đổi cỡ → đo lại.
  document.getElementById('khu-tren')?.addEventListener('scroll', () => yeuCau(), { passive: true });
  for (const su of ['rotateend', 'pitchend', 'resize'] as const)
    map.on(su, () => {
      suKienCho = true;
      yeuCau(true);
    });
  // Ô địa hình 3D nạp xong làm dấu nhích theo độ cao thật: đo lại khi bản đồ yên.
  map.on('idle', () => yeuCau(performance.now() - lucBatBuoc < BAT_BUOC_SAU_MS, undefined, true));

  const bo: BoGiu = {
    dangKy: (dt) => (ds.push(dt), dt),
    yeuCau,
    lanCuoi: () => lanCuoi,
  };
  boGiuTheoMap.set(map, bo);
  return bo;
}
