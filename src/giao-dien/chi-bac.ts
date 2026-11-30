// Mũi tên chỉ Bắc (N4): luôn chỉ về hướng Bắc thật khi xoay bản đồ (không nghiêng theo 3D để luôn dễ đọc);
// bấm để xoay bản đồ về Bắc (giữ nguyên góc nghiêng). Thay cho la bàn sẵn của MapLibre (không có chữ "B").
// Ví dụ đời thường: kim la bàn trên bản đồ du lịch – xoay tờ bản đồ thế nào kim vẫn chỉ Bắc.
import type { IControl, Map as BanDo } from 'maplibre-gl';

const NS = 'http://www.w3.org/2000/svg';

export class ChiBac implements IControl {
  private map?: BanDo;
  private khung = document.createElement('div');
  private kim = document.createElementNS(NS, 'svg');
  private nut = document.createElement('button');
  private capNhat = () => {
    if (!this.map) return;
    const xoay = this.map.getBearing();
    this.kim.style.transform = `rotate(${-xoay}deg)`;
    const huong = Math.round(((xoay % 360) + 360) % 360);
    this.nut.setAttribute(
      'aria-label',
      huong ? `Chỉ hướng Bắc (bản đồ đang xoay ${huong}°) – bấm để xoay về Bắc` : 'Chỉ hướng Bắc – bản đồ đang hướng Bắc lên trên',
    );
    this.nut.title = this.nut.getAttribute('aria-label')!;
  };

  onAdd(map: BanDo): HTMLElement {
    this.map = map;
    this.khung.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    this.nut.type = 'button';
    this.nut.className = 'chi-bac';
    this.nut.dataset.id = 'chi-bac';
    // Kim: nửa trên (Bắc) màu nhấn đỏ, nửa dưới màu chữ phụ; chữ "B" ở đầu kim. Màu lấy từ token qua CSS.
    this.kim.setAttribute('viewBox', '0 0 24 24');
    this.kim.setAttribute('aria-hidden', 'true');
    this.kim.innerHTML =
      '<text class="chi-bac-chu" x="12" y="7" font-size="8" text-anchor="middle">B</text>' +
      '<path class="chi-bac-dau" d="M12 8 L15 15.5 L9 15.5 Z"/>' +
      '<path class="chi-bac-duoi" d="M12 23 L9 15.5 L15 15.5 Z"/>';
    this.nut.append(this.kim);
    this.nut.addEventListener('click', () => map.easeTo({ bearing: 0, duration: 400 }));
    this.khung.append(this.nut);
    map.on('rotate', this.capNhat);
    this.capNhat();
    return this.khung;
  }

  onRemove(): void {
    this.map?.off('rotate', this.capNhat);
    this.khung.remove();
    this.map = undefined;
  }
}
