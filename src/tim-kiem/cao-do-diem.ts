// Hiện cao độ tại điểm chạm (tablet) hoặc điểm rê chuột (máy tính) – GOAL B8.
// Dùng hàm đọc cao độ dùng chung `docCaoDo` (đọc ô DEM gốc, KHÔNG nhân độ phóng đại, chạy cả ở 2D).
// Ví dụ đời thường: cây thước đặt thẳng xuống nền nhà – số đọc là chiều cao thật, dù tấm ảnh
// 3D bên trên có được "kéo cao" thế nào.
import type { Map as BanDo } from 'maplibre-gl';
import { docCaoDo } from '../cao-do/nguon-dem.ts';
import type { KetQuaCaoDo } from '../cao-do/doc-cao-do.ts';
import { dinhDangCaoDo, taoBoDocMoiNhat, type DocFn } from './doc-moi-nhat.ts';
import { dinhDangToaDo } from './toa-do.ts';

/**
 * Gắn ô cao độ vào bản đồ. Trả về hàm `doTai(lng, lat)` để chỗ khác (ví dụ tìm kiếm) nhờ đọc cao độ tại điểm.
 * Chạm/nhấp: dùng sự kiện `click` của MapLibre – chỉ bắn khi chạm nhanh, không bắn khi kéo/xoay,
 * nên không cản thao tác kéo bản đồ.
 */
export function khoiTaoCaoDoDiem(map: BanDo, o: HTMLElement, doc: DocFn = docCaoDo) {
  o.setAttribute('role', 'status');
  o.setAttribute('aria-live', 'polite');
  const hien = (kq: KetQuaCaoDo | null, lng: number, lat: number) => {
    o.replaceChildren();
    const so = document.createElement('strong');
    so.textContent = dinhDangCaoDo(kq);
    const toaDo = document.createElement('span');
    toaDo.textContent = ` · ${dinhDangToaDo(lat, lng)}`;
    o.append(so, toaDo);
    o.hidden = false;
  };
  const doMoiNhat = taoBoDocMoiNhat(doc, hien);

  map.on('mousemove', (e) => void doMoiNhat(e.lngLat.lng, e.lngLat.lat)); // chỉ chuột (cảm ứng không có rê)
  map.on('click', (e) => {
    o.hidden = false;
    o.textContent = 'Đang đọc cao độ…';
    void doMoiNhat(e.lngLat.lng, e.lngLat.lat);
  });
  return (lng: number, lat: number) => doMoiNhat(lng, lat);
}
