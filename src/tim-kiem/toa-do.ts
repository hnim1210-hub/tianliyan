// Phân tích tọa độ người dùng gõ vào ô tìm kiếm (thuần tính toán, không phụ thuộc trình duyệt/mạng).
// Ví dụ đời thường: như người đưa thư đọc địa chỉ viết tay – hiểu nhiều kiểu viết, nhưng địa chỉ
// sai thì nói rõ sai chỗ nào chứ không đoán bừa.
//
// Hỗ trợ:
//   thập phân      "22.3033, 103.775" · "22.3033 103.775" · "-22.3, 103.7" · "22,3033; 103,775" (dấu phẩy thập phân)
//   thập phân+NSEW "22.3033N 103.775E" · "N22.3033 E103.775" · "103.775E, 22.3033N" (có chữ thì thứ tự tự do)
//   độ-phút-giây   22°18'11"N 103°46'31"E · 22 18 11 N 103 46 31 E · N22°18′11″ E103°46′31″ · 22°18.5'N 103°46.5'E
// Không có chữ N/S/E/W thì thứ tự luôn là: vĩ độ trước, kinh độ sau; số âm = Nam / Tây.
import { VI_DO_TOI_DA } from '../cao-do/doc-cao-do.ts';

export type KetQuaToaDo =
  | { kieu: 'ok'; lat: number; lng: number }
  | { kieu: 'loi'; thongBao: string }
  | { kieu: 'khong-phai' }; // không giống tọa độ → để dịch vụ tìm tên xử lý

const VI_DO_HIEN = String(VI_DO_TOI_DA.toFixed(2)).replace('.', ',');

/** Chuẩn hoá các ký tự độ/phút/giây "đẹp" của bàn phím điện thoại về dạng đơn giản. */
function chuanHoa(s: string): string {
  return s
    .replace(/[º˚]/g, '°')
    .replace(/[′’‘`´]/g, "'")
    .replace(/[″”“]/g, '"')
    .replace(/''/g, '"')
    .replace(/[−–—]/g, '-')
    .trim();
}

interface Nua {
  chu: 'N' | 'S' | 'E' | 'W' | null;
  con: string; // phần số + ký hiệu độ/phút/giây, đã bỏ chữ hướng
}

/** Tách chuỗi thành hai nửa (nửa vĩ, nửa kinh – chưa biết thứ tự nếu có chữ hướng). */
function tachHaiNua(s: string): [string, string] | string {
  const chu = [...s.matchAll(/[NSEWnsew]/g)];
  // Ký hiệu khoa học (1e3) không phải tọa độ: nói rõ thay vì báo thiếu chữ hướng.
  if (chu.length !== 2 && /\d[eE][+-]?\d/.test(s))
    return 'Không dùng ký hiệu khoa học như 1e3; hãy viết số thường (ví dụ 22.3033, 103.775).';
  if (chu.length === 2) {
    const coSo = (x: string) => /\d/.test(x);
    // Kiểu hậu tố "22N 103E": cắt sau chữ thứ nhất; mỗi nửa kết thúc bằng chữ, phần còn lại có số.
    const c1 = chu[0].index! + 1;
    const hauA = s.slice(0, c1);
    const hauB = s.slice(c1).replace(/^\s*[,;]/, '');
    const hau =
      /[NSEWnsew]$/.test(hauA) && coSo(hauA.slice(0, -1)) && /[NSEWnsew]\s*$/.test(hauB) && coSo(hauB.replace(/[NSEWnsew]\s*$/, ''));
    // Kiểu tiền tố "N22 E103": cắt trước chữ thứ hai; mỗi nửa bắt đầu bằng chữ, phần còn lại có số.
    const c2 = chu[1].index!;
    const tienA = s.slice(0, c2).replace(/[,;]\s*$/, '');
    const tienB = s.slice(c2);
    const tien = /^[NSEWnsew]/.test(tienA) && coSo(tienA.slice(1)) && /^[NSEWnsew]/.test(tienB) && coSo(tienB.slice(1));
    if (hau) return [hauA.trim(), hauB.trim()];
    if (tien) return [tienA.trim(), tienB.trim()];
    return 'Hai chữ hướng phải cùng một kiểu: đều đứng trước số (N22 E103) hoặc đều đứng sau số (22N 103E), không trộn lẫn.';
  }
  if (chu.length !== 0) return 'Cần đủ hai chữ hướng (N hoặc S cho vĩ độ, E hoặc W cho kinh độ), hoặc không dùng chữ nào.';

  if (s.includes(';')) {
    const p = s.split(';');
    if (p.length === 2) return [p[0].trim(), p[1].trim()];
    return 'Chỉ nhập hai giá trị: vĩ độ và kinh độ.';
  }
  const soPhay = (s.match(/,/g) ?? []).length;
  if (soPhay === 1) {
    // "10,5": một dấu phẩy, không khoảng trắng, không dấu chấm → có thể là một số thập phân (10,5), không đoán.
    if (!/\s/.test(s) && !s.includes('.'))
      return `"${s}" chỉ có một dấu phẩy và không có khoảng trắng nên không rõ là một số thập phân hay hai số. Hãy nhập cả vĩ độ và kinh độ, cách nhau bằng dấu phẩy rồi khoảng trắng (ví dụ 22, 103) hoặc dấu chấm phẩy.`;
    const [a, b] = s.split(',');
    return [a.trim(), b.trim()];
  }
  if (soPhay > 1) {
    // Dấu phẩy thập phân kiểu "22,3033, 103,775": cắt ở dấu phẩy có khoảng trắng theo sau.
    const p = s.split(/,\s+/);
    if (p.length === 2) return [p[0].trim(), p[1].trim()];
    // "22,3033 103,775": cắt ở khoảng trắng.
    const q = s.split(/\s+/);
    if (q.length === 2) return [q[0], q[1]];
    return 'Chỉ nhập hai giá trị: vĩ độ và kinh độ.';
  }
  // Không có dấu phẩy/chấm phẩy: chia đôi theo số thành phần (2, 4 hoặc 6 số).
  const so = s.match(/\d+(?:\.\d+)?/g) ?? [];
  if (![2, 4, 6].includes(so.length)) return 'Cần hai giá trị: vĩ độ rồi kinh độ (ví dụ 22.3033, 103.775).';
  // Cắt ngay trước số đầu tiên của nửa sau (nửa sau bắt đầu ở số thứ so.length/2).
  let dem = 0;
  for (const m of s.matchAll(/-?\d+(?:\.\d+)?/g)) {
    if (dem === so.length / 2) return [s.slice(0, m.index).trim(), s.slice(m.index).trim()];
    dem++;
  }
  return 'Cần hai giá trị: vĩ độ rồi kinh độ.';
}

/** Đọc một nửa (ví dụ `22°18'11"` hoặc `22.3033`) → số độ thập phân có dấu, hoặc chuỗi lỗi. */
function docNua(nua: string, tenTruc: string, coChuHuong: boolean): number | string {
  const am = nua.startsWith('-');
  if (am && coChuHuong) return `${tenTruc}: đã dùng chữ hướng (N/S/E/W) thì không dùng dấu trừ.`;
  const thanTrong = (am ? nua.slice(1) : nua.replace(/^\+/, '')).trim();
  if (thanTrong === '') return `${tenTruc}: thiếu giá trị.`;
  // Ngữ pháp chặt: độ[°] [phút['] [giây["]]]; mỗi số phải bắt đầu bằng chữ số (viết 0.5, không viết .5).
  const SO = String.raw`(\d+(?:[.,]\d+)?)`;
  const m = new RegExp(`^${SO}\\s*°?(?:\\s*${SO}\\s*'?(?:\\s*${SO}\\s*"?)?)?$`).exec(thanTrong);
  if (!m) {
    const coKyHieu = /[°'"]/.test(thanTrong);
    return coKyHieu
      ? `${tenTruc}: ký hiệu độ ° / phút ' / giây " phải đúng thứ tự (độ, rồi phút, rồi giây), mỗi số một ký hiệu. Không đọc được "${nua}".`
      : `${tenTruc}: không đọc được "${nua}". Số lẻ viết dạng 0.5 (có chữ số trước dấu chấm), không dùng ký tự lạ.`;
  }
  const gt = m.slice(1).filter((x) => x !== undefined).map((x) => Number(x.replace(',', '.')));
  // Chỉ thành phần cuối được có phần lẻ (22°18.5' hợp lệ, 22.5°18' thì không).
  for (let i = 0; i < gt.length - 1; i++)
    if (!Number.isInteger(gt[i])) return `${tenTruc}: chỉ số cuối cùng (độ, phút hoặc giây) được có phần thập phân.`;
  for (let i = 1; i < gt.length; i++)
    if (gt[i] >= 60) return `${tenTruc}: ${i === 1 ? 'phút' : 'giây'} phải nhỏ hơn 60.`;
  const dd = gt.reduce((t, x, i) => t + x / 60 ** i, 0);
  return am ? -dd : dd;
}

function docChuHuong(s: string): Nua {
  const m = s.match(/[NSEWnsew]/);
  if (!m) return { chu: null, con: s.trim() };
  return { chu: m[0].toUpperCase() as Nua['chu'], con: s.replace(m[0], ' ').replace(/\s+/g, ' ').trim() };
}

/**
 * Phân tích chuỗi người dùng gõ.
 * - `ok`: tọa độ hợp lệ (đã kiểm phạm vi bản đồ).
 * - `loi`: trông giống tọa độ nhưng sai (kèm câu giải thích tiếng Việt).
 * - `khong-phai`: không giống tọa độ → coi là tên địa điểm.
 */
export function phanTichToaDo(vao: string): KetQuaToaDo {
  const s = chuanHoa(vao);
  if (!/\d/.test(s)) return { kieu: 'khong-phai' };
  // Chữ cái ngoài N/S/E/W → là tên địa điểm có chứa số (ví dụ "Quốc lộ 6", "123 Nguyễn Trãi").
  if (/[^\d\s.,;°'"+\-NSEWnsew]/.test(s)) return { kieu: 'khong-phai' };
  // Bắt đầu bằng chữ N/S/E/W rồi tới chữ khác (ví dụ "Sa Pa 2")? Đã loại ở trên. "N 5" thì rơi xuống dưới → lỗi rõ ràng.

  const hai = tachHaiNua(s);
  if (typeof hai === 'string') return { kieu: 'loi', thongBao: hai };
  const [a, b] = hai;
  const na = docChuHuong(a);
  const nb = docChuHuong(b);
  const coChu = na.chu !== null || nb.chu !== null;
  if (coChu && (na.chu === null || nb.chu === null))
    return { kieu: 'loi', thongBao: 'Nếu dùng chữ hướng thì cả vĩ độ lẫn kinh độ đều phải có chữ (N/S và E/W).' };

  let phanVi = na;
  let phanKinh = nb;
  if (coChu) {
    const laVi = (c: Nua['chu']) => c === 'N' || c === 'S';
    if (laVi(na.chu) === laVi(nb.chu))
      return { kieu: 'loi', thongBao: 'Cần một chữ N hoặc S (vĩ độ) và một chữ E hoặc W (kinh độ).' };
    if (!laVi(na.chu)) [phanVi, phanKinh] = [nb, na];
  }

  const vi = docNua(phanVi.con, 'Vĩ độ', coChu);
  if (typeof vi === 'string') return { kieu: 'loi', thongBao: vi };
  const kinh = docNua(phanKinh.con, 'Kinh độ', coChu);
  if (typeof kinh === 'string') return { kieu: 'loi', thongBao: kinh };
  const lat = phanVi.chu === 'S' ? -vi : vi;
  const lng = phanKinh.chu === 'W' ? -kinh : kinh;

  if (Math.abs(lat) > VI_DO_TOI_DA) {
    const goiY =
      !coChu && Math.abs(lat) <= 180 && Math.abs(lng) <= 90
        ? ' Có thể bạn nhập kinh độ trước? Thứ tự đúng là vĩ độ rồi kinh độ.'
        : '';
    return {
      kieu: 'loi',
      thongBao: `Vĩ độ ${fmt(lat)}° nằm ngoài phạm vi bản đồ (từ −${VI_DO_HIEN}° đến ${VI_DO_HIEN}°).${goiY}`,
    };
  }
  if (Math.abs(lng) > 180)
    return { kieu: 'loi', thongBao: `Kinh độ ${fmt(lng)}° nằm ngoài phạm vi (từ −180° đến 180°).` };
  return { kieu: 'ok', lat, lng };
}

function fmt(n: number): string {
  return String(Math.round(n * 1e6) / 1e6).replace('.', ',');
}

/** Hiển thị tọa độ gọn, cùng kiểu với ô nhập: `22.30306°N 103.77528°E`. */
export function dinhDangToaDo(lat: number, lng: number): string {
  const v = `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'}`;
  const k = `${Math.abs(lng).toFixed(5)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${v} ${k}`;
}
