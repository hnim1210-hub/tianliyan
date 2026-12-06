// Công cụ LÔ ĐẤT (GOAL C7): nút "Lô đất" trong Công cụ → chạm lần lượt các góc lô trên bản đồ (2D/3D) → đa giác viền + nền mờ
// bám mặt đất; kéo chỉnh góc; xoá góc vừa đặt; "Xong" khép lô; "Xoá lô" (có hỏi lại). Tâm lô = trọng tâm diện tích (hinh-lo.ts);
// nút "Đặt la bàn vào tâm lô" dùng lại module la bàn. Lô nhớ trên máy (trạng thái chung `loDat`, nho-trang-thai).
// Dùng chung cơ chế chạm (congCuCham = 'lo-dat': chạm thường thêm góc; chạm giữ vẫn là la bàn) và bộ giữ vùng trống (GĐ2).
// Ví dụ đời thường: cắm cọc ở từng góc đất rồi căng dây – dây là ranh lô, điểm giữa tấm bìa cắt theo ranh là tâm lô.
import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import type { Feature } from 'geojson';
import { lopNgayTren } from '../ban-do/tao-ban-do.ts';
import { ID_NGUON } from '../cau-hinh/nguon.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import { layBoGiu, type HinhChuNhat } from '../giao-dien/vung-trong.ts';
import { cuonToiTrongKhuTren } from '../mat-cat/giu-khu-tren.ts';
import { CHU_BAU_TROI, CHU_QUA_XA, phanLoaiDiem } from '../tim-kiem/cao-do-diem.ts';
import { datTrangThai, layTrangThai, theoDoi } from '../trang-thai/trang-thai.ts';
import { tamLo, tuCat, type Goc, type LoDat } from './hinh-lo.ts';
import './lo-dat.css';

/** Phần la bàn mà công cụ lô đất dùng (đặt la bàn tại một điểm). */
export interface LaBanChoLo {
  datTai(lng: number, lat: number): void;
}

const tao = <K extends keyof HTMLElementTagNameMap>(ten: K, lop = '', chu?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(ten);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};
const taoNut = (chu: string, id: string, khiBam: () => void) => {
  const b = tao('button', 'nut', chu);
  b.type = 'button';
  b.dataset.id = id;
  b.addEventListener('click', khiBam);
  return b;
};

const SO_GOC_TOI_THIEU = 3;
const CHU_TU_CAT = 'Ranh lô bị cắt chéo – sửa thứ tự góc (kéo góc hoặc "Xoá góc vừa đặt").';

/**
 * Gắn công cụ lô đất.
 * @param khe nơi đặt thẻ lô đất (#khe-lo-dat trong khu trên)
 * @param nhomCongCu nơi thêm nút "Lô đất" (#nhom-phan-tich của thanh công cụ)
 * @param laBan module la bàn (đặt la bàn vào tâm lô)
 */
export function khoiTaoLoDat(map: BanDo, khe: HTMLElement, nhomCongCu: HTMLElement, laBan: LaBanChoLo): void {
  // --- Nút trên thanh công cụ (cùng nhóm "Công cụ" với Mặt cắt)
  const nhomNut = tao('div', 'nhom');
  nhomNut.setAttribute('role', 'group');
  nhomNut.setAttribute('aria-label', 'Lô đất');
  const nut = taoNut('Lô đất', 'lo-dat', () => {
    const bat = layTrangThai().congCuCham !== 'lo-dat';
    datTrangThai({ congCuCham: bat ? 'lo-dat' : 'cao-do' });
    // Màn nhỏ: bật xong thì thu gọn "Công cụ" để chừa chỗ chạm bản đồ (bước tiếp theo là chạm góc).
    const gon = document.querySelector<HTMLElement>('[data-id="cong-cu"]');
    if (bat && gon?.offsetParent && gon.getAttribute('aria-expanded') === 'true') gon.click();
  });
  nhomNut.append(nut);
  nhomCongCu.append(nhomNut);

  // --- Thẻ lô đất: dòng hướng dẫn + nút đóng; hàng nút thao tác; hàng hỏi lại khi xoá lô.
  const the = tao('section', 'the lo-the');
  the.setAttribute('aria-label', 'Lô đất');
  the.hidden = true;
  const dau = tao('div', 'lo-dau');
  const tin = tao('div', 'chu-phu lo-tin');
  tin.setAttribute('role', 'status');
  tin.setAttribute('aria-live', 'polite');
  const nutDong = taoNut('×', 'lo-dong', () => datTrangThai({ congCuCham: 'cao-do' }));
  nutDong.classList.add('lo-dong');
  nutDong.setAttribute('aria-label', 'Đóng công cụ lô đất (lô vẫn hiện trên bản đồ)');
  dau.append(tin, nutDong);
  const hangNut = tao('div', 'lo-hang-nut');
  const nutXoaGoc = taoNut('Xoá góc vừa đặt', 'lo-xoa-goc', () => {
    const lo = layLo();
    if (!lo || lo.dong || !lo.goc.length) return;
    luu(lo.goc.length > 1 ? { goc: lo.goc.slice(0, -1), dong: false } : null);
  });
  const nutXong = taoNut('Xong', 'lo-xong', () => {
    const lo = layLo();
    if (!lo || lo.goc.length < SO_GOC_TOI_THIEU) return;
    if (tuCat(lo.goc)) return datTin(CHU_TU_CAT, true); // hình nơ: không khép lô, không có tâm
    luu({ ...lo, dong: true });
  });
  const nutLaBan = taoNut('Đặt la bàn vào tâm lô', 'lo-la-ban', () => {
    const t = tam();
    if (t) laBan.datTai(t[0], t[1]);
  });
  const nutXoaLo = taoNut('Xoá lô', 'lo-xoa', () => hoiXoa(true));
  hangNut.append(nutXoaGoc, nutXong, nutLaBan, nutXoaLo);
  // Hỏi lại trong thẻ (không dùng hộp thoại của trình duyệt): xoá lô là mất các góc đã chạm.
  const hangHoi = tao('div', 'lo-hang-nut lo-hoi');
  hangHoi.hidden = true;
  hangHoi.setAttribute('role', 'alertdialog');
  hangHoi.setAttribute('aria-label', 'Xác nhận xoá lô');
  const nutChacXoa = taoNut('Xoá', 'lo-xoa-chac', () => {
    hoiXoa(false);
    luu(null);
    // Gỡ hẳn các dấu góc (và trình nghe kéo của chúng): lô mới tạo dấu mới.
    for (const m of dauGoc.splice(0)) m.remove();
  });
  nutChacXoa.classList.add('nut-nguy-hiem');
  const nutKhong = taoNut('Không', 'lo-xoa-khong', () => hoiXoa(false));
  hangHoi.append(tao('span', 'lo-hoi-chu', 'Xoá lô này?'), nutChacXoa, nutKhong);
  the.append(dau, hangNut, hangHoi);
  khe.append(the);

  function hoiXoa(hoi: boolean) {
    hangHoi.hidden = !hoi;
    hangNut.hidden = hoi;
    (hoi ? nutKhong : nutXoaLo).focus();
  }

  // --- Dữ liệu
  const layLo = () => layTrangThai().loDat;
  const luu = (lo: LoDat | null) => datTrangThai({ loDat: lo });
  const tam = (): Goc | null => {
    const lo = layLo();
    return lo && lo.goc.length >= SO_GOC_TOI_THIEU ? tamLo(lo.goc) : null;
  };
  const dangBat = () => layTrangThai().congCuCham === 'lo-dat';

  // --- Lớp bản đồ: nền mờ (fill) + đường ranh có viền sáng (line) – lớp MapLibre nên bám mặt đất ở 3D.
  const themLop = () => {
    if (map.getSource(ID_NGUON.loDat)) return;
    map.addSource(ID_NGUON.loDat, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer(
      {
        id: 'lo-dat-nen',
        type: 'fill',
        source: ID_NGUON.loDat,
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': docToken('--ban-do-lo-dat-nen') },
      },
      lopNgayTren(map, 'lo-dat-nen'),
    );
    for (const [id, mau, net] of [
      ['lo-dat-vien-ngoai', '--ban-do-lo-dat-vien', '--ban-do-net-lo-dat-vien'],
      ['lo-dat-vien', '--ban-do-lo-dat', '--ban-do-net-lo-dat'],
    ] as const)
      map.addLayer(
        {
          id,
          type: 'line',
          source: ID_NGUON.loDat,
          filter: ['==', ['geometry-type'], 'LineString'],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': docToken(mau), 'line-width': docTokenSo(net) },
        },
        lopNgayTren(map, id),
      );
  };

  const moKhiKhuat = () => docToken('--ban-do-do-mo-dau-khuat');
  /** Góc đang kéo (vẽ theo ngón tay, chưa lưu). */
  let gocKeo: Goc[] | null = null;
  const dauGoc: maplibregl.Marker[] = [];
  const taoDauGoc = (i: number) => {
    const e = tao('div', 'lo-goc');
    const m = new maplibregl.Marker({ element: e, anchor: 'center', draggable: true, opacityWhenCovered: moKhiKhuat() });
    m.on('dragstart', () => (gocKeo = [...(layLo()?.goc ?? [])]));
    m.on('drag', () => {
      if (!gocKeo) return;
      const p = m.getLngLat().wrap();
      gocKeo[i] = [p.lng, p.lat];
      veLop(gocKeo, layLo()?.dong ?? false);
    });
    m.on('dragend', () => {
      const lo = layLo();
      const moi = gocKeo;
      gocKeo = null;
      // Kéo góc làm ranh tự cắt: mở lại lô để sửa (như khi tải lại dữ liệu tự cắt) – không có tâm cho tới khi sửa xong.
      if (lo && moi) luu({ goc: moi, dong: lo.dong && !tuCat(moi) });
      giuTrong(); // thả góc dưới lớp phủ → dịch ra chỗ trống
    });
    return m;
  };
  const dauTam = new maplibregl.Marker({ element: tao('div', 'lo-tam'), anchor: 'center', opacityWhenCovered: moKhiKhuat() });
  dauTam.getElement().setAttribute('aria-label', 'Tâm lô');

  /** Vẽ đa giác + đường ranh (nhận góc tạm khi đang kéo để vẽ theo ngón tay). */
  function veLop(goc: Goc[], dong: boolean) {
    if (!map.getSource(ID_NGUON.loDat)) themLop();
    const vong = goc.length >= SO_GOC_TOI_THIEU ? [...goc, goc[0]] : goc;
    const features: Feature[] = [];
    // Ranh tự cắt: chỉ vẽ đường ranh (không tô nền – nền hình nơ gây hiểu nhầm).
    if (goc.length >= SO_GOC_TOI_THIEU && !tuCat(goc))
      features.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [vong] } });
    if (goc.length >= 2)
      features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: dong ? vong : goc } });
    (map.getSource(ID_NGUON.loDat) as GeoJSONSource).setData({ type: 'FeatureCollection', features });
    const t = goc.length >= SO_GOC_TOI_THIEU ? tamLo(goc) : null;
    if (t) dauTam.setLngLat(t).addTo(map);
    else dauTam.remove();
  }

  /** Vẽ lại toàn bộ theo trạng thái: lớp, dấu góc (chỉ khi đang bật công cụ), thẻ, nút. */
  function capNhat() {
    const lo = layLo();
    const goc = lo?.goc ?? [];
    veLop(goc, lo?.dong ?? false);
    const bat = dangBat();
    while (dauGoc.length < goc.length) dauGoc.push(taoDauGoc(dauGoc.length));
    dauGoc.forEach((m, i) => {
      if (bat && i < goc.length) {
        m.setLngLat(goc[i]).addTo(map);
        m.getElement().setAttribute('aria-label', `Góc ${i + 1} của lô (kéo để chỉnh)`);
      } else m.remove();
    });
    const vuaHien = bat && the.hidden;
    nut.setAttribute('aria-pressed', String(bat));
    nut.setAttribute('aria-label', bat ? 'Lô đất: đang bật – bấm để tắt' : 'Lô đất: chạm các góc lô trên bản đồ');
    the.hidden = !bat;
    // Khu trên chật (phải cuộn): đưa thẻ lô vào tầm nhìn cho hàng nút lộ trọn, không nằm dưới dải mờ đáy khu trên.
    if (vuaHien) requestAnimationFrame(() => cuonToiTrongKhuTren(the));
    nutXoaGoc.disabled = !lo || lo.dong || !goc.length;
    const cat = tuCat(goc);
    nutXong.disabled = !lo || lo.dong || goc.length < SO_GOC_TOI_THIEU || cat;
    nutLaBan.disabled = goc.length < SO_GOC_TOI_THIEU || cat;
    nutXoaLo.disabled = !goc.length;
    if (!goc.length && !hangHoi.hidden) hoiXoa(false);
    if (cat) datTin(CHU_TU_CAT, true);
    else if (!lo) datTin('Chạm lên bản đồ để đặt góc thứ nhất của lô.');
    else if (lo.dong) datTin(`Lô ${goc.length} góc đã xong. Kéo góc để chỉnh.`);
    else if (goc.length < SO_GOC_TOI_THIEU)
      datTin(`Đã đặt ${goc.length} góc – chạm thêm (cần ít nhất ${SO_GOC_TOI_THIEU} góc).`);
    else datTin(`Đã đặt ${goc.length} góc – chạm thêm góc, hoặc bấm "Xong".`);
  }
  function datTin(chu: string, loi = false) {
    tin.textContent = chu;
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }

  // --- Chạm bản đồ khi đang ở chế độ lô đất: thêm góc. Chạm giữ vẫn là la bàn (cham-ban-do chặn cú click của lần giữ).
  // Gắn MỘT lần lúc khởi tạo; tắt công cụ thì handler tự bỏ qua (congCuCham khác 'lo-dat').
  map.on('click', (e: MapMouseEvent) => {
    if (!dangBat()) return;
    // Chạm trúng dấu (góc lô, la bàn, A/B…) là thao tác với dấu đó, không phải thêm góc.
    if ((e.originalEvent?.target as Element | null)?.closest?.('.maplibregl-marker')) return;
    const lo = layLo();
    if (lo?.dong) {
      datTin('Lô đã xong – kéo góc để chỉnh, hoặc "Xoá lô" để vẽ lô mới.');
      return;
    }
    const loai = phanLoaiDiem(map, e);
    if (loai !== 'ok') {
      datTin(loai === 'troi' ? CHU_BAU_TROI : CHU_QUA_XA, true);
      return;
    }
    const w = e.lngLat.wrap();
    luu({ goc: [...(lo?.goc ?? []), [w.lng, w.lat]], dong: false });
    giuTrong();
  });

  // --- Giữ các góc + tâm lô trong vùng trống (bộ điều phối chung, cùng la bàn và mặt cắt) – chỉ khi đang vẽ/chỉnh lô.
  const boGiu = layBoGiu(map);
  /** Hình cần lộ của một dấu: cả VÙNG CHẠM ≥ 44 px quanh tâm dấu (để còn kéo được), không chỉ chấm nhìn thấy. */
  const hinhDau = (m: maplibregl.Marker): HinhChuNhat => {
    const r = m.getElement().getBoundingClientRect();
    const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
    const n = Math.max(r.width, r.height, docTokenSo('--nut-toi-thieu')) / 2;
    return { left: x - n, right: x + n, top: y - n, bottom: y + n };
  };
  const dtLo = boGiu.dangKy({
    // Mức: mọi góc + tâm → (không vừa) tâm.
    hinh: () => {
      if (!dangBat() || gocKeo) return null; // đang kéo góc: không giành bản đồ với ngón tay
      const goc = dauGoc.filter((m) => m.getElement().isConnected).map(hinhDau);
      const t = dauTam.getElement().isConnected ? [hinhDau(dauTam)] : [];
      if (!goc.length && !t.length) return null;
      return t.length ? [[...goc, ...t], t] : [goc];
    },
    trenMan: () => {
      const t = tam() ?? layLo()?.goc.at(-1);
      if (!t) return false;
      const p = map.project(t);
      const c = map.getCanvas();
      return p.x >= 0 && p.y >= 0 && p.x <= c.clientWidth && p.y <= c.clientHeight;
    },
    neo: () => tam() ?? layLo()?.goc.at(-1) ?? null,
  });
  const giuTrong = () => boGiu.yeuCau(true, dtLo);

  // Thẻ khác trong khu trên giãn ra (đặt la bàn, có kết quả mặt cắt…) đẩy thẻ lô xuống dưới dải mờ đáy: cuộn lại cho thẻ lô lộ trọn
  // (chỉ khi các thẻ đổi CỠ – người dùng tự cuộn khu trên thì để yên).
  const khuTren = khe.parentElement;
  if (khuTren) {
    let hen = 0;
    const ro = new ResizeObserver(() => {
      if (!dangBat() || hen) return;
      hen = requestAnimationFrame(() => {
        hen = 0;
        cuonToiTrongKhuTren(the);
      });
    });
    for (const e of khuTren.children) ro.observe(e);
  }

  if (map.loaded()) capNhat();
  else map.once('load', capNhat);
  theoDoi((t, cu) => {
    if (t.loDat !== cu.loDat || t.congCuCham !== cu.congCuCham) {
      if (map.loaded() || map.getSource(ID_NGUON.loDat)) capNhat();
      if (t.congCuCham === 'lo-dat' && cu.congCuCham !== 'lo-dat') giuTrong();
    }
  });
}
