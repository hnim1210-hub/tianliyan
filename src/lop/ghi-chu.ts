// Ghi chú giới hạn dữ liệu, hiện ngay trên ghi nguồn (góc phải dưới):
//  - Cao độ: ở Việt Nam là mặt đất trần (FABDEM, P5); ngoài vùng FABDEM vẫn là bề mặt (Copernicus đo cả nhà, cây)
//    → chỉ hiện câu "bề mặt" khi khung nhìn không có ô FABDEM (P2 sửa khi tích hợp).
//  - Bật lớp nước: "bản đồ không vẽ suối không có nghĩa là không có suối" (GOAL B6).
import type { IControl, Map as BanDo } from 'maplibre-gl';
import { layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';
import { hienKhoiNha, PHONG_DAI_TOI_DA_KHOI_NHA } from './cac-lop.ts';

export const GHI_CHU_CAO_DO = 'Ngoài vùng có dữ liệu mặt đất trần (FABDEM), cao độ là mặt trên cùng (gồm nhà, cây).';
/** Lớp rỗng mang ghi nguồn FABDEM (cao-do/ghi-nguon-fabdem.ts): đang bật = khung nhìn có ô FABDEM (mặt đất trần). */
const LOP_FABDEM = 'ghi-nguon-fabdem';
export const GHI_CHU_NUOC = 'Bản đồ không vẽ suối không có nghĩa là không có suối.';
export const GHI_CHU_KHOI_NHA = `Khối nhà tạm ẩn khi phóng đại chiều cao trên ×${PHONG_DAI_TOI_DA_KHOI_NHA.toLocaleString('vi')} vì nhà sẽ chìm vào sườn núi khi phóng đại.`;

type PhanGhiChu = Pick<TrangThai, 'nuoc' | 'khoiNha' | 'cheDo' | 'phongDai'>;

/** Các dòng ghi chú. `coFabdem`: khung nhìn có ô FABDEM (mặt đất trần) → không cần câu "cao độ là bề mặt". */
export function noiDungGhiChu(t: PhanGhiChu, coFabdem = false): string[] {
  const ds = coFabdem ? [] : [GHI_CHU_CAO_DO];
  if (t.nuoc) ds.push(GHI_CHU_NUOC);
  if (t.khoiNha && t.cheDo === '3d' && !hienKhoiNha(t)) ds.push(GHI_CHU_KHOI_NHA);
  return ds;
}

export class GhiChuDuLieu implements IControl {
  private khung = document.createElement('div');
  private huy: (() => void) | null = null;
  private map?: BanDo;
  private daVe = '';
  private ve = () => {
    const m = this.map;
    const coFabdem = !!m?.getLayer(LOP_FABDEM) && m.getLayoutProperty(LOP_FABDEM, 'visibility') === 'visible';
    const ds = noiDungGhiChu(layTrangThai(), coFabdem);
    if (ds.join('\n') === this.daVe) return;
    this.daVe = ds.join('\n');
    this.khung.hidden = ds.length === 0;
    this.khung.replaceChildren(
      ...ds.map((chu) => {
        const d = document.createElement('div');
        d.textContent = chu;
        return d;
      }),
    );
  };

  onAdd(map: BanDo): HTMLElement {
    this.map = map;
    this.khung.className = 'maplibregl-ctrl ghi-chu-du-lieu';
    this.khung.setAttribute('role', 'note');
    this.ve();
    this.huy = theoDoi(this.ve);
    // Lớp ghi nguồn FABDEM bật/tắt theo khung nhìn (sau khi kéo bản đồ, khi danh mục vùng phủ tải xong).
    map.on('moveend', this.ve);
    map.on('styledata', this.ve);
    return this.khung;
  }

  onRemove(): void {
    this.map?.off('moveend', this.ve);
    this.map?.off('styledata', this.ve);
    this.huy?.();
    this.khung.remove();
  }
}
