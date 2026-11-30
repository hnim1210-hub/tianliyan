// Nút TẠM cho các trường trạng thái P3 thêm (khoangDongMuc, duong, khoiNha), cùng kiểu thanh công cụ
// hiện có. P2 gắn nút chính thức thì bỏ dòng gọi taoNutTamP3() trong main.ts và xoá file này.
import type { Map as BanDo } from 'maplibre-gl';
import { datTrangThai, layTrangThai, theoDoi, type KhoangDongMuc, type TrangThai } from '../trang-thai/trang-thai.ts';
import { khoangHieuLuc } from './nguong-dong-muc.ts';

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
  khung.append(nutKhoang, nutDuong, nutNha);

  const ve = (t: TrangThai) => {
    const dangHien = khoangHieuLuc(t.khoangDongMuc, map.getZoom());
    const chon = t.khoangDongMuc === 'tu-dong' ? 'tự động' : `${t.khoangDongMuc} m`;
    nutKhoang.textContent = `Cao đều: ${chon}` + (dangHien && dangHien !== t.khoangDongMuc ? ` (đang ${dangHien} m)` : '');
    nutKhoang.setAttribute('aria-label', `Khoảng cao đều đồng mức ${chon} – bấm để đổi`);
    nutDuong.setAttribute('aria-pressed', String(t.duong));
    nutNha.setAttribute('aria-pressed', String(t.khoiNha));
    nutNha.title = t.cheDo === '3d' ? 'Khối nhà hiện từ zoom 15' : 'Khối nhà chỉ hiện ở 3D';
  };
  ve(layTrangThai());
  theoDoi((t) => ve(t));
  map.on('zoomend', () => ve(layTrangThai()));
}

function nut(bam: () => void, chu = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'nut';
  b.textContent = chu;
  b.addEventListener('click', bam);
  return b;
}
