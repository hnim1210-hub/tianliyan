// Ghi chú giới hạn dữ liệu, hiện ngay trên ghi nguồn (góc phải dưới):
//  - Cao độ là bề mặt (Copernicus đo cả nhà, cây) cho tới khi có lớp mặt đất trần (P5).
//  - Bật lớp nước: "bản đồ không vẽ suối ≠ không có suối" (GOAL B6).
import type { IControl } from 'maplibre-gl';
import { layTrangThai, theoDoi, type TrangThai } from '../trang-thai/trang-thai.ts';

export const GHI_CHU_CAO_DO = 'Cao độ là mặt trên cùng (gồm nhà, cây), chưa phải mặt đất trần.';
export const GHI_CHU_NUOC = 'Bản đồ không vẽ suối ≠ không có suối.';

export function noiDungGhiChu(t: Pick<TrangThai, 'nuoc'>): string[] {
  return t.nuoc ? [GHI_CHU_CAO_DO, GHI_CHU_NUOC] : [GHI_CHU_CAO_DO];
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
      if (moi.nuoc !== cu.nuoc) ve(moi);
    });
    return this.khung;
  }

  onRemove(): void {
    this.huy?.();
    this.khung.remove();
  }
}
