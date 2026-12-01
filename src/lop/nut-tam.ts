// Nút TẠM cho các trường trạng thái P3 thêm (khoangDongMuc, duong, khoiNha), cùng kiểu thanh công cụ
// hiện có. P2 gắn nút chính thức thì bỏ dòng gọi taoNutTamP3() trong main.ts và xoá file này.
// Gom vào MỘT nút "Lớp ▾" mở bảng nhỏ ngay dưới thanh công cụ: ở 800 px các nút sẵn có đã chiếm 688/728 px,
// thêm 3 nút riêng sẽ đẩy thanh công cụ xuống 2 dòng.
import type { Map as BanDo } from 'maplibre-gl';
import { datTrangThai, layTrangThai, theoDoi, type KhoangDongMuc, type TrangThai } from '../trang-thai/trang-thai.ts';
import { moTaKhoangDongMuc, theoDoiDongMuc } from './ap-dung-lop.ts';
import { PHONG_DAI_TOI_DA_KHOI_NHA } from './cac-lop.ts';

const CAC_KHOANG: KhoangDongMuc[] = ['tu-dong', 5, 10, 20, 50];

export function taoNutTamP3(khung: HTMLElement, map: BanDo): void {
  const nutKhoang = nut(() => {
    const i = CAC_KHOANG.indexOf(layTrangThai().khoangDongMuc);
    datTrangThai({ khoangDongMuc: CAC_KHOANG[(i + 1) % CAC_KHOANG.length] });
  });
  nutKhoang.dataset.id = 'khoangDongMuc';
  const nutDuong = nut(() => datTrangThai({ duong: !layTrangThai().duong }), 'Đường');
  nutDuong.dataset.id = 'duong';
  const nutNha = nut(() => datTrangThai({ khoiNha: !layTrangThai().khoiNha }), 'Nhà 3D');
  nutNha.dataset.id = 'khoiNha';
  const bang = document.createElement('div');
  bang.className = 'bang-lop-p3';
  bang.id = 'bang-lop-p3';
  bang.hidden = true;
  bang.append(nutKhoang, nutDuong, nutNha);
  const nutMo = nut(() => {
    bang.hidden = !bang.hidden;
    nutMo.setAttribute('aria-expanded', String(!bang.hidden));
  }, 'Lớp ▾');
  nutMo.dataset.id = 'mo-lop-p3';
  nutMo.setAttribute('aria-expanded', 'false');
  nutMo.setAttribute('aria-controls', bang.id);
  khung.append(nutMo);
  khung.after(bang);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !bang.hidden) nutMo.click();
  });

  const ve = (t: TrangThai) => {
    const moTa = moTaKhoangDongMuc(map);
    nutKhoang.textContent = moTa.chu;
    nutKhoang.setAttribute('aria-label', moTa.troNang);
    nutDuong.setAttribute('aria-pressed', String(t.duong));
    nutNha.setAttribute('aria-pressed', String(t.khoiNha));
    nutNha.title = t.cheDo === '3d' ? `Khối nhà hiện từ zoom 15, khi phóng đại không quá ×${PHONG_DAI_TOI_DA_KHOI_NHA.toLocaleString('vi')}` : 'Khối nhà chỉ hiện ở 3D';
  };
  ve(layTrangThai());
  theoDoi((t) => ve(t));
  theoDoiDongMuc(() => ve(layTrangThai()));
}

function nut(bam: () => void, chu = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'nut';
  b.textContent = chu;
  b.addEventListener('click', bam);
  return b;
}
