// Thanh công cụ (P2): chế độ xem 2D/3D, nút "Lớp ▾" (bảng bật/tắt lớp + khoảng đồng mức), phóng đại, sáng/tối.
// Chỉ đọc/ghi trạng thái dùng chung (datTrangThai); bản đồ tự áp theo trạng thái (tao-ban-do.ts).
// Ví dụ đời thường: bảng công tắc trong nhà – mỗi công tắc ghi rõ tên, gạt lên là đèn sáng.
import type { Map as BanDo } from 'maplibre-gl';
import { moTaKhoangDongMuc, theoDoiDongMuc } from '../lop/ap-dung-lop.ts';
import { PHONG_DAI_TOI_DA_KHOI_NHA } from '../lop/cac-lop.ts';
import {
  datTrangThai,
  layTrangThai,
  theoDoi,
  type CheDo,
  type CheDoMau,
  type KhoangDongMuc,
  type TrangThai,
} from '../trang-thai/trang-thai.ts';

type KhoaLop = 'doBong' | 'dongMuc' | 'nuoc' | 'veTinh' | 'duong' | 'khoiNha';

const LOP: readonly [KhoaLop, string][] = [
  ['doBong', 'Đổ bóng'],
  ['dongMuc', 'Đồng mức'],
  ['nuoc', 'Nước'],
  ['veTinh', 'Vệ tinh'],
  ['duong', 'Đường'],
  ['khoiNha', 'Nhà 3D'],
];
const CAC_KHOANG: readonly KhoangDongMuc[] = ['tu-dong', 5, 10, 20, 50];
export const MUI_TEN =
  '<svg class="bieu-tuong mui-ten" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor"/></svg>';

const VONG_MAU: readonly CheDoMau[] = ['tu-dong', 'sang', 'toi'];
const TEN_MAU: Record<CheDoMau, string> = { 'tu-dong': 'Tự động', sang: 'Sáng', toi: 'Tối' };

/** Số kiểu Việt: 1.5 → "1,5". */
const soViet = (x: number) => String(x).replace('.', ',');

export function taoThanhCongCu(khung: HTMLElement, thongBao: HTMLElement, map: BanDo): void {
  // 1. Chế độ xem: hai nút liền nhau, nút đang chọn tô màu nhấn → nhìn là biết đang ở đâu, bấm nút kia để sang.
  const nhomCheDo = nhom('Chế độ xem');
  const nutCheDo = (['2d', '3d'] as const).map((c: CheDo) => {
    const b = nut(c.toUpperCase(), () => datTrangThai({ cheDo: c }));
    b.dataset.id = c;
    nhomCheDo.append(b);
    return [c, b] as const;
  });

  // 2. Lớp bản đồ: nút "Lớp ▾" mở BẢNG ngay dưới thanh công cụ (6 công tắc + khoảng đồng mức). Gom vào bảng để thanh
  //    công cụ vẫn một dòng ở tablet dọc 800 px. Bảng nằm trong luồng của khu trên (đẩy các ô bên dưới xuống, không đè).
  const nhomLop = nhom('Lớp bản đồ');
  nhomLop.classList.add('nhom-lop');
  const nutLop = LOP.map(([k, ten]) => {
    const b = nut(ten, () => datTrangThai({ [k]: !layTrangThai()[k] }));
    b.dataset.id = k;
    nhomLop.append(b);
    return [k, b] as const;
  });
  const nutNha = nutLop.find(([k]) => k === 'khoiNha')![1];
  // Khoảng cao đều đồng mức (P3): bấm xoay vòng tự động → 5 → 10 → 20 → 50 m; chữ trên nút do P3 soạn (moTaKhoangDongMuc).
  const nutKhoang = nut('', () => {
    const i = CAC_KHOANG.indexOf(layTrangThai().khoangDongMuc);
    datTrangThai({ khoangDongMuc: CAC_KHOANG[(i + 1) % CAC_KHOANG.length] });
  });
  nutKhoang.dataset.id = 'khoangDongMuc';
  nutKhoang.classList.add('nut-rong');
  const nhomKhoang = nhom('Khoảng cao đều đồng mức');
  nhomKhoang.append(nutKhoang);
  const bang = document.createElement('div');
  bang.id = 'bang-lop';
  bang.className = 'bang-lop';
  bang.hidden = true;
  bang.append(nhomLop, nhomKhoang);

  const nutMoLop = nut('Lớp', () => datMoLop(bang.hidden !== false));
  nutMoLop.insertAdjacentHTML('beforeend', MUI_TEN);
  nutMoLop.dataset.id = 'lop';
  nutMoLop.setAttribute('aria-expanded', 'false');
  nutMoLop.setAttribute('aria-controls', bang.id);
  const nhomMoLop = nhom('Lớp bản đồ');
  nhomMoLop.append(nutMoLop);
  // Esc đóng bảng (trả focus về nút); chạm ra ngoài bảng thì đóng. Trình nghe chỉ gắn khi bảng mở.
  const khiPhim = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    datMoLop(false);
    nutMoLop.focus();
  };
  const khiCham = (e: PointerEvent) => {
    const o = e.target as Node;
    if (!bang.contains(o) && !nutMoLop.contains(o)) datMoLop(false);
  };
  function datMoLop(mo: boolean) {
    bang.hidden = !mo;
    nutMoLop.setAttribute('aria-expanded', String(mo));
    if (mo) {
      document.addEventListener('keydown', khiPhim);
      document.addEventListener('pointerdown', khiCham, true);
    } else {
      document.removeEventListener('keydown', khiPhim);
      document.removeEventListener('pointerdown', khiCham, true);
    }
  }

  // 3. Phóng đại độ cao: luôn chiếm chỗ (không nhảy bố cục), ở 2D thì khóa và ghi rõ "chỉ 3D".
  const truot = document.createElement('label');
  truot.className = 'nhom thanh-truot';
  // Tên + dòng gợi ý nhỏ luôn hiện (máy tính bảng không có rê chuột để xem title). Hai câu gợi ý chồng cùng một ô lưới,
  // chỉ hiện một câu → bề rộng không đổi khi chuyển 2D/3D (không nhảy bố cục).
  const tenTruot = document.createElement('span');
  tenTruot.className = 'ten-truot';
  tenTruot.innerHTML =
    '<span>Phóng đại độ cao</span>' +
    '<span class="goi-y"><span data-che-do="3d">Không đổi số cao độ</span><span data-che-do="2d">Chỉ dùng ở 3D</span></span>';
  const o = document.createElement('input');
  Object.assign(o, { type: 'range', min: '1', max: '3', step: '0.5' });
  o.dataset.id = 'phong-dai';
  const giaTri = document.createElement('output');
  o.addEventListener('input', () => datTrangThai({ phongDai: Number(o.value) }));
  truot.append(tenTruot, o, giaTri);

  // 4. Giao diện sáng/tối: một nút xoay vòng Tự động → Sáng → Tối.
  const nhomMau = nhom('Giao diện');
  const nutMau = nut('', () => {
    const i = VONG_MAU.indexOf(layTrangThai().cheDoMau);
    datTrangThai({ cheDoMau: VONG_MAU[(i + 1) % VONG_MAU.length] });
  });
  nutMau.dataset.id = 'giao-dien';
  // Biểu tượng nửa sáng nửa tối (SVG, tô bằng màu chữ hiện tại → tự đúng cả sáng/tối).
  nutMau.innerHTML =
    '<svg class="bieu-tuong" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor"/>' +
    '<path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg><span></span>';
  const chuMau = nutMau.querySelector('span')!;
  nhomMau.append(nutMau);

  // 5. Màn nhỏ (điện thoại): thu gọn lớp/phóng đại/giao diện sau nút "Công cụ" để khỏi che bản đồ;
  //    nút 2D/3D luôn hiện. Màn tablet trở lên CSS ẩn nút này và luôn hiện đủ (xem giao-dien.css).
  //    Màn nhỏ chỉ mở một bảng một lúc: mở "Công cụ" thì đóng ghi nguồn và ngược lại (hai bảng cùng mở sẽ đè nhau).
  const datMoCongCu = (mo: boolean) => {
    nutGon.setAttribute('aria-expanded', String(mo));
    khung.toggleAttribute('data-mo-cong-cu', mo);
    if (!mo) datMoLop(false); // thu gọn công cụ thì đóng luôn bảng lớp (nút "Lớp" đã ẩn)
  };
  const nutGon = nut('Công cụ', () => {
    const mo = nutGon.getAttribute('aria-expanded') !== 'true';
    datMoCongCu(mo);
    if (mo) (document.querySelector('.maplibregl-compact-show > .maplibregl-ctrl-attrib-button') as HTMLElement | null)?.click();
  });
  // Sự kiện `toggle` của <details> ghi nguồn không nổi bọt: nghe ở pha bắt (capture).
  document.addEventListener(
    'toggle',
    (e) => {
      const a = e.target as HTMLElement;
      if (a.matches?.('.maplibregl-ctrl-attrib.maplibregl-compact-show') && nutGon.offsetParent) datMoCongCu(false);
    },
    true,
  );
  nutGon.insertAdjacentHTML('beforeend', MUI_TEN);
  nutGon.classList.add('nut-thu-gon');
  nutGon.dataset.id = 'cong-cu';
  nutGon.setAttribute('aria-expanded', 'false');
  nutGon.setAttribute('aria-controls', 'nhom-cong-cu');
  const nhomGon = document.createElement('div');
  nhomGon.id = 'nhom-cong-cu';
  nhomGon.className = 'cac-nhom';
  nhomGon.append(nhomMoLop, truot, nhomMau);
  const nhomNutGon = nhom('Mở/đóng công cụ');
  nhomNutGon.classList.add('nhom-thu-gon');
  nhomNutGon.append(nutGon);
  // 6. Nhóm công cụ phân tích (Q3, GM duyệt 06/12/2026): Mặt cắt, Lô đất, Hồ sơ tự gắn nút vào đây (main.ts truyền #nhom-phan-tich).
  //    Màn nhỏ: thu gọn sau "Công cụ" như các nhóm khác. Tablet 640–1079 px: CHỈ nhóm này gom sau "Công cụ ▾" (thanh vẫn một dòng);
  //    mở ra thì nằm riêng một hàng dưới thanh. Màn rộng hơn: hiện thẳng trên thanh (xem giao-dien.css).
  const nhomPhanTich = document.createElement('div');
  nhomPhanTich.id = 'nhom-phan-tich';
  nhomPhanTich.className = 'cac-nhom nhom-phan-tich';
  nutGon.setAttribute('aria-controls', 'nhom-cong-cu nhom-phan-tich');

  khung.append(nhomNutGon, nhomCheDo, nhomGon, nhomPhanTich);
  khung.after(bang);

  const ve = (t: TrangThai) => {
    for (const [c, b] of nutCheDo) {
      b.setAttribute('aria-pressed', String(t.cheDo === c));
      b.setAttribute('aria-label', t.cheDo === c ? `Đang xem ${c.toUpperCase()}` : `Chuyển sang ${c.toUpperCase()}`);
    }
    for (const [k, b] of nutLop) b.setAttribute('aria-pressed', String(t[k]));
    const moTa = moTaKhoangDongMuc(map);
    nutKhoang.textContent = moTa.chu;
    nutKhoang.setAttribute('aria-label', moTa.troNang);
    nutNha.title =
      t.cheDo === '3d'
        ? `Khối nhà hiện từ zoom 15, khi phóng đại không quá ×${soViet(PHONG_DAI_TOI_DA_KHOI_NHA)}`
        : 'Khối nhà chỉ hiện ở 3D';
    o.value = String(t.phongDai);
    giaTri.textContent = `×${soViet(t.phongDai)}`;
    const la3d = t.cheDo === '3d';
    o.disabled = !la3d;
    truot.classList.toggle('bi-khoa', !la3d);
    o.setAttribute('aria-label', la3d ? 'Phóng đại độ cao' : 'Phóng đại độ cao (chỉ dùng ở 3D)');
    truot.title = la3d ? 'Phóng đại độ cao địa hình 3D (không đổi số cao độ)' : 'Chỉ dùng ở chế độ 3D';
    chuMau.textContent = `Giao diện: ${TEN_MAU[t.cheDoMau]}`;
    nutMau.setAttribute('aria-label', `Giao diện: ${TEN_MAU[t.cheDoMau]} – bấm để đổi`);
    nutMau.title = `Giao diện: ${TEN_MAU[t.cheDoMau]} – bấm để đổi`;
  };
  ve(layTrangThai());
  theoDoiDongMuc(() => ve(layTrangThai())); // khoảng đồng mức đổi theo zoom/địa hình → cập nhật chữ nút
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

function nhom(nhan: string): HTMLDivElement {
  const d = document.createElement('div');
  d.className = 'nhom';
  d.setAttribute('role', 'group');
  d.setAttribute('aria-label', nhan);
  return d;
}

function nut(chu: string, bam: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'nut';
  b.textContent = chu;
  b.addEventListener('click', bam);
  return b;
}
