// Biểu đồ mặt cắt (GOAL C2): dựng SVG từ dữ liệu mặt cắt. Phần dựng là hàm thuần (chuỗi SVG) → test bằng Node,
// dùng chung cho cả màn hình (màu = var(--token), tự đổi sáng/tối) và xuất ảnh PNG (màu đã đọc từ token).
// Ví dụ đời thường: cùng một bản vẽ, in ra giấy hay chiếu lên tường đều từ một bản gốc.
import { soNguyenNhomNghin } from '../tim-kiem/dinh-dang.ts';
import { dinhDangSoCaoDo } from '../tim-kiem/doc-moi-nhat.ts';
import { doanThieu, thongKe, type MatCat } from './tinh-mat-cat.ts';

const SO_1 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const SO_2 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 850 → "850 m"; 3250 → "3,25 km"; 12400 → "12,4 km". */
export function dinhDangKhoangCach(m: number): string {
  if (m < 1000) return `${soNguyenNhomNghin(m)} m`;
  return `${(m < 10_000 ? SO_2 : SO_1).format(m / 1000)} km`;
}

/** 3104.4 → "3 104 m": dùng đúng hàm của ô cao độ (GĐ1) – ngăn nghìn bằng khoảng trắng hẹp, cả app một kiểu. */
export const dinhDangCao = dinhDangSoCaoDo;

/** Nhãn trục cao độ: mốc trên cùng kèm đơn vị ("3 000 m"), các mốc khác chỉ số. */
function nhanTrucY(v: number, laTrenCung: boolean): string {
  return laTrenCung ? dinhDangCao(v) : soNguyenNhomNghin(v);
}

/** Mốc chia "đẹp" (1, 2, 5 × 10^k) phủ [a, b], khoảng `soMoc` mốc. */
export function mocDep(a: number, b: number, soMoc: number): number[] {
  if (!(b > a)) return [a];
  const tho = (b - a) / Math.max(1, soMoc);
  const mu = 10 ** Math.floor(Math.log10(tho));
  // Bước 1-2-5 cho số mốc gần `soMoc` nhất (làm tròn lên thẳng có thể chỉ còn 1 mốc).
  const soMocVoi = (s: number) => Math.floor(b / s) - Math.ceil(a / s) + 1;
  const buoc = [1, 2, 5, 10]
    .map((k) => k * mu)
    .reduce((tot, s) => (Math.abs(soMocVoi(s) - soMoc) < Math.abs(soMocVoi(tot) - soMoc) ? s : tot));
  const kq: number[] = [];
  for (let v = Math.ceil(a / buoc) * buoc; v <= b + buoc * 1e-9; v += buoc) kq.push(Math.round(v * 1e6) / 1e6);
  return kq;
}

export interface BoCuc {
  rong: number;
  cao: number;
  trai: number;
  phai: number;
  tren: number;
  duoi: number;
  yMin: number;
  yMax: number;
  tong: number;
  /** khoảng cách (m) → x (điểm ảnh) */
  x(d: number): number;
  /** cao độ (m) → y (điểm ảnh) */
  y(h: number): number;
  /** x (điểm ảnh) → khoảng cách (m), kẹp trong [0, tong] */
  d(x: number): number;
}

/** Tính bố cục: lề cho nhãn trục, thang đo hai trục. Trục cao độ chừa 5 % trên/dưới để đường không dính mép. */
export function taoBoCuc(mc: MatCat, rong: number, cao: number, coChu: number): BoCuc {
  const tk = thongKe(mc);
  let lo = tk ? tk.thapNhat.caoDo! : 0;
  let hi = tk ? tk.caoNhat.caoDo! : 1;
  if (hi - lo < 10) {
    const giua = (hi + lo) / 2;
    lo = giua - 5;
    hi = giua + 5;
  }
  const dem = (hi - lo) * 0.05;
  const yMin = lo - dem;
  const yMax = hi + dem;
  const moc = mocDep(yMin, yMax, 3);
  const nhanDaiNhat = Math.max(...moc.map((v, i) => nhanTrucY(v, i === moc.length - 1).length));
  const trai = Math.ceil(coChu * 0.62 * nhanDaiNhat + coChu * 0.6);
  const phai = Math.ceil(coChu * 0.6);
  // Hàng trên cùng để trống cho nhãn con trỏ (không đè nhãn trục, không đè đường cao độ).
  const tren = Math.ceil(coChu * 2);
  const duoi = Math.ceil(coChu * 1.6);
  const rongVe = Math.max(1, rong - trai - phai);
  const caoVe = Math.max(1, cao - tren - duoi);
  const tong = Math.max(mc.tongKhoangCach, 1e-9);
  return {
    rong,
    cao,
    trai,
    phai,
    tren,
    duoi,
    yMin,
    yMax,
    tong,
    x: (d) => trai + (d / tong) * rongVe,
    y: (h) => tren + ((yMax - h) / (yMax - yMin)) * caoVe,
    d: (x) => Math.min(tong, Math.max(0, ((x - trai) / rongVe) * tong)),
  };
}

/**
 * Hệ số phóng trục đứng của biểu đồ so với trục ngang (1 m cao chiếm gấp bao nhiêu lần 1 m ngang trên hình).
 * Biểu đồ luôn phải kéo giãn trục đứng để thấy dáng đất; ghi rõ để không đọc nhầm độ dốc trên hình là độ dốc thật.
 */
export function heSoPhongDung(bc: BoCuc): number {
  const pxMotMetDung = (bc.cao - bc.tren - bc.duoi) / (bc.yMax - bc.yMin);
  const pxMotMetNgang = (bc.rong - bc.trai - bc.phai) / bc.tong;
  return pxMotMetDung / pxMotMetNgang;
}

/** Màu/nét: trên màn là `var(--token)`, khi xuất ảnh là giá trị đã đọc từ token. */
export interface MauBieuDo {
  duong: string;
  vung: string;
  thieu: string;
  luoi: string;
  chu: string;
  chuPhu: string;
  /** Nền (chỉ khi xuất ảnh; trên màn để trong suốt, lấy nền của thẻ). */
  nen?: string;
  /** Nét đường cao độ (số, đơn vị điểm ảnh). */
  net: number;
  /** Bán kính chấm cao nhất/thấp nhất. */
  banKinh: number;
  /** Nét lưới, độ dài vạch chia trục ngang, nét viền chấm (điểm ảnh, từ token). */
  netLuoi: number;
  daiVach: number;
  netVienDiem: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const thoat = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Phần thân SVG (không gồm thẻ <svg>): lưới, nhãn trục, đoạn thiếu dữ liệu, vùng + đường cao độ, chấm cao nhất/thấp nhất. */
export function veThanSvg(mc: MatCat, bc: BoCuc, mau: MauBieuDo, coChu: number): string {
  const p: string[] = [];
  const chu = (x: number, y: number, s: string, neo: 'start' | 'middle' | 'end', m = mau.chuPhu) =>
    `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${neo}" font-size="${coChu}" style="fill:${m}">${thoat(s)}</text>`;
  const day = bc.cao - bc.duoi;
  if (mau.nen) p.push(`<rect width="${bc.rong}" height="${bc.cao}" style="fill:${mau.nen}"/>`);
  // Lưới + nhãn cao độ
  const moc = mocDep(bc.yMin, bc.yMax, 3);
  moc.forEach((v, i) => {
    const y = bc.y(v);
    p.push(`<line x1="${bc.trai}" x2="${bc.rong - bc.phai}" y1="${r1(y)}" y2="${r1(y)}" style="stroke:${mau.luoi}" stroke-width="${mau.netLuoi}"/>`);
    p.push(chu(bc.trai - coChu * 0.3, y + coChu * 0.35, nhanTrucY(v, i === moc.length - 1), 'end'));
  });
  // Nhãn khoảng cách: A ở đầu, B ở cuối, mốc giữa nếu không chen nhau.
  const yChu = day + coChu * 1.2;
  p.push(chu(bc.x(0), yChu, 'A', 'start', mau.chu));
  p.push(chu(bc.x(bc.tong), yChu, `B · ${dinhDangKhoangCach(bc.tong)}`, 'end', mau.chu));
  const chuB = (coChu * 0.62 * (4 + dinhDangKhoangCach(bc.tong).length));
  for (const v of mocDep(0, bc.tong, 4)) {
    const x = bc.x(v);
    if (x - bc.x(0) < coChu * 3 || bc.x(bc.tong) - x < chuB + coChu * 2) continue;
    p.push(`<line x1="${r1(x)}" x2="${r1(x)}" y1="${day}" y2="${day + mau.daiVach}" style="stroke:${mau.chuPhu}" stroke-width="${mau.netLuoi}"/>`);
    p.push(chu(x, yChu, dinhDangKhoangCach(v), 'middle'));
  }
  // Đoạn không có dữ liệu: dải xám suốt chiều cao, có chữ nếu đủ rộng.
  for (const [tu, den] of doanThieu(mc)) {
    const x0 = bc.x(tu);
    const w = Math.max(1, bc.x(den) - x0);
    p.push(`<rect x="${r1(x0)}" y="${bc.tren}" width="${r1(w)}" height="${r1(day - bc.tren)}" style="fill:${mau.thieu}"><title>Không có dữ liệu cao độ</title></rect>`);
    if (w > coChu * 9) p.push(chu(x0 + w / 2, (bc.tren + day) / 2, 'Không có dữ liệu', 'middle', mau.chu));
  }
  // Vùng + đường cao độ, tách tại các điểm thiếu dữ liệu.
  let doan: string[] = [];
  const dong = () => {
    if (doan.length === 0) return;
    const dauX = doan[0].split(',')[0];
    const cuoiX = doan[doan.length - 1].split(',')[0];
    p.push(`<path d="M${dauX},${day} L${doan.join(' L')} L${cuoiX},${day} Z" style="fill:${mau.vung}"/>`);
    p.push(
      `<path d="M${doan.join(' L')}" fill="none" style="stroke:${mau.duong}" stroke-width="${mau.net}" stroke-linejoin="round" stroke-linecap="round"/>`,
    );
    doan = [];
  };
  for (const d of mc.diem) {
    if (d.caoDo === null) dong();
    else doan.push(`${r1(bc.x(d.d))},${r1(bc.y(d.caoDo))}`);
  }
  dong();
  // Chấm cao nhất / thấp nhất (viền màu nền để nổi trên đường).
  const tk = thongKe(mc);
  if (tk)
    for (const [d, ten] of [[tk.caoNhat, 'Cao nhất'], [tk.thapNhat, 'Thấp nhất']] as const)
      p.push(
        `<circle cx="${r1(bc.x(d.d))}" cy="${r1(bc.y(d.caoDo!))}" r="${mau.banKinh}" style="fill:${mau.duong};stroke:${mau.nen ?? 'var(--mau-be-mat)'}" stroke-width="${mau.netVienDiem}"><title>${ten}: ${dinhDangCao(d.caoDo!)}</title></circle>`,
      );
  return p.join('');
}

/** SVG hoàn chỉnh (để xuất ảnh: kèm xmlns, kích thước cố định, phông chữ). */
export function taoSvgMatCat(mc: MatCat, rong: number, cao: number, mau: MauBieuDo, coChu: number, phongChu: string): string {
  const bc = taoBoCuc(mc, rong, cao, coChu);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${rong}" height="${cao}" viewBox="0 0 ${rong} ${cao}" ` +
    `font-family="${thoat(phongChu)}">${veThanSvg(mc, bc, mau, coChu)}</svg>`
  );
}
