// La bàn 24 sơn Tam Hợp trên bản đồ (Q1) – GOAL C1, C1b.
// - Đặt: nút "La bàn" trên thanh công cụ (cạnh 2D|3D) (đặt ở giữa khung nhìn) hoặc chạm giữ ~0,6 s lên bản đồ (đặt tại chỗ chạm).
// - Mặt la bàn là một Marker của MapLibre căn theo mặt bản đồ (rotation/pitchAlignment = 'map'): nằm trên mặt đất cả 2D lẫn 3D,
//   xoay theo bản đồ nên chữ "B" luôn chỉ đúng bắc.
// - Kéo tâm để dời la bàn; kéo tay nắm cuối tia để đổi hướng. Hướng = phương vị từ tâm tới ĐIỂM TRÊN MẶT ĐẤT dưới ngón tay
//   (không phải góc trên màn hình), nên xoay/nghiêng bản đồ không làm đổi số đọc.
// Ví dụ đời thường: đặt la bàn thật xuống đất rồi căng sợi chỉ về phía ngọn núi – đi vòng quanh mà nhìn thì sợi chỉ vẫn chỉ
// đúng ngọn núi đó, số đọc không đổi.
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import { MUI_TEN } from '../giao-dien/thanh-cong-cu.ts';
import { phanLoaiDiem } from '../tim-kiem/cao-do-diem.ts';
import { dinhDangDoLech, phuongVi, TEN_BAC, type LoaiBac } from './do-huong.ts';
import './la-ban.css';
import { taoMatLaBan } from './mat-la-ban.ts';
import { CAC_VONG, DANH_SACH_SON, soSon, TEN_VONG, TEN_VONG_NGAN, type Vong } from './son.ts';
import {
  datLaBan,
  doLechHienTai,
  layKetQuaDoHuong,
  layLaBan,
  theoDoiLaBan,
  type TrangThaiLaBan,
} from './trang-thai-la-ban.ts';
import { HET_HAN_WMM } from './wmm.ts';

/** Chạm giữ bao lâu thì đặt la bàn; ngón tay xê dịch quá bấy nhiêu px thì coi là kéo bản đồ (huỷ). */
const GIU_MS = 600;
const XE_DICH_PX = 10;

export const CHU_CANH_BAO_NHIEU = 'Thực địa có thể nhiễu từ (sắt thép, đường điện, xe cộ).';
/** Màn nhỏ (cùng điểm ngắt với thanh công cụ): thẻ đọc số mở ở dạng gọn để khỏi che la bàn. */
const MAN_NHO = '(max-width: 40em), (max-height: 31.25em)';

export function khoiTaoLaBan(map: BanDo) {
  const ve = taoMatLaBan();
  const dau = document.createElement('div');
  dau.className = 'lb-dau';
  dau.append(ve.goc);
  const marker = new maplibregl.Marker({
    element: dau,
    anchor: 'center',
    rotationAlignment: 'map',
    pitchAlignment: 'map',
  });
  let dangHien = false;

  // ---------- Kéo tâm / kéo tia ----------
  /** Điểm mặt đất dưới con trỏ; null nếu là bầu trời hoặc sát chân trời (3D nghiêng). */
  function diemMatDat(e: PointerEvent) {
    const r = map.getCanvasContainer().getBoundingClientRect();
    const point = new maplibregl.Point(e.clientX - r.left, e.clientY - r.top);
    const lngLat = map.unproject(point);
    return phanLoaiDiem(map, { point, lngLat } as MapMouseEvent) === 'ok' ? lngLat : null;
  }
  function choKeo(el: Element, khiKeo: (e: PointerEvent) => void) {
    // Chặn MapLibre nhận cú chạm này (không kéo bản đồ, không chọn điểm đo cao độ).
    for (const loai of ['mousedown', 'touchstart', 'click', 'dblclick'] as const)
      el.addEventListener(loai, (e) => e.stopPropagation());
    el.addEventListener('pointerdown', (e) => {
      const ev = e as PointerEvent;
      if (!ev.isPrimary || ev.button > 0) return;
      ev.stopPropagation();
      ev.preventDefault();
      (el as Element).setPointerCapture(ev.pointerId);
      dau.classList.add('dang-keo');
    });
    el.addEventListener('pointermove', (e) => {
      if ((el as Element).hasPointerCapture((e as PointerEvent).pointerId)) khiKeo(e as PointerEvent);
    });
    const tha = () => dau.classList.remove('dang-keo');
    el.addEventListener('pointerup', tha);
    el.addEventListener('pointercancel', tha);
  }
  choKeo(ve.tam, (e) => {
    const p = diemMatDat(e);
    if (p) datLaBan({ tam: { lng: p.lng, lat: p.lat } });
  });
  const keoTia = (e: PointerEvent) => {
    const p = diemMatDat(e);
    const tam = layLaBan().tam;
    if (!p || !tam) return;
    const g = phuongVi(tam, p);
    if (!Number.isNaN(g)) datLaBan({ gocBacThat: g });
  };
  choKeo(ve.tayNam, keoTia);
  choKeo(ve.duongTiaCham, keoTia);

  // ---------- Đặt bằng chạm giữ ----------
  let hen: ReturnType<typeof setTimeout> | undefined;
  let diemDau: { x: number; y: number; id: number } | null = null;
  let chanClickDen = 0;
  const huyGiu = () => {
    clearTimeout(hen);
    diemDau = null;
  };
  const vungBanDo = map.getCanvasContainer();
  vungBanDo.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return huyGiu(); // ngón thứ hai (chụm/xoay) → huỷ
    diemDau = { x: e.clientX, y: e.clientY, id: e.pointerId };
    clearTimeout(hen);
    hen = setTimeout(() => {
      if (!diemDau) return;
      const p = diemMatDat(e);
      diemDau = null;
      if (!p) return;
      datTai(p.lng, p.lat);
      navigator.vibrate?.(15);
      chanClickDen = performance.now() + 1000; // nhả chuột sau khi giữ sẽ thành "click": không cho ô cao độ chọn điểm
    }, GIU_MS);
  });
  vungBanDo.addEventListener('pointermove', (e) => {
    if (diemDau && (e.pointerId !== diemDau.id || Math.hypot(e.clientX - diemDau.x, e.clientY - diemDau.y) > XE_DICH_PX))
      huyGiu();
  });
  for (const loai of ['pointerup', 'pointercancel', 'pointerleave'] as const) vungBanDo.addEventListener(loai, huyGiu);
  map.on('movestart', huyGiu);
  map.getContainer().addEventListener(
    'click',
    (e) => {
      if (performance.now() < chanClickDen) {
        e.stopPropagation();
        chanClickDen = 0;
      }
    },
    true,
  );
  // Chạm giữ trên máy Android còn bật menu ngữ cảnh của trình duyệt: không cần trên bản đồ.
  vungBanDo.addEventListener('contextmenu', (e) => e.preventDefault());

  function datTai(lng: number, lat: number) {
    const t = layLaBan();
    // Màn nhỏ chỉ mở một bảng một lúc: ghi nguồn đang mở thì đóng lại để thẻ la bàn hiện (CSS ẩn thẻ khi ghi nguồn mở).
    if (matchMedia(MAN_NHO).matches)
      (document.querySelector('.maplibregl-compact-show > .maplibregl-ctrl-attrib-button') as HTMLElement | null)?.click();
    // Lần đầu: tia chỉ lên phía trên màn hình (dễ thấy tay nắm). Các lần sau giữ hướng cũ.
    datLaBan({ bat: true, tam: { lng, lat }, ...(t.tam ? {} : { gocBacThat: map.getBearing() }) });
  }
  function bat() {
    const c = map.getCenter();
    datTai(c.lng, c.lat);
  }
  function tat() {
    datLaBan({ bat: false });
  }

  // ---------- Nút trên thanh công cụ ----------
  const nhomNut = document.createElement('div');
  nhomNut.className = 'nhom';
  nhomNut.setAttribute('role', 'group');
  nhomNut.setAttribute('aria-label', 'La bàn');
  const nutLaBan = nut('La bàn', () => (layLaBan().bat ? tat() : bat()));
  nutLaBan.dataset.id = 'la-ban';
  nutLaBan.title = 'Đặt la bàn 24 sơn ở giữa bản đồ (hoặc chạm giữ lên bản đồ để đặt tại chỗ đó)';
  nhomNut.append(nutLaBan);
  // Đứng ngay sau nhóm 2D|3D, trước các công cụ thu gọn: luôn hiện (cả điện thoại), không đẩy thanh công cụ thêm một dòng.
  const nhomGon = document.getElementById('nhom-cong-cu');
  if (nhomGon) nhomGon.before(nhomNut);
  else document.getElementById('thanh-cong-cu')?.append(nhomNut);

  // ---------- Thẻ đọc số ----------
  const the = document.createElement('div');
  the.className = 'the lb-the';
  the.setAttribute('role', 'group');
  the.setAttribute('aria-label', 'La bàn 24 sơn');
  the.hidden = true;
  const hangDau = tao('div', 'lb-hang-dau');
  const chuGoc = tao('strong', 'lb-goc');
  chuGoc.setAttribute('aria-live', 'polite');
  const nutTat = nut('Tắt', tat);
  nutTat.dataset.id = 'la-ban-tat';
  nutTat.setAttribute('aria-label', 'Tắt la bàn');
  // Thu gọn / mở chi tiết (bảng 3 vòng, nút bắc từ/bắc thật, bật/tắt vòng, độ lệch). Dạng gọn vẫn hiện đủ sơn 3 vòng trên một dòng.
  const nutChiTiet = nut('', () => datGon(the.dataset.gon === undefined));
  nutChiTiet.innerHTML = MUI_TEN;
  nutChiTiet.classList.add('nut-thu-gon');
  nutChiTiet.dataset.id = 'la-ban-chi-tiet';
  nutChiTiet.setAttribute('aria-controls', 'lb-chi-tiet');
  const datGon = (gon: boolean) => {
    the.toggleAttribute('data-gon', gon);
    nutChiTiet.setAttribute('aria-expanded', String(!gon));
    nutChiTiet.setAttribute('aria-label', gon ? 'Mở chi tiết la bàn' : 'Thu gọn chi tiết la bàn');
  };
  const nhomNutDau = tao('div', 'lb-nut-dau');
  nhomNutDau.append(nutChiTiet, nutTat);
  hangDau.append(chuGoc, nhomNutDau);
  const tomTat = tao('p', 'lb-tom-tat');

  // Bảng: cột = 3 vòng, hàng = Hướng / Tọa (gọn hơn bảng dọc, thẻ thấp hơn ở tablet dọc).
  const bang = tao('table', 'lb-bang');
  const hangTieuDe = tao('tr');
  hangTieuDe.append(tao('td'));
  const hangHuong = tao('tr'), hangToa = tao('tr');
  const thHuong = tao('th', '', 'Hướng'), thToa = tao('th', '', 'Tọa');
  thHuong.scope = thToa.scope = 'row';
  hangHuong.append(thHuong);
  hangToa.append(thToa);
  const cot = {} as Record<Vong, { o: HTMLElement[]; huong: HTMLElement; toa: HTMLElement }>;
  for (const v of CAC_VONG) {
    const th = tao('th', '', `${TEN_VONG_NGAN[v]} bàn`);
    th.scope = 'col';
    th.title = TEN_VONG[v];
    const huong = tao('td', 'lb-son'), toa = tao('td');
    hangTieuDe.append(th);
    hangHuong.append(huong);
    hangToa.append(toa);
    cot[v] = { o: [th, huong, toa], huong, toa };
  }
  const dauBang = tao('thead');
  dauBang.append(hangTieuDe);
  const than = tao('tbody');
  than.append(hangHuong, hangToa);
  bang.append(dauBang, than);

  const dieuKhien = tao('div', 'lb-dieu-khien');
  const nhomBac = tao('div', 'nhom');
  nhomBac.setAttribute('role', 'group');
  nhomBac.setAttribute('aria-label', 'Đọc theo');
  const nutBac = (['tu', 'that'] as LoaiBac[]).map((l) => {
    const b = nut(l === 'tu' ? 'Bắc từ' : 'Bắc thật', () => datLaBan({ loaiBac: l }));
    b.dataset.id = `bac-${l}`;
    nhomBac.append(b);
    return [l, b] as const;
  });
  const nhomVong = tao('div', 'nhom');
  nhomVong.setAttribute('role', 'group');
  nhomVong.setAttribute('aria-label', 'Hiện vòng');
  const nutVong = CAC_VONG.map((v) => {
    const b = nut(TEN_VONG_NGAN[v], () => datLaBan({ vong: { ...layLaBan().vong, [v]: !layLaBan().vong[v] } }));
    b.dataset.id = `vong-${v}`;
    b.title = `Hiện/ẩn vòng ${TEN_VONG[v]}`;
    nhomVong.append(b);
    return [v, b] as const;
  });
  dieuKhien.append(nhomBac, nhomVong);
  const chuLech = tao('p', 'lb-lech chu-phu');
  const chuHetHan = tao('p', 'chu-loi');
  const chuNhieu = tao('p', 'lb-canh-bao chu-phu', CHU_CANH_BAO_NHIEU);
  const chiTiet = tao('div', 'lb-chi-tiet');
  chiTiet.id = 'lb-chi-tiet';
  chiTiet.append(bang, dieuKhien, chuLech);
  the.append(hangDau, tomTat, chiTiet, chuHetHan, chuNhieu);
  datGon(matchMedia(MAN_NHO).matches);

  const khe = document.getElementById('khe-la-ban');
  if (khe) khe.append(the);
  else document.getElementById('khu-tren')?.append(the);

  // ---------- Vẽ theo trạng thái ----------
  function capNhat(t: Readonly<TrangThaiLaBan>) {
    nutLaBan.setAttribute('aria-pressed', String(t.bat));
    nutLaBan.setAttribute('aria-label', t.bat ? 'Tắt la bàn' : 'Đặt la bàn ở giữa bản đồ');
    the.hidden = !t.bat;
    if (!t.bat || !t.tam) {
      if (dangHien) marker.remove();
      dangHien = false;
      return;
    }
    marker.setLngLat([t.tam.lng, t.tam.lat]);
    if (!dangHien) marker.addTo(map);
    dangHien = true;

    const kq = layKetQuaDoHuong()!;
    // Mặt la bàn: bắc của mặt = bắc đang dùng. Bắc từ nằm ở phương vị (bắc thật) = độ lệch.
    ve.mat.setAttribute('transform', `rotate(${t.loaiBac === 'tu' ? kq.doLech : 0})`);
    ve.tia.setAttribute('transform', `rotate(${t.gocBacThat})`);
    for (const v of CAC_VONG) {
      ve.vong[v].style.display = t.vong[v] ? '' : 'none';
      for (const o of cot[v].o) o.hidden = !t.vong[v];
      const iH = soSon(kq.goc, v), iT = (iH + 12) % 24;
      ve.quatSon[v].forEach((p, i) => {
        p.classList.toggle('huong', i === iH);
        p.classList.toggle('toa', i === iT);
      });
      cot[v].huong.textContent = DANH_SACH_SON[iH];
      cot[v].toa.textContent = DANH_SACH_SON[iT];
    }
    chuGoc.textContent = `Hướng ${kq.gocHienThi} (${TEN_BAC[kq.loaiBac]})`;
    const bat = CAC_VONG.filter((v) => t.vong[v]);
    tomTat.textContent = bat.length
      ? `${bat.map((v) => `${TEN_VONG_NGAN[v]} ${kq.son[v]}`).join(' · ')} — Tọa ${bat.map((v) => kq.sonToa[v]).join('/')}`
      : 'Đang ẩn cả 3 vòng';
    for (const [l, b] of nutBac) b.setAttribute('aria-pressed', String(t.loaiBac === l));
    for (const [v, b] of nutVong) b.setAttribute('aria-pressed', String(t.vong[v]));
    chuLech.textContent = `Độ lệch từ ${dinhDangDoLech(kq.doLech)} · ${kq.phienBanWmm} · ${ngayViet(kq.ngay)}`;
    chuLech.title = 'Độ lệch từ tại tâm la bàn. Bắc thật = bắc từ + độ lệch (lệch Đông là số dương). Tính theo mô hình WMM2025 của NOAA.';
    chuHetHan.hidden = !kq.ngoaiHanWmm;
    chuHetHan.textContent = `Mô hình ${kq.phienBanWmm} chỉ dùng tới ${ngayViet(HET_HAN_WMM)}: độ lệch từ chỉ để tham khảo.`;
  }
  theoDoiLaBan(capNhat);
  capNhat(layLaBan());

  return { bat, tat, datTai, layKetQuaDoHuong, layLaBan, datLaBan, doLechHienTai };
}

const ngayViet = (iso: string) => iso.split('-').reverse().join('/');

function tao<K extends keyof HTMLElementTagNameMap>(ten: K, lop = '', chu?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(ten);
  if (lop) e.className = lop;
  if (chu !== undefined) e.textContent = chu;
  return e;
}

function nut(chu: string, bam: () => void): HTMLButtonElement {
  const b = tao('button', 'nut', chu);
  b.type = 'button';
  b.addEventListener('click', bam);
  return b;
}
