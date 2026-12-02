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
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import { phanLoaiDiem } from '../tim-kiem/cao-do-diem.ts';
import { dinhDangDoLech, phuongVi, TEN_BAC, type LoaiBac } from './do-huong.ts';
import './la-ban.css';
import { datVungCham, latChu, NUA_KHUNG, taoMatLaBan } from './mat-la-ban.ts';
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
export const CHU_NGHIENG_NHIEU = 'Bản đồ nghiêng nhiều: giảm nghiêng để đọc chữ trên la bàn.';
/** Từ góc nghiêng này trở lên chữ trên mặt la bàn quá dẹt: nhắc giảm nghiêng (số trong thẻ vẫn đúng). */
const NGHIENG_KHO_DOC = 75;
/** Vùng chạm tính cho góc nghiêng tới mức này (nghiêng hơn nữa thì vùng chạm không nở thêm). */
const NGHIENG_TOI_DA_VUNG_CHAM = 60;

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
  /** Màn nhỏ (cùng điểm ngắt với thanh công cụ, token --diem-ngat-man-nho). */
  const manNho = () => matchMedia(docToken('--diem-ngat-man-nho')).matches;

  // Vùng chạm ≥ 44 px trên màn hình: mặt la bàn co theo cỡ màn và dẹt theo góc nghiêng → bán kính (đơn vị SVG) tính lại.
  function capNhatVungCham() {
    const tiLe = dau.offsetWidth / (2 * NUA_KHUNG); // px màn hình trên một đơn vị SVG
    if (!tiLe) return;
    const nghieng = Math.min(map.getPitch(), NGHIENG_TOI_DA_VUNG_CHAM);
    const r = docTokenSo('--nut-toi-thieu') / 2 / (tiLe * Math.cos((nghieng * Math.PI) / 180));
    datVungCham(ve, r + 1); // +1 bù làm tròn
  }
  // Chữ trên mặt la bàn luôn đọc xuôi theo màn hình khi bản đồ xoay / đổi loại bắc.
  const capNhatChu = () => latChu(ve, (layLaBan().loaiBac === 'tu' ? (doLechHienTai()?.doLech ?? 0) : 0) - map.getBearing());
  const goiYNghieng = () => (chuNghieng.hidden = map.getPitch() < NGHIENG_KHO_DOC);
  map.on('pitch', () => {
    capNhatVungCham();
    goiYNghieng();
  });
  map.on('resize', capNhatVungCham);
  map.on('rotate', capNhatChu);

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
  choKeo(ve.tamVung, (e) => {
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
  /** Lần chạm giữ vừa đặt la bàn (id con trỏ): chỉ cú click sinh ra khi nhả CHÍNH lần giữ này bị chặn. */
  let giuVuaDat: number | null = null;
  let chanClick = false;
  const huyGiu = () => {
    clearTimeout(hen);
    diemDau = null;
  };
  const vungBanDo = map.getCanvasContainer();
  vungBanDo.addEventListener('pointerdown', (e) => {
    chanClick = false; // lần chạm mới: click của nó là click thật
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
      giuVuaDat = e.pointerId;
    }, GIU_MS);
  });
  vungBanDo.addEventListener('pointermove', (e) => {
    if (diemDau && (e.pointerId !== diemDau.id || Math.hypot(e.clientX - diemDau.x, e.clientY - diemDau.y) > XE_DICH_PX))
      huyGiu();
  });
  for (const loai of ['pointerup', 'pointercancel', 'pointerleave'] as const) vungBanDo.addEventListener(loai, huyGiu);
  map.on('movestart', huyGiu);
  // Nhả tay sau lần giữ đã đặt la bàn: trình duyệt (chuột) sinh một "click" ngay sau đó → chặn đúng cú click này để ô cao độ
  // không chọn điểm. Cảm ứng thường không sinh click: cờ tự xoá ở lần chạm kế tiếp (pointerdown) nên không nuốt chạm thật.
  document.addEventListener(
    'pointerup',
    (e) => {
      if (giuVuaDat !== e.pointerId) return;
      giuVuaDat = null;
      chanClick = true;
    },
    true,
  );
  map.getContainer().addEventListener(
    'click',
    (e) => {
      if (!chanClick) return;
      chanClick = false;
      e.stopPropagation();
    },
    true,
  );
  // Chạm giữ trên máy Android còn bật menu ngữ cảnh của trình duyệt: không cần trên bản đồ.
  vungBanDo.addEventListener('contextmenu', (e) => e.preventDefault());

  function datTai(lng: number, lat: number) {
    const t = layLaBan();
    // Màn nhỏ chỉ mở một bảng một lúc: ghi nguồn đang mở thì đóng lại để thẻ la bàn hiện (CSS ẩn thẻ khi ghi nguồn mở).
    if (manNho())
      (document.querySelector('.maplibregl-compact-show > .maplibregl-ctrl-attrib-button') as HTMLElement | null)?.click();
    // Lần đầu: tia chỉ lên phía trên màn hình (dễ thấy tay nắm). Các lần sau giữ hướng cũ.
    datLaBan({ bat: true, tam: { lng, lat }, ...(t.tam ? {} : { gocBacThat: map.getBearing() }) });
    requestAnimationFrame(tranhChe);
  }

  /**
   * Thẻ đọc số / khu trên không được che la bàn: nếu chồng lên nhau thì dịch bản đồ (xuống dưới, hoặc sang phải nếu ít hơn
   * và màn đủ rộng) cho la bàn ra chỗ trống.
   */
  function tranhChe() {
    if (!dangHien) return;
    const ds = [...document.querySelectorAll<HTMLElement>('#khu-tren > *')].filter((e) => e.offsetParent && !e.hidden);
    const khuTren = document.getElementById('khu-tren')!.getBoundingClientRect();
    const cuaSo = map.getContainer().getBoundingClientRect();
    const d = dau.getBoundingClientRect();
    const KHE = docTokenSo('--khoang-2');
    let duoi = 0, phai = 0;
    for (const e of ds) {
      const r = e.getBoundingClientRect();
      const bottom = Math.min(r.bottom, khuTren.bottom); // khu trên cuộn được: phần khuất không che
      if (r.right <= d.left || r.left >= d.right || bottom <= d.top || r.top >= d.bottom) continue;
      duoi = Math.max(duoi, bottom);
      phai = Math.max(phai, r.right);
    }
    if (!duoi) return;
    const dy = duoi + KHE - d.top, dx = phai + KHE - d.left;
    const vuaNgang = d.right + dx <= cuaSo.right - docTokenSo('--le-phai-khu-tren');
    if (vuaNgang && dx < dy) map.panBy([-dx, 0], { duration: 300 });
    else map.panBy([0, -dy], { duration: 300 });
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
  const nutChiTiet = nut('', () => {
    datGon(the.dataset.gon === undefined);
    requestAnimationFrame(tranhChe); // thẻ dài ra có thể che la bàn
  });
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
    const b = nut('', () => datLaBan({ vong: { ...layLaBan().vong, [v]: !layLaBan().vong[v] } }));
    // Hai dòng: tên vòng + vị trí trên mặt la bàn (trong / giữa / ngoài), để biết vòng nào là vòng nào.
    b.classList.add('lb-nut-vong');
    b.append(tao('span', '', TEN_VONG_NGAN[v]), tao('span', 'lb-vi-tri-vong', VI_TRI_VONG[v]));
    b.dataset.id = `vong-${v}`;
    b.title = `Hiện/ẩn vòng ${TEN_VONG[v]}`;
    nhomVong.append(b);
    return [v, b] as const;
  });
  dieuKhien.append(nhomBac, nhomVong);
  const chuLech = tao('p', 'lb-lech chu-phu');
  const chuHetHan = tao('p', 'chu-loi');
  const chuNhieu = tao('p', 'lb-canh-bao chu-phu', CHU_CANH_BAO_NHIEU);
  const chuNghieng = tao('p', 'chu-phu', CHU_NGHIENG_NHIEU);
  chuNghieng.dataset.id = 'la-ban-goi-y-nghieng';
  const chiTiet = tao('div', 'lb-chi-tiet');
  chiTiet.id = 'lb-chi-tiet';
  chiTiet.append(bang, dieuKhien, chuLech);
  the.append(hangDau, tomTat, chiTiet, chuHetHan, chuNghieng, chuNhieu);
  datGon(manNho());
  goiYNghieng();

  const khe = document.getElementById('khe-la-ban');
  if (khe) khe.append(the);
  else document.getElementById('khu-tren')?.append(the);

  // Màn nhỏ chỉ mở một bảng một lúc (như thanh công cụ): ghi nguồn đang mở thì tạm ẩn thẻ la bàn để khỏi đè lên nhau.
  const ghiNguon = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
  const anKhiGhiNguonMo = () =>
    the.toggleAttribute('data-an-tam', manNho() && !!ghiNguon?.classList.contains('maplibregl-compact-show'));
  if (ghiNguon) new MutationObserver(anKhiGhiNguonMo).observe(ghiNguon, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', anKhiGhiNguonMo);
  anKhiGhiNguonMo();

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
    if (!dangHien) {
      marker.addTo(map);
      dangHien = true;
      capNhatVungCham();
    }

    const kq = layKetQuaDoHuong()!;
    // Mặt la bàn: bắc của mặt = bắc đang dùng. Bắc từ nằm ở phương vị (bắc thật) = độ lệch.
    ve.mat.setAttribute('transform', `rotate(${t.loaiBac === 'tu' ? kq.doLech : 0})`);
    ve.tia.setAttribute('transform', `rotate(${t.gocBacThat})`);
    capNhatChu();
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
    // Mỗi cụm "Địa Tốn", "Tọa Càn/Càn/Tuất" không bị ngắt giữa chừng khi xuống dòng.
    tomTat.replaceChildren(
      ...(bat.length
        ? [
            ...bat.flatMap((v, i) => [i ? ' · ' : '', tao('span', 'lb-cum', `${TEN_VONG_NGAN[v]} ${kq.son[v]}`)]),
            ' — ',
            tao('span', 'lb-cum', `Tọa ${bat.map((v) => kq.sonToa[v]).join('/')}`),
          ]
        : ['Đang ẩn cả 3 vòng']),
    );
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

const VI_TRI_VONG: Record<Vong, string> = { dia: 'trong', nhan: 'giữa', thien: 'ngoài' };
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
