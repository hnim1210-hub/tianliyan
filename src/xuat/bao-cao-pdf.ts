// Báo cáo PDF A4 tiếng Việt (GOAL C5) – dựng bằng pdf-lib, nhúng phông Noto Sans (đủ dấu tiếng Việt). Không phụ thuộc DOM
// (màu, cỡ chữ truyền vào từ token), chạy được trong Node để test.
// Ví dụ đời thường: thợ sắp chữ – nhận phiếu kết quả + ảnh, sắp lên giấy A4, hết trang thì sang trang mới.
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb as taoMau, type PDFFont, type PDFImage, type PDFPage, type RGB } from 'pdf-lib';
import { CHU_BO_QUA, mucThongTin, type NoiDungXuat } from './noi-dung-xuat.ts';

export interface AnhPdf {
  bytes: Uint8Array;
  loai: 'png' | 'jpg';
}

/** Kiểu chữ/màu của bản in (đọc từ token `--xuat-*` – giấy trắng, không đổi theo giao diện tối). Cỡ theo pt. */
export interface KieuPdf {
  chu: string;
  chuPhu: string;
  vien: string;
  nhan: string;
  coTieuDe: number;
  coMuc: number;
  coChu: number;
  coChuNho: number;
  /** Lề trang (pt). */
  le: number;
}

export interface DauVaoPdf {
  nd: NoiDungXuat;
  anh2d: AnhPdf;
  anh3d: AnhPdf;
  anhMatCat: AnhPdf | null;
  phong: { thuong: Uint8Array; dam: Uint8Array };
  kieu: KieuPdf;
}

const A4: [number, number] = [595.28, 841.89];
const DONG = 1.35; // hệ số chiều cao dòng

function mauHex(hex: string): RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()) ?? /^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex.trim());
  if (!m) throw new Error(`Màu token không hợp lệ cho PDF: ${hex}`);
  const h = m.length === 4 ? m.slice(1).map((c) => c + c).join('') : m[1];
  return taoMau(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
}

/** Ngắt dòng theo bề rộng (từ quá dài thì cắt theo ký tự). Giữ xuống dòng có sẵn. */
export function ngatDong(chu: string, font: PDFFont, co: number, rong: number): string[] {
  const kq: string[] = [];
  for (const doan of chu.normalize('NFC').split('\n')) {
    let dong = '';
    for (const tu of doan.split(' ')) {
      const thu = dong ? `${dong} ${tu}` : tu;
      if (font.widthOfTextAtSize(thu, co) <= rong) {
        dong = thu;
        continue;
      }
      if (dong) kq.push(dong);
      dong = '';
      let manh = '';
      for (const kt of tu) {
        if (font.widthOfTextAtSize(manh + kt, co) > rong && manh) {
          kq.push(manh);
          manh = '';
        }
        manh += kt;
      }
      dong = manh;
    }
    kq.push(dong);
  }
  return kq;
}

export async function taoPdf(v: DauVaoPdf): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const thuong = await pdf.embedFont(v.phong.thuong, { subset: false });
  const dam = await pdf.embedFont(v.phong.dam, { subset: false });
  const k = v.kieu;
  const mau = { chu: mauHex(k.chu), phu: mauHex(k.chuPhu), vien: mauHex(k.vien), nhan: mauHex(k.nhan) };
  const nd = v.nd;
  pdf.setTitle(`Báo cáo khảo sát${nd.ten ? ' – ' + nd.ten : ''}`);
  pdf.setLanguage('vi');
  pdf.setCreator('Tianliyan');
  pdf.setProducer('Tianliyan (pdf-lib)');
  pdf.setCreationDate(nd.luc);

  const rongND = A4[0] - 2 * k.le;
  let trang: PDFPage = pdf.addPage(A4);
  let y = A4[1] - k.le;
  const trangMoi = () => {
    trang = pdf.addPage(A4);
    y = A4[1] - k.le;
  };
  const canCho = (h: number) => {
    if (y - h < k.le) trangMoi();
  };
  const viet = (chu: string, o: { font?: PDFFont; co?: number; mau?: RGB; x?: number; rong?: number; giuKhoi?: boolean } = {}) => {
    const font = o.font ?? thuong, co = o.co ?? k.coChu, x = o.x ?? k.le, rong = o.rong ?? rongND;
    const dong = ngatDong(chu, font, co, rong);
    if (o.giuKhoi) canCho(dong.length * co * DONG);
    for (const d of dong) {
      canCho(co * DONG);
      y -= co * DONG;
      trang.drawText(d, { x, y: y + co * 0.28, size: co, font, color: o.mau ?? mau.chu });
    }
  };
  const khoang = (h: number) => (y -= h);
  const tieuDeMuc = (chu: string, giuThem = 0) => {
    canCho(k.coMuc * DONG * 3 + giuThem); // không để tiêu đề mồ côi ở cuối trang (giuThem: chừa chỗ cho ảnh đi liền tiêu đề)
    khoang(k.coMuc * 0.6);
    viet(chu, { font: dam, co: k.coMuc, mau: mau.nhan });
    trang.drawLine({ start: { x: k.le, y: y - 2 }, end: { x: A4[0] - k.le, y: y - 2 }, thickness: 0.6, color: mau.vien });
    khoang(4);
  };
  const cotNhan = 150;
  /** Chiều cao một hàng nhãn – giá trị (pt). */
  const caoHang = (nhan: string, giaTri: string) =>
    Math.max(ngatDong(nhan, thuong, k.coChu, cotNhan - 8).length, ngatDong(giaTri, thuong, k.coChu, rongND - cotNhan).length) * k.coChu * DONG;
  const hang = (nhan: string, giaTri: string) => {
    const dongNhan = ngatDong(nhan, thuong, k.coChu, cotNhan - 8);
    const dongGt = ngatDong(giaTri, thuong, k.coChu, rongND - cotNhan);
    const n = Math.max(dongNhan.length, dongGt.length);
    canCho(n * k.coChu * DONG);
    for (let i = 0; i < n; i++) {
      y -= k.coChu * DONG;
      const yc = y + k.coChu * 0.28;
      if (dongNhan[i]) trang.drawText(dongNhan[i], { x: k.le, y: yc, size: k.coChu, font: thuong, color: mau.phu });
      if (dongGt[i]) trang.drawText(dongGt[i], { x: k.le + cotNhan, y: yc, size: k.coChu, font: thuong, color: mau.chu });
    }
  };
  const nhung = (a: AnhPdf) => (a.loai === 'png' ? pdf.embedPng(a.bytes) : pdf.embedJpg(a.bytes));
  const coAnh = (anh: PDFImage, caoToiDa: number, chuThich: string[]) => {
    const tl = Math.min(rongND / anh.width, caoToiDa / anh.height);
    const hChu = chuThich.reduce((s, c) => s + ngatDong(c, thuong, k.coChuNho, rongND).length, 0) * k.coChuNho * DONG;
    return { w: anh.width * tl, h: anh.height * tl, tong: anh.height * tl + hChu + 6 };
  };
  const veAnh = (anh: PDFImage, caoToiDa: number, chuThich: string[]) => {
    const { w, h, tong } = coAnh(anh, caoToiDa, chuThich);
    canCho(tong);
    y -= h;
    trang.drawImage(anh, { x: k.le + (rongND - w) / 2, y, width: w, height: h });
    trang.drawRectangle({ x: k.le + (rongND - w) / 2, y, width: w, height: h, borderColor: mau.vien, borderWidth: 0.6 });
    khoang(3);
    for (const c of chuThich) viet(c, { co: k.coChuNho, mau: mau.phu });
  };

  // --- Đầu trang
  viet('Báo cáo khảo sát địa hình', { font: dam, co: k.coTieuDe });
  if (nd.ten) viet(nd.ten, { font: dam, co: k.coMuc });
  viet('Tianliyan – mô phỏng địa hình cho phong thủy', { co: k.coChuNho, mau: mau.phu });

  const muc = mucThongTin(nd);
  const [viTri, ...conLai] = muc;
  const laBan = conLai.filter((m) => m.tieuDe.startsWith('Hướng'));
  const sau = conLai.filter((m) => !m.tieuDe.startsWith('Hướng'));
  for (const m of [viTri, ...laBan]) {
    tieuDeMuc(m.tieuDe);
    for (const [a, b] of m.dong) hang(a, b);
  }
  if (nd.ghiChu.trim()) {
    tieuDeMuc('Ghi chú');
    viet(nd.ghiChu.trim());
  }

  // --- Ảnh 2D, 3D (chú thích ghi nguồn ngay dưới ảnh, không đè lên ảnh)
  const chuThichAnh = [`Nguồn: ${nd.ghiNguon.join(' · ')}`];
  const [a2, a3] = await Promise.all([nhung(v.anh2d), nhung(v.anh3d)]);
  tieuDeMuc('Bản đồ 2D (nhìn thẳng xuống)', coAnh(a2, A4[1] * 0.42, chuThichAnh).tong);
  veAnh(a2, A4[1] * 0.42, chuThichAnh);
  tieuDeMuc('Bản đồ 3D (địa hình nổi)', coAnh(a3, A4[1] * 0.42, chuThichAnh).tong);
  veAnh(a3, A4[1] * 0.42, chuThichAnh);

  // --- Lô đất, mặt cắt
  const CHU_MAT_CAT = ['Trục đứng phóng đại để thấy dáng đất; dải xám = không có dữ liệu.'];
  for (const m of sau) {
    const laMatCat = m.tieuDe.startsWith('Mặt cắt');
    const anhMc = laMatCat && v.anhMatCat ? await nhung(v.anhMatCat) : null;
    // Mặt cắt: tiêu đề + số liệu + biểu đồ đi liền một khối (không tách trang). Lô đất nhiều góc thì để tự sang trang.
    const giu = laMatCat ? m.dong.reduce((t, [a, b]) => t + caoHang(a, b), 0) + (anhMc ? coAnh(anhMc, A4[1] * 0.3, CHU_MAT_CAT).tong + 4 : 0) : 0;
    tieuDeMuc(m.tieuDe, giu);
    for (const [a, b] of m.dong) hang(a, b);
    if (anhMc) {
      khoang(4);
      veAnh(anhMc, A4[1] * 0.3, CHU_MAT_CAT);
    }
  }

  // --- Ghi chú bản xuất, nguồn + giấy phép
  if (nd.boQua.length) {
    tieuDeMuc('Ghi chú về bản xuất');
    for (const b of nd.boQua) viet(`• ${CHU_BO_QUA[b]}`);
  }
  tieuDeMuc('Nguồn dữ liệu và giấy phép');
  for (const d of nd.ghiNguon) viet(`• ${d}`, { co: k.coChuNho });
  khoang(4);
  for (const d of nd.giayPhep) viet(`• ${d}`, { co: k.coChuNho, mau: mau.phu });
  viet('• Phông chữ Noto Sans – SIL Open Font License 1.1.', { co: k.coChuNho, mau: mau.phu });

  // --- Chân trang: số trang
  const ds = pdf.getPages();
  ds.forEach((p, i) => {
    const chu = `Trang ${i + 1}/${ds.length}`;
    p.drawText(chu, {
      x: A4[0] - k.le - thuong.widthOfTextAtSize(chu, k.coChuNho),
      y: k.le / 2,
      size: k.coChuNho,
      font: thuong,
      color: mau.phu,
    });
  });
  return pdf.save();
}
