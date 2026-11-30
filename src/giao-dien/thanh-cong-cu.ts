// Thanh công cụ tạm của P1 để thử chức năng (P2 thay giao diện chính thức).
import { datTrangThai, layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';

type KhoaBat = 'doBong' | 'dongMuc' | 'nuoc' | 'veTinh';

export function taoThanhCongCu(khung: HTMLElement, thongBao: HTMLElement): void {
  const nut3d = nut('3D', () => datTrangThai({ cheDo: layTrangThai().cheDo === '3d' ? '2d' : '3d' }));
  nut3d.dataset.id = 'che-do';
  const cacNutBat: [KhoaBat, HTMLButtonElement][] = (
    [
      ['doBong', 'Đổ bóng'],
      ['dongMuc', 'Đồng mức'],
      ['nuoc', 'Nước'],
      ['veTinh', 'Vệ tinh'],
    ] as const
  ).map(([k, ten]) => {
    const b = nut(ten, () => datTrangThai({ [k]: !layTrangThai()[k] }));
    b.dataset.id = k;
    return [k, b];
  });

  const truot = document.createElement('label');
  truot.className = 'thanh-truot';
  const o = document.createElement('input');
  Object.assign(o, { type: 'range', min: '1', max: '3', step: '0.5' });
  o.setAttribute('aria-label', 'Phóng đại chiều cao');
  const nhan = document.createElement('span');
  o.addEventListener('input', () => datTrangThai({ phongDai: Number(o.value) }));
  truot.append(o, nhan);

  khung.append(nut3d, ...cacNutBat.map(([, b]) => b), truot);

  const ve = (t: TrangThai) => {
    nut3d.textContent = t.cheDo === '3d' ? '3D' : '2D';
    nut3d.setAttribute('aria-pressed', String(t.cheDo === '3d'));
    nut3d.setAttribute('aria-label', `Chế độ ${t.cheDo.toUpperCase()} – bấm để đổi`);
    for (const [k, b] of cacNutBat) b.setAttribute('aria-pressed', String(t[k]));
    o.value = String(t.phongDai);
    nhan.textContent = `×${t.phongDai}`;
    truot.hidden = t.cheDo !== '3d';
  };
  ve(layTrangThai());
  theoDoi((t, cu) => {
    ve(t);
    // Thông báo: hiện khi có câu mới, tự ẩn sau vài giây, ẩn ngay khi tắt vệ tinh.
    if (t.thongBao && t.thongBao !== cu.thongBao) hienThongBao(thongBao, t.thongBao);
    if (!t.veTinh || !t.thongBao) thongBao.hidden = true;
  });
}

/** Thời gian hiện thông báo trước khi tự ẩn. */
const THOI_GIAN_THONG_BAO_MS = 6000;
let henAn: ReturnType<typeof setTimeout> | undefined;

function hienThongBao(o: HTMLElement, chu: string) {
  o.textContent = chu;
  o.hidden = false;
  clearTimeout(henAn);
  henAn = setTimeout(() => (o.hidden = true), THOI_GIAN_THONG_BAO_MS);
}

function nut(chu: string, bam: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'nut';
  b.textContent = chu;
  b.addEventListener('click', bam);
  return b;
}
