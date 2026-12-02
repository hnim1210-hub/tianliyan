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
import {
  BAN_KINH_VONG,
  canChu,
  datVungCham,
  latChu,
  NUA_KHUNG,
  R_TAM,
  R_TAY_NAM,
  R_TAY_NAM_HINH,
  taoMatLaBan,
} from './mat-la-ban.ts';
import { CAC_VONG, DANH_SACH_SON, soSon, soSonToa, TEN_VONG, TEN_VONG_NGAN, type Vong } from './son.ts';
import {
  datLaBan,
  doLechHienTai,
  layKetQuaDoHuong,
  layLaBan,
  theoDoiLaBan,
  type TrangThaiLaBan,
} from './trang-thai-la-ban.ts';
import { chonCoVaDichChuyen, phongQuanh, type HinhChuNhat } from './vung-trong.ts';
import { HET_HAN_WMM } from './wmm.ts';

/** Chạm giữ bao lâu thì đặt la bàn; ngón tay xê dịch quá bấy nhiêu px thì coi là kéo bản đồ (huỷ). */
const GIU_MS = 600;
const XE_DICH_PX = 10;
/** Chỉ chặn cú click đến trong khoảng này sau khi nhả lần giữ (click của chính lần nhả đó đến ngay lập tức). */
const CHAN_CLICK_MS = 300;
/** Chỗ trống không đủ cho la bàn cỡ chuẩn: thu nhỏ dần (bước 5 %) tới tối đa còn một nửa trước khi chịu để vòng ngoài bị che. */
const THU_NHO_TOI_THIEU = 0.5;
const BUOC_THU_NHO = 0.05;
/** Lớp phủ trên bản đồ mà la bàn không được nằm dưới (khu trên, nút bản đồ, ghi nguồn, ghi chú, thước, mã bản). */
const LOP_PHU = [
  '#khu-tren > *',
  '.maplibregl-ctrl-top-right > *',
  '.maplibregl-ctrl-top-left > *',
  '.maplibregl-ctrl-bottom-right > *',
  '.maplibregl-ctrl-bottom-left > *',
  '#phien-ban',
];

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
    const tha = () => {
      if (!dau.classList.contains('dang-keo')) return;
      dau.classList.remove('dang-keo');
      henBatBuoc(); // thả tâm/tia dưới thẻ → tự dịch ra chỗ trống
    };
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
  let diemDau: { x: number; y: number; id: number; camUng: boolean } | null = null;
  /** Lần chạm giữ vừa đặt la bàn (id con trỏ): chỉ cú click sinh ra khi nhả CHÍNH lần giữ này bị chặn. */
  let giuVuaDat: number | null = null;
  /** Hạn chót chặn click (performance.now()); 0 = không chặn. */
  let chanClickDen = 0;
  const huyGiu = () => {
    clearTimeout(hen);
    diemDau = null;
  };
  const vungBanDo = map.getCanvasContainer();
  vungBanDo.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return huyGiu(); // ngón thứ hai (chụm/xoay) hoặc chuột phải → huỷ
    diemDau = { x: e.clientX, y: e.clientY, id: e.pointerId, camUng: e.pointerType === 'touch' };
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
  // Nhả tay sau lần giữ đã đặt la bàn: chuột sinh một "click" NGAY sau đó → chặn đúng cú click này để ô cao độ không chọn
  // điểm. Chỉ chặn click do con trỏ sinh ra (detail > 0, không phải phím Enter/Space) và chỉ trong CHAN_CLICK_MS; mọi lần
  // nhấn mới (pointerdown, phím) xoá cờ. Cảm ứng thường không sinh click: cờ hết hạn, không nuốt chạm/phím thật nào.
  const xoaChan = () => {
    chanClickDen = 0;
    giuVuaDat = null;
  };
  document.addEventListener('pointerdown', xoaChan, true);
  document.addEventListener('keydown', xoaChan, true);
  document.addEventListener(
    'pointerup',
    (e) => {
      if (giuVuaDat !== e.pointerId) return;
      giuVuaDat = null;
      chanClickDen = performance.now() + CHAN_CLICK_MS;
    },
    true,
  );
  map.getContainer().addEventListener(
    'click',
    (e) => {
      if (!chanClickDen || performance.now() > chanClickDen || e.detail === 0) return;
      chanClickDen = 0;
      e.stopPropagation();
    },
    true,
  );
  // Chạm giữ trên cảm ứng: trình duyệt còn bật menu ngữ cảnh → chặn RIÊNG lúc đó; chuột phải trên máy tính giữ menu bình thường.
  vungBanDo.addEventListener('contextmenu', (e) => {
    if (diemDau?.camUng || giuVuaDat !== null) e.preventDefault();
  });

  function datTai(lng: number, lat: number) {
    const t = layLaBan();
    // Màn nhỏ chỉ mở một bảng một lúc: ghi nguồn đang mở thì đóng lại để thẻ la bàn hiện (CSS ẩn thẻ khi ghi nguồn mở).
    if (manNho())
      (document.querySelector('.maplibregl-compact-show > .maplibregl-ctrl-attrib-button') as HTMLElement | null)?.click();
    // Lần đầu: tia chỉ lên phía trên màn hình (dễ thấy tay nắm). Các lần sau giữ hướng cũ.
    datLaBan({ bat: true, tam: { lng, lat }, ...(t.tam ? {} : { gocBacThat: map.getBearing() }) });
    henBatBuoc();
  }

  // ---------- Giữ la bàn trong vùng trống ----------
  // Sau MỌI sự kiện có thể làm la bàn bị che (đặt, thả kéo, thẻ/ô cao độ/thông báo/ghi chú/ghi nguồn hiện-ẩn-đổi cỡ, xoay,
  // nghiêng, đổi cỡ màn), tính vùng trống từ tất cả lớp phủ và dịch bản đồ ít nhất có thể. Ưu tiên giữ trọn vòng ngoài + tay nắm;
  // màn quá nhỏ thì giữ tâm + tay nắm; nữa thì giữ tâm. Người dùng tự kéo bản đồ đưa la bàn ra khỏi màn thì không kéo lại.
  let henTrong = 0;
  /** Lần tính sắp tới phải kéo la bàn vào màn kể cả khi nó đang ở ngoài (đặt, thả kéo, xoay, nghiêng, đổi cỡ màn). */
  let batBuocLanToi = false;
  /** Kết quả lần tính vùng trống gần nhất (cho script kiểm). */
  let lanGiuCuoi: unknown = null;
  function henGiuTrong(batBuoc = false) {
    batBuocLanToi ||= batBuoc === true;
    if (henTrong) return;
    henTrong = requestAnimationFrame(() => {
      henTrong = 0;
      if (map.isMoving()) return map.once('moveend', () => henGiuTrong());
      const bb = batBuocLanToi;
      batBuocLanToi = false;
      giuTrong(bb);
    });
  }
  const henBatBuoc = () => henGiuTrong(true);
  const hcn = (e: Element): HinhChuNhat => e.getBoundingClientRect();
  /** batBuoc = false (lớp phủ đổi cỡ): la bàn đang nằm ngoài màn do người dùng tự kéo bản đồ đi thì để yên. */
  function giuTrong(batBuoc: boolean) {
    if (!dangHien || dau.classList.contains('dang-keo')) return;
    const khung = hcn(map.getContainer());
    // Hình trên màn hình tính từ hình học (không dùng hình bao của phần tử: bản đồ xoay làm hình bao phình ra).
    // Mặt la bàn nằm trên mặt đất: hình tròn bán kính r hiện thành elip rộng r, cao r·cos(nghiêng), không đổi theo góc xoay.
    const tiLe = dau.offsetWidth / (2 * NUA_KHUNG);
    const det = Math.cos((map.getPitch() * Math.PI) / 180);
    const r0 = hcn(ve.tam);
    const giuaTam = { x: (r0.left + r0.right) / 2, y: (r0.top + r0.bottom) / 2 };
    const elip = (x: number, y: number, r: number): HinhChuNhat =>
      ({ left: x - r * tiLe, right: x + r * tiLe, top: y - r * tiLe * det, bottom: y + r * tiLe * det });
    const tam = elip(giuaTam.x, giuaTam.y, R_TAM);
    const rTay = hcn(ve.tayNamHinh);
    const tayNamHt = elip((rTay.left + rTay.right) / 2, (rTay.top + rTay.bottom) / 2, R_TAY_NAM_HINH);
    const ngoaiMan = giuaTam.x < khung.left || giuaTam.x > khung.right || giuaTam.y < khung.top || giuaTam.y > khung.bottom;
    if (ngoaiMan && !batBuoc) return;
    const khuTren = hcn(document.getElementById('khu-tren')!);
    const vatCan = LOP_PHU.flatMap((s) => [...document.querySelectorAll<HTMLElement>(s)])
      .filter((e) => e.offsetParent && !e.hidden && e.offsetWidth && e.offsetHeight)
      .map((e) => {
        const r = hcn(e);
        // Khu trên cuộn được: phần đã cuộn khuất không che bản đồ.
        return e.parentElement?.id === 'khu-tren'
          ? { left: r.left, right: r.right, top: Math.max(r.top, khuTren.top), bottom: Math.min(r.bottom, khuTren.bottom) }
          : r;
      })
      .filter((r) => r.bottom > r.top);
    // Đo ở cỡ hiện tại rồi quy về cỡ chuẩn (hệ số 1) quanh tâm, để chọn lại cỡ lớn nhất vừa chỗ trống mỗi lần.
    const heSoCu = Number(dau.style.getPropertyValue('--la-ban-thu-nho') || 1);
    const chuan = (r: HinhChuNhat) => phongQuanh(r, giuaTam, 1 / heSoCu);
    const tayNam = chuan(tayNamHt), tamChuan = chuan(tam);
    const vongNgoai = chuan(elip(giuaTam.x, giuaTam.y, BAN_KINH_VONG.thien[1]));
    // Không co nhỏ tới mức tâm và tay nắm gần nhau hơn hai vùng chạm 44 px (vùng chạm ưu tiên hơn việc lộ trọn vòng ngoài).
    const nghiengCham = Math.cos((Math.min(map.getPitch(), NGHIENG_TOI_DA_VUNG_CHAM) * Math.PI) / 180);
    const coToiThieuChoCham = (docTokenSo('--nut-toi-thieu') + 1) / (R_TAY_NAM * (tiLe / heSoCu) * nghiengCham);
    const kq = chonCoVaDichChuyen(
      [[vongNgoai, tayNam], [tamChuan, tayNam], [tamChuan]],
      giuaTam, vatCan, khung, docTokenSo('--khoang-2'), Math.min(1, Math.max(THU_NHO_TOI_THIEU, coToiThieuChoCham)), BUOC_THU_NHO,
    );
    lanGiuCuoi = { kq, vatCan, khung, heSoCu };
    if (!kq) return;
    if (kq.heSo !== heSoCu) {
      dau.style.setProperty('--la-ban-thu-nho', String(kq.heSo));
      capNhatVungCham();
    }
    if (kq.dx || kq.dy) map.panBy([-kq.dx, -kq.dy], { duration: 300 });
  }
  const theoDoiCo = new ResizeObserver(() => henGiuTrong());
  for (const s of ['#khu-tren', '.maplibregl-ctrl-top-right', '.maplibregl-ctrl-bottom-right', '.maplibregl-ctrl-bottom-left'])
    for (const e of document.querySelectorAll(s)) theoDoiCo.observe(e);
  map.on('rotateend', henBatBuoc);
  map.on('pitchend', henBatBuoc);
  map.on('resize', henBatBuoc);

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
  const nutChiTiet = nut('', () => datGon(the.dataset.gon === undefined)); // thẻ đổi cỡ → ResizeObserver giữ la bàn không bị che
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
      canChu(ve);
      void document.fonts?.ready.then(() => canChu(ve)); // phông nạp xong chữ đổi bề rộng
    }

    const kq = layKetQuaDoHuong()!;
    // Mặt la bàn: bắc của mặt = bắc đang dùng. Bắc từ nằm ở phương vị (bắc thật) = độ lệch.
    for (const g of ve.mat) g.setAttribute('transform', `rotate(${t.loaiBac === 'tu' ? kq.doLech : 0})`);
    for (const g of ve.tia) g.setAttribute('transform', `rotate(${t.gocBacThat})`);
    capNhatChu();
    for (const v of CAC_VONG) {
      for (const g of ve.vong[v]) g.style.display = t.vong[v] ? '' : 'none';
      for (const o of cot[v].o) o.hidden = !t.vong[v];
      // Một nguồn duy nhất cho sơn hướng/tọa: soSon / soSonToa (cùng hàm KetQuaDoHuong dùng).
      const iH = soSon(kq.goc, v), iT = soSonToa(kq.goc, v);
      const chuVong = ve.vong[v][1].children;
      ve.quatSon[v].forEach((p, i) => {
        for (const e of [p, chuVong[i]]) {
          e.classList.toggle('huong', i === iH);
          e.classList.toggle('toa', i === iT);
        }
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

  return { bat, tat, datTai, layKetQuaDoHuong, layLaBan, datLaBan, doLechHienTai, lanGiuCuoi: () => lanGiuCuoi };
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
