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
  datCo?(f: number): void;
  /** Hết cách: thu gọn lớp phủ của chính mình (KHÔNG thu cái người dùng đã tự mở). Trả true nếu đã thu được gì. */
  thuGon?(): boolean;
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

  function yeuCau(batBuoc = false, nguon?: DoiTuongGiu) {
    if (batBuoc) lucBatBuoc = performance.now();
    batBuocCho ||= batBuoc;
    if (nguon) ganNhat = nguon;
    if (hen) return;
    hen = requestAnimationFrame(() => {
      hen = 0;
      const bb = batBuocCho;
      batBuocCho = false;
      const theNay = ++the;
      if (map.isMoving()) map.once('moveend', () => theNay === the && yeuCau(bb));
      else giu(bb, 0, theNay);
    });
  }

  /** "Dấu vân tay" khung nhìn + lớp phủ của lần giải không cải thiện được gì: gặp lại y hệt thì thôi (tránh vòng lặp idle → giải → idle). */
  let vanTayHong = '';
  /** Camera sau lần giữ gần nhất. */
  let camGiu = '';
  /** Công cụ được giữ ở lần giữ gần nhất. */
  let daGiu = new Set<DoiTuongGiu>();
  const camera = () => {
    const c = map.getCenter();
    return [c.lng.toFixed(7), c.lat.toFixed(7), map.getZoom().toFixed(3), map.getBearing().toFixed(2), map.getPitch().toFixed(2)].join('|');
  };
  function vanTay(): string {
    const c = map.getCenter();
    const k = map.getContainer().getBoundingClientRect();
    return [c.lng.toFixed(7), c.lat.toFixed(7), map.getZoom().toFixed(3), map.getBearing().toFixed(2), map.getPitch().toFixed(2),
      k.width, k.height, ...layVatCan().map((r) => `${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}`)].join('|');
  }

  function giu(batBuoc: boolean, lanThu: number, theNay: number) {
    if (theNay !== the) return;
    if (vanTayHong && vanTay() === vanTayHong) return;
    // Camera chưa đổi từ lần giữ trước (người dùng không kéo bản đồ đi) mà điểm trôi ra ngoài – địa hình 3D nạp xong, thẻ giãn ra… –
    // thì công cụ đã được giữ lần trước vẫn được kéo về.
    const camCu = camGiu !== '' && camGiu === camera();
    const hoatDong = ds.filter((d) => d.hinh(1) && (batBuoc || d.trenMan() || (camCu && daGiu.has(d))));
    if (!hoatDong.length) return;
    const c = map.getContainer().getBoundingClientRect();
    const khung = { left: c.left, top: c.top, right: c.right, bottom: c.bottom };
    const le = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--khoang-2')) || 0;
    const vatCan = layVatCan();
    const nhatKy = (globalThis as { __nhatKyVungTrong?: unknown[] }).__nhatKyVungTrong;

    /**
     * Tổ hợp mức của một nhóm công cụ (mỗi công cụ một mức), xếp theo tổng GIÁ tăng dần (bỏ vòng ngoài la bàn rẻ hơn bỏ một điểm
     * mặt cắt); cùng giá thì công cụ vừa thao tác được giữ đủ hơn. Nhờ vậy la bàn có thể chỉ giữ tâm mà mặt cắt vẫn giữ đủ A, B (không bắt mọi công cụ hạ cùng mức).
     */
    const toHopMuc = (nhomDt: DoiTuongGiu[]): number[][] => {
      let ds: number[][] = [[]];
      for (const d of nhomDt) {
        const n = d.hinh(1)?.length ?? 1;
        ds = ds.flatMap((t) => Array.from({ length: n }, (_, m) => [...t, m]));
      }
      const tong = (t: number[]) => t.reduce((x, m, j) => x + (nhomDt[j].giaMuc?.(m) ?? m), 0);
      const iGan = nhomDt.indexOf(ganNhat as DoiTuongGiu);
      return ds.sort((p, q) => tong(p) - tong(q) || (iGan >= 0 ? p[iGan] - q[iGan] : 0));
    };
    /** Lời giải cho một nhóm công cụ, từ tổ hợp thứ `tu` trở đi: giữ nhiều điểm nhất có thể; cùng tổ hợp, giữ cỡ lớn nhất có thể. */
    /** Dịch dưới nửa điểm ảnh coi như 0 (sai số dấu phẩy động không được làm bộ giải chạy mãi). */
    const lam = (v: number) => (Math.abs(v) < 0.5 ? 0 : v);
    const timTrong = (nhomDt: DoiTuongGiu[], tu = 0, daDich = { x: 0, y: 0 }): KetQuaGiu | null => {
      const fMin = Math.min(1, ...nhomDt.map((d) => d.coToiThieu?.() ?? 1));
      const ds = toHopMuc(nhomDt);
      for (let i = tu; i < ds.length; i++)
        for (let f = 1; f >= fMin - 1e-9; f -= BUOC_CO) {
          const hinh = nhomDt.flatMap((d, j) => {
            const m = d.hinh(d.datCo ? Math.max(f, d.coToiThieu?.() ?? 1) : 1) ?? [[]];
            return m[Math.min(ds[i][j], m.length - 1)];
          });
          const r = timDichChuyen([hinh], vatCan, khung, le, daDich);
          if (r) return { dx: lam(r.dx), dy: lam(r.dy), muc: ds[i].reduce((x, y) => x + y, 0), heSo: Math.round(f * 1000) / 1000, chiSo: i };
          if (fMin >= 1) break;
        }
      return null;
    };
    const datCo = (nhomDt: DoiTuongGiu[], k: KetQuaGiu) => {
      for (const d of nhomDt) d.datCo?.(Math.max(k.heSo, d.coToiThieu?.() ?? 1));
    };

    /**
     * Giải bằng PHẢN HỒI (dịch theo điểm ảnh chỉ đúng ở 2D; nghiêng 3D thì phối cảnh làm điểm xa tâm đi lệch): nhảy thử tức thì,
     * đo lại THẬT, giải lại – luôn chọn lời giải có TỔNG quãng dịch (từ vị trí ban đầu) ngắn nhất, nên không nhảy qua lại giữa hai
     * vùng trống; vọt lố thì giảm nửa bước, đúng chiều thì tăng lại. Giữ trạng thái TỐT NHẤT đã gặp (điểm vượt đường chân trời làm
     * phép chiếu vô nghĩa, bộ giải có thể đi xa) – xong mà chưa hết che thì quay về trạng thái đó. Các bước chạy liền trong một
     * khung hình nên chỉ thấy một lần dịch. (3D có địa hình: MapLibre tự tính lại zoom để giữ độ cao camera như khi người dùng tự
     * kéo; bộ điều phối không bao giờ tự gọi thu nhỏ.)
     */
    const giai = (nhomDt: DoiTuongGiu[], kq0: KetQuaGiu): KetQuaGiu => {
      const tamDau = map.getCenter();
      const diem = (k: KetQuaGiu) => k.muc * 1e6 + Math.hypot(k.dx, k.dy);
      let kq: KetQuaGiu | null = kq0;
      let tot = { diem: diem(kq0), tam: tamDau, kq: kq0 };
      const daDich = { x: 0, y: 0 };
      let buoc = 1, truoc = { dx: 0, dy: 0 };
      for (let i = 0; i < SO_BUOC_GIAI && kq && (kq.dx || kq.dy); i++) {
        buoc = kq.dx * truoc.dx + kq.dy * truoc.dy < 0 ? buoc / 2 : Math.min(1, buoc * 1.5);
        const d = { dx: kq.dx * buoc, dy: kq.dy * buoc };
        map.panBy([-d.dx, -d.dy], { animate: false });
        daDich.x += d.dx;
        daDich.y += d.dy;
        truoc = kq;
        kq = timTrong(nhomDt, kq0.chiSo, daDich);
        nhatKy?.push({ buoc: i, kq });
        if (!kq) break;
        datCo(nhomDt, kq);
        if (diem(kq) < tot.diem) tot = { diem: diem(kq), tam: map.getCenter(), kq };
      }
      if (!kq || diem(kq) > tot.diem) {
        map.jumpTo({ center: tot.tam });
        kq = tot.kq;
        datCo(nhomDt, kq);
      }
      return kq;
    };

    // Thứ tự nhóm: tất cả công cụ cùng lúc → (không được) riêng công cụ vừa thao tác → công cụ khác.
    const nhom = hoatDong.length > 1
      ? [hoatDong, ...[...hoatDong].sort((p, q) => Number(q === ganNhat) - Number(p === ganNhat)).map((d) => [d])]
      : [hoatDong];
    let ketQua: KetQuaGiu | null = null;
    let coLoiGiai = false;
    tim: for (const nhomDt of nhom) {
      const soToHop = toHopMuc(nhomDt).length;
      for (let tu = 0; tu < soToHop; tu++) {
        const kq0 = timTrong(nhomDt, tu);
        if (!kq0) break;
        coLoiGiai = true;
        datCo(nhomDt, kq0);
        nhatKy?.push({ lanThu, batBuoc, kq: kq0 });
        const kq = kq0.dx || kq0.dy ? giai(nhomDt, kq0) : kq0;
        ketQua = nhomDt.length < hoatDong.length ? { ...kq, rieng: true } : kq;
        if (!kq.dx && !kq.dy) break tim; // giải xong (hết che)
        tu = kq.chiSo ?? tu; // tổ hợp này không giải được dưới phối cảnh: hạ tiếp (bỏ bớt điểm) rồi thử lại
      }
    }
    if (!coLoiGiai) {
      // Hết cách với cỡ và mức: thu gọn lớp phủ của chính các công cụ (theo thứ tự đăng ký), rồi đo lại.
      const daThu = hoatDong.some((d) => d.thuGon?.());
      if (daThu && lanThu < SO_LAN_THU) requestAnimationFrame(() => giu(batBuoc, lanThu + 1, theNay));
      lanCuoi = null;
      return;
    }
    lanCuoi = ketQua;
    camGiu = camera();
    daGiu = new Set(hoatDong);
    if (ketQua && (ketQua.dx || ketQua.dy)) {
      vanTayHong = vanTay(); // không giải hết được: nhớ trạng thái để lần idle sau không giải lại y hệt
      return;
    }
    vanTayHong = '';
    // Đã dịch: đo lại sau một khung hình (địa hình 3D vừa nạp có thể làm dấu nhích đi).
    if (lanThu < SO_LAN_THU) requestAnimationFrame(() => giu(true, lanThu + 1, theNay));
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
  for (const su of ['rotateend', 'pitchend', 'resize'] as const) map.on(su, () => yeuCau(true));
  // Ô địa hình 3D nạp xong làm dấu nhích theo độ cao thật: đo lại khi bản đồ yên.
  map.on('idle', () => yeuCau(performance.now() - lucBatBuoc < BAT_BUOC_SAU_MS));

  const bo: BoGiu = {
    dangKy: (dt) => (ds.push(dt), dt),
    yeuCau,
    lanCuoi: () => lanCuoi,
  };
  boGiuTheoMap.set(map, bo);
  return bo;
}
