// VÙNG TRỐNG của bản đồ: phần màn hình không bị thẻ, thông báo, ghi chú, nút bản đồ che.
// Dùng chung cho mọi thứ cần luôn nhìn thấy trên bản đồ (la bàn – Q1, đường mặt cắt + dấu – Q2).
// `timDichChuyen`, `phongQuanh`, `HinhChuNhat`: CHÉP NGUYÊN từ src/la-ban/vung-trong.ts của Q1 (nhánh claude/q1-la-ban,
// 1775ede) để GM gộp thành một module (Q1 giữ `chonCoVaDichChuyen` riêng cho việc co la bàn).
// Ví dụ đời thường: đặt tấm bản vẽ lên bàn đầy giấy tờ – đẩy tấm bản vẽ ít nhất có thể sao cho phần quan trọng
// không bị tờ nào đè lên.
import type { LngLatLike, Map as BanDo } from 'maplibre-gl';
export interface HinhChuNhat {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const chongNhau = (a: HinhChuNhat, b: HinhChuNhat) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const gop = (ds: HinhChuNhat[]): HinhChuNhat => ({
  left: Math.min(...ds.map((r) => r.left)),
  top: Math.min(...ds.map((r) => r.top)),
  right: Math.max(...ds.map((r) => r.right)),
  bottom: Math.max(...ds.map((r) => r.bottom)),
});
const doi = (r: HinhChuNhat, dx: number, dy: number) => ({
  left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy,
});

/**
 * Tìm dịch chuyển (dx, dy) nhỏ nhất đưa phần cần thấy ra vùng trống: nằm trong khung (cách mép `le`) và không chồng vật cản
 * nào (cách `le`). Thử lần lượt các mức ưu tiên (ví dụ: [vòng ngoài + tay nắm], rồi [tâm + tay nắm], rồi [tâm]); mức đầu tiên
 * làm được thì dùng. Không chồng sẵn → {0, 0}. Không mức nào làm được → null (màn quá nhỏ: để nguyên).
 */
export function timDichChuyen(
  mucUuTien: HinhChuNhat[][],
  vatCan: HinhChuNhat[],
  khung: HinhChuNhat,
  le: number,
): { dx: number; dy: number; muc: number } | null {
  const can = vatCan.map((o) => ({ left: o.left - le, top: o.top - le, right: o.right + le, bottom: o.bottom + le }));
  for (let muc = 0; muc < mucUuTien.length; muc++) {
    const T = gop(mucUuTien[muc]);
    const hopLe = (dx: number, dy: number) => {
      const r = doi(T, dx, dy);
      return r.left >= khung.left + le && r.right <= khung.right - le && r.top >= khung.top + le &&
        r.bottom <= khung.bottom - le && !can.some((o) => chongNhau(r, o));
    };
    if (hopLe(0, 0)) return { dx: 0, dy: 0, muc };
    // Ứng viên: sát mép từng vật cản / mép khung theo mỗi trục; thử mọi cặp, lấy dịch chuyển ngắn nhất.
    const ungVienX = new Set([0, khung.left + le - T.left, khung.right - le - T.right]);
    const ungVienY = new Set([0, khung.top + le - T.top, khung.bottom - le - T.bottom]);
    for (const o of can) {
      ungVienX.add(o.right - T.left).add(o.left - T.right);
      ungVienY.add(o.bottom - T.top).add(o.top - T.bottom);
    }
    let tot: { dx: number; dy: number } | null = null;
    for (const dx of ungVienX)
      for (const dy of ungVienY)
        if (hopLe(dx, dy) && (!tot || Math.hypot(dx, dy) < Math.hypot(tot.dx, tot.dy))) tot = { dx, dy };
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

// ---------- Phần DOM (đo lớp phủ thật trên màn) ----------

/** Lớp phủ đè lên bản đồ (khớp LOP_PHU của Q1; riêng khu trên đo từng thẻ con, vì khe/thanh trải hết bề ngang khu trên). */
const LOP_PHU_GOC = [
  '.maplibregl-ctrl-top-right > *',
  '.maplibregl-ctrl-top-left > *',
  '.maplibregl-ctrl-bottom-right > *',
  '.maplibregl-ctrl-bottom-left > *',
  '#phien-ban',
];

const hienThat = (e: HTMLElement) => !!e.offsetParent && !e.hidden && e.offsetWidth > 0 && e.offsetHeight > 0;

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

/** Số lần đo lại sau mỗi lần dịch/thu nhỏ (3D nghiêng: dịch theo điểm ảnh không chính xác ngay lần đầu). */
const SO_LAN_THU = 4;

export interface TuyChonGiuTrong {
  /** Bán kính (điểm ảnh) quanh mỗi điểm cũng phải lộ ra (ví dụ nửa cỡ dấu). */
  banKinh: number;
  /** Cho phép thu nhỏ bản đồ khi các điểm không vừa vùng trống (mặc định chỉ dịch). */
  thuNho?: boolean;
  /** Thời gian chuyển cảnh (ms). */
  thoiGian?: number;
  /** Gọi khi đã thử hết (dịch, thu nhỏ) mà vẫn không vừa vùng trống – nơi gọi có thể thu gọn lớp phủ của mình rồi thử lại. */
  khiKhongVua?: () => void;
}

/**
 * Dịch (và nếu cần, thu nhỏ) bản đồ ít nhất để mọi điểm trong `diem` nằm trong vùng trống.
 * Trả false nếu màn quá nhỏ, không làm được (để nguyên).
 * Ví dụ đời thường: kéo tờ bản đồ trên bàn sao cho hai cái đinh ghim không bị cuốn sổ đè lên.
 */
export function giuDiemTrongVungTrong(map: BanDo, diem: LngLatLike[], tc: TuyChonGiuTrong, lanThu = 0): boolean {
  if (!diem.length) return true;
  const c = map.getContainer().getBoundingClientRect();
  const khung = { left: c.left, top: c.top, right: c.right, bottom: c.bottom };
  const le = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--khoang-2')) || 0;
  const diemMan = diem.map((d) => {
    const p = map.project(d);
    return { x: p.x + c.left, y: p.y + c.top };
  });
  const T = {
    left: Math.min(...diemMan.map((p) => p.x)) - tc.banKinh,
    right: Math.max(...diemMan.map((p) => p.x)) + tc.banKinh,
    top: Math.min(...diemMan.map((p) => p.y)) - tc.banKinh,
    bottom: Math.max(...diemMan.map((p) => p.y)) + tc.banKinh,
  };
  const vatCan = layVatCan();
  const thoiGian = tc.thoiGian ?? 300;
  const kq = timDichChuyen([[T]], vatCan, khung, le);
  if (kq) {
    if (kq.dx || kq.dy) {
      // Dịch theo điểm ảnh màn hình chỉ đúng ở 2D; khi nghiêng 3D, phối cảnh làm điểm đi lệch → dịch xong đo lại,
      // lặp tới khi lộ hết hoặc hết số lần (Q1 cũng gặp).
      if (lanThu < SO_LAN_THU) map.once('moveend', () => giuDiemTrongVungTrong(map, diem, tc, lanThu + 1));
      map.panBy([-kq.dx, -kq.dy], { duration: thoiGian });
    }
    return true;
  }
  if (!tc.thuNho || lanThu >= SO_LAN_THU) {
    tc.khiKhongVua?.();
    return false;
  }
  // Thu nhỏ quanh tâm nhóm điểm theo từng nấc ×0,8 cho tới khi vừa; thu xong đo lại (ở 3D phối cảnh làm co không đều).
  const tam = { x: (T.left + T.right) / 2, y: (T.top + T.bottom) / 2 };
  const loi = { left: T.left + tc.banKinh, right: T.right - tc.banKinh, top: T.top + tc.banKinh, bottom: T.bottom - tc.banKinh };
  for (let f = 0.8; f > 0.02; f *= 0.8) {
    const r = phongQuanh(loi, tam, f);
    const nho = { left: r.left - tc.banKinh, right: r.right + tc.banKinh, top: r.top - tc.banKinh, bottom: r.bottom + tc.banKinh };
    if (!timDichChuyen([[nho]], vatCan, khung, le)) continue;
    map.easeTo({ zoom: map.getZoom() + Math.log2(f), around: map.unproject([tam.x - c.left, tam.y - c.top]), duration: thoiGian });
    map.once('moveend', () => giuDiemTrongVungTrong(map, diem, tc, lanThu + 1));
    return true;
  }
  tc.khiKhongVua?.();
  return false;
}
