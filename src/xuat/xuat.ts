// Phần XUẤT của thẻ "Hồ sơ" (GOAL C5): tên + ghi chú (in vào bản xuất) → "Ảnh PNG" / "Báo cáo PDF" → xong thì "Tải về" / "Chia sẻ"
// (Web Share trên tablet). Phần nặng (pdf-lib, phông, bản đồ phụ) nằm ở tao-ban-xuat.ts, tải khi bấm.
// Ví dụ đời thường: quầy in ảnh – điền tên khách, chọn in ảnh hay in hồ sơ, đợi máy in xong rồi nhận tệp hoặc gửi đi.
import type { Map as BanDo } from 'maplibre-gl';
import { chiaSe, coTheChiaSe, taiVe } from './luu-tep.ts';

const tao = <K extends keyof HTMLElementTagNameMap>(ten: K, lop = '', chu?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(ten);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};
export const taoNut = (chu: string, id: string, khiBam: () => void) => {
  const b = tao('button', 'nut', chu);
  b.type = 'button';
  b.dataset.id = id;
  b.addEventListener('click', khiBam);
  return b;
};

export interface PhanXuat {
  /** Khối giao diện (đặt vào thẻ Hồ sơ). */
  phan: HTMLElement;
  /** Điền sẵn tên + ghi chú (ví dụ sau khi "Bay tới" một điểm khảo sát). */
  ganThongTin(ten: string, ghiChu: string): void;
}

/** Tạo phần xuất (không có nút/thẻ riêng – nằm trong thẻ Hồ sơ). */
export function taoPhanXuat(map: BanDo, khiDoiCo: () => void = () => {}): PhanXuat {
  const the = tao('section', 'q3-phan');
  the.setAttribute('aria-label', 'Xuất ảnh PNG, báo cáo PDF');
  const dau = tao('h3', 'q3-tieu-de-phan', 'Xuất ảnh / báo cáo');
  const oTen = tao('input', 'o-nhap');
  oTen.type = 'text';
  oTen.maxLength = 120;
  oTen.placeholder = 'Tên (in trên bản xuất, không bắt buộc)';
  oTen.setAttribute('aria-label', 'Tên in trên bản xuất');
  oTen.dataset.id = 'xuat-ten';
  const oGhiChu = tao('textarea', 'o-nhap q3-ghi-chu');
  oGhiChu.maxLength = 4000;
  oGhiChu.placeholder = 'Ghi chú (in trong báo cáo PDF)';
  oGhiChu.setAttribute('aria-label', 'Ghi chú in trong báo cáo PDF');
  oGhiChu.dataset.id = 'xuat-ghi-chu';
  const hangNut = tao('div', 'q3-hang-nut');
  const nutPng = taoNut('Ảnh PNG', 'xuat-png', () => void chay('png'));
  const nutPdf = taoNut('Báo cáo PDF', 'xuat-pdf', () => void chay('pdf'));
  hangNut.append(nutPng, nutPdf);
  const tin = tao('div', 'chu-phu q3-tin xu-tin');
  tin.setAttribute('role', 'status');
  tin.setAttribute('aria-live', 'polite');
  tin.textContent = 'Bản xuất chỉ dùng dữ liệu được phép thương mại (Copernicus, OpenStreetMap, Esri).';
  const hangKetQua = tao('div', 'q3-hang-nut');
  hangKetQua.hidden = true;
  const nutTai = taoNut('Tải về', 'xuat-tai', () => ketQua && taiVe(ketQua.blob, ketQua.tenTep));
  const nutChiaSe = taoNut('Chia sẻ', 'xuat-chia-se', () => {
    if (ketQua) void chiaSe(ketQua.blob, ketQua.tenTep).catch((e: Error) => datTin(`Không chia sẻ được: ${e.message}. Hãy "Tải về".`, true));
  });
  hangKetQua.append(nutTai, nutChiaSe);
  the.append(dau, oTen, oGhiChu, hangNut, tin, hangKetQua);

  let ketQua: { blob: Blob; tenTep: string } | null = null;
  let dangChay = false;

  function datTin(chu: string, loi = false) {
    tin.textContent = chu;
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }
  async function chay(loai: 'png' | 'pdf') {
    if (dangChay) return;
    dangChay = true;
    ketQua = null;
    hangKetQua.hidden = true;
    nutPng.disabled = nutPdf.disabled = true;
    datTin(loai === 'pdf' ? 'Đang chuẩn bị báo cáo PDF…' : 'Đang chuẩn bị ảnh PNG…');
    try {
      const m = await import('./tao-ban-xuat.ts');
      const tt = { ten: oTen.value, ghiChu: oGhiChu.value };
      ketQua = await (loai === 'pdf' ? m.xuatPdf : m.xuatPng)(map, tt, (chu) => datTin(chu));
      const kb = Math.max(1, Math.round(ketQua.blob.size / 1024));
      datTin(`Xong: ${ketQua.tenTep} (${kb >= 1024 ? `${(kb / 1024).toFixed(1).replace('.', ',')} MB` : `${kb} KB`}).`);
      nutChiaSe.hidden = !coTheChiaSe(ketQua.blob, ketQua.tenTep);
      hangKetQua.hidden = false;
      requestAnimationFrame(khiDoiCo);
    } catch (e) {
      const err = e as Error;
      console.warn('Xuất lỗi:', err);
      datTin(err.name === 'LoiXuat' ? err.message : `Không xuất được: ${err.message || 'lỗi không rõ'}. Thử lại.`, true);
    } finally {
      dangChay = false;
      nutPng.disabled = nutPdf.disabled = false;
    }
  }

  return {
    phan: the,
    ganThongTin(ten, ghiChu) {
      oTen.value = ten;
      oGhiChu.value = ghiChu;
    },
  };
}
