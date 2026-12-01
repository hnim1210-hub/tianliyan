// Ghi chú giới hạn dữ liệu, hiện ngay trên ghi nguồn (góc phải dưới):
//  - Cao độ là bề mặt (Copernicus đo cả nhà, cây) cho tới khi có lớp mặt đất trần (P5).
//  - Bật lớp nước: "bản đồ không vẽ suối không có nghĩa là không có suối" (GOAL B6).
import type { IControl } from 'maplibre-gl';
import { layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';
import { hienKhoiNha, PHONG_DAI_TOI_DA_KHOI_NHA } from './cac-lop.ts';

export const GHI_CHU_CAO_DO = 'Cao độ là mặt trên cùng (gồm nhà, cây), chưa phải mặt đất trần.';
export const GHI_CHU_NUOC = 'Bản đồ không vẽ suối không có nghĩa là không có suối.';
export const GHI_CHU_KHOI_NHA = `Khối nhà tạm ẩn khi phóng đại chiều cao trên ×${PHONG_DAI_TOI_DA_KHOI_NHA.toLocaleString('vi')} vì nhà sẽ chìm vào sườn núi khi phóng đại.`;

type PhanGhiChu = Pick<TrangThai, 'nuoc' | 'khoiNha' | 'cheDo' | 'phongDai'>;

export function noiDungGhiChu(t: PhanGhiChu): string[] {
  const ds = [GHI_CHU_CAO_DO];
  if (t.nuoc) ds.push(GHI_CHU_NUOC);
  if (t.khoiNha && t.cheDo === '3d' && !hienKhoiNha(t)) ds.push(GHI_CHU_KHOI_NHA);
  return ds;
}

export class GhiChuDuLieu implements IControl {
  private khung = document.createElement('div');
  private huy: (() => void) | null = null;

  onAdd(): HTMLElement {
    this.khung.className = 'maplibregl-ctrl ghi-chu-du-lieu';
    this.khung.setAttribute('role', 'note');
    const ve = (t: TrangThai) => {
      this.khung.replaceChildren(
        ...noiDungGhiChu(t).map((chu) => {
          const d = document.createElement('div');
          d.textContent = chu;
          return d;
        }),
      );
    };
    ve(layTrangThai());
    this.huy = theoDoi((moi, cu) => {
      if (noiDungGhiChu(moi).join() !== noiDungGhiChu(cu).join()) ve(moi);
    });
    return this.khung;
  }

  onRemove(): void {
    this.huy?.();
    this.khung.remove();
  }
}
