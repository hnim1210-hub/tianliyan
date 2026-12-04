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
import { ganChamGiu } from '../giao-dien/cham-ban-do.ts';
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
import { layBoGiu, phongQuanh, type HinhChuNhat } from '../giao-dien/vung-trong.ts';
import { DO_MO_LA_BAN, datTrangThai, layTrangThai, theoDoi } from '../trang-thai/trang-thai.ts';
import { HET_HAN_WMM } from './wmm.ts';

/** Chỗ trống không đủ cho la bàn cỡ chuẩn: thu nhỏ tới tối đa còn một nửa trước khi chịu để vòng ngoài bị che. */
const THU_NHO_TOI_THIEU = 0.5;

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
    // Chuột: chỉ chặn nút trái (giữ chuột phải trên la bàn vẫn kéo-xoay bản đồ như mọi chỗ khác).
    el.addEventListener('mousedown', (e) => (e as MouseEvent).button === 0 && e.stopPropagation());
    for (const loai of ['touchstart', 'click', 'dblclick'] as const) el.addEventListener(loai, (e) => e.stopPropagation());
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
    el.addEventListener('lostpointercapture', tha); // trình duyệt tự thu lại con trỏ (đổi tab, cảnh báo…): không kẹt "đang kéo"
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

  // ---------- Đặt bằng chạm giữ (cơ chế chạm chung: src/giao-dien/cham-ban-do.ts) ----------
  ganChamGiu(map, (e) => {
    const p = diemMatDat(e);
    if (!p) return false; // bầu trời / sát chân trời
    datTai(p.lng, p.lat);
    return true;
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

  // ---------- Giữ la bàn trong vùng trống (bộ điều phối chung src/giao-dien/vung-trong.ts, cùng mặt cắt) ----------
  // Ưu tiên: trọn vòng ngoài + tay nắm (co la bàn tới 50 % nếu cần) → tâm + tay nắm → tâm. Không co nhỏ tới mức hai vùng chạm
  // 44 px của tâm và tay nắm chồng nhau. Hết cách thì thu gọn thẻ la bàn (nếu người dùng chưa tự mở chi tiết).
  const boGiu = layBoGiu(map);
  const hcn = (e: Element): HinhChuNhat => e.getBoundingClientRect();
  const heSoHienTai = () => Number(dau.style.getPropertyValue('--la-ban-thu-nho') || 1);
  /** Hình trên màn tính từ hình học (hình bao phần tử phình ra khi bản đồ xoay): mặt la bàn nằm trên mặt đất nên hình tròn
   *  bán kính r hiện thành elip rộng r, cao r·cos(nghiêng), không đổi theo góc xoay. */
  function hinhChuan() {
    const tiLe = dau.offsetWidth / (2 * NUA_KHUNG) / heSoHienTai(); // px / đơn vị SVG ở cỡ chuẩn
    const det = Math.cos((map.getPitch() * Math.PI) / 180);
    const r0 = hcn(ve.tam), rTay = hcn(ve.tayNamHinh);
    const tam = { x: (r0.left + r0.right) / 2, y: (r0.top + r0.bottom) / 2 };
    // Tay nắm ở cỡ chuẩn: lùi vị trí đo được về cỡ chuẩn quanh tâm.
    const f0 = heSoHienTai();
    const tay = { x: tam.x + ((rTay.left + rTay.right) / 2 - tam.x) / f0, y: tam.y + ((rTay.top + rTay.bottom) / 2 - tam.y) / f0 };
    const elip = (x: number, y: number, r: number): HinhChuNhat =>
      ({ left: x - r * tiLe, right: x + r * tiLe, top: y - r * tiLe * det, bottom: y + r * tiLe * det });
    return { tiLe, tam, vong: elip(tam.x, tam.y, BAN_KINH_VONG.thien[1]), tay: elip(tay.x, tay.y, R_TAY_NAM_HINH), loi: elip(tam.x, tam.y, R_TAM) };
  }
  const dtLaBan = boGiu.dangKy({
    hinh: (f) => {
      if (!dangHien || dau.classList.contains('dang-keo')) return null; // đang kéo: không giành bản đồ với ngón tay
      const h = hinhChuan();
      const co = (r: HinhChuNhat) => phongQuanh(r, h.tam, f);
      return [[co(h.vong), co(h.tay)], [co(h.loi), co(h.tay)], [co(h.loi)]];
    },
    // Bỏ vòng ngoài (vẫn thấy tâm + tay nắm để thao tác) rẻ hơn bỏ một điểm mặt cắt; bỏ tay nắm thì đắt hơn.
    giaMuc: (m) => [0, 0.25, 1.5][m],
    soMucTron: 2, // mức 0, 1 đều còn tâm + tay nắm = giữ trọn la bàn
    neo: () => {
      const t = layLaBan().tam;
      return t ? [t.lng, t.lat] : null;
    },
    trenMan: () => {
      const k = hcn(map.getContainer()), t = hinhChuan().tam;
      return t.x >= k.left && t.x <= k.right && t.y >= k.top && t.y <= k.bottom;
    },
    coToiThieu: () => {
      const nghiengCham = Math.cos((Math.min(map.getPitch(), NGHIENG_TOI_DA_VUNG_CHAM) * Math.PI) / 180);
      const choCham = (docTokenSo('--nut-toi-thieu') + 1) / (R_TAY_NAM * hinhChuan().tiLe * nghiengCham);
      return Math.min(1, Math.max(THU_NHO_TOI_THIEU, choCham));
    },
    datCo: (f) => {
      if (f === heSoHienTai()) return;
      dau.style.setProperty('--la-ban-thu-nho', String(f));
      capNhatVungCham();
    },
    thuGon: (epBuoc) => {
      if (the.dataset.gon !== undefined || (nguoiDungMoChiTiet && !epBuoc)) return false;
      nguoiDungMoChiTiet = false;
      datGon(true);
      return true;
    },
  });
  const henBatBuoc = () => boGiu.yeuCau(true, dtLaBan);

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
  /** Người dùng đã tự bấm mở chi tiết: bộ giữ vùng trống không tự thu gọn lại. */
  let nguoiDungMoChiTiet = false;
  const nutChiTiet = nut('', () => {
    const mo = the.dataset.gon !== undefined;
    nguoiDungMoChiTiet = mo;
    datGon(!mo); // thẻ đổi cỡ → bộ giữ vùng trống (ResizeObserver) đo lại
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
  // Độ mờ MẶT la bàn (như la bàn in trên giấy can đặt lên bản đồ): chỉ vòng, vạch, chữ sơn mờ đi; tia, tâm, tay nắm, ô sơn
  // đang tô sáng luôn rõ. Cùng kiểu thanh trượt "Phóng đại độ cao" (nhom thanh-truot). Nhớ trên máy (trạng thái chung, nho-trang-thai).
  const truotMo = tao('label', 'nhom thanh-truot lb-do-mo');
  const oMo = document.createElement('input');
  Object.assign(oMo, { type: 'range', min: String(DO_MO_LA_BAN.min), max: String(DO_MO_LA_BAN.max), step: String(DO_MO_LA_BAN.buoc) });
  oMo.dataset.id = 'la-ban-do-mo';
  oMo.setAttribute('aria-label', 'Độ mờ mặt la bàn (độ rõ, %)');
  const soMo = document.createElement('output');
  oMo.addEventListener('input', () => datTrangThai({ doMoLaBan: Number(oMo.value) }));
  truotMo.title = 'Làm mờ mặt la bàn để thấy địa hình bên dưới (tia, tâm, tay nắm, sơn đang chỉ vẫn rõ)';
  truotMo.append(tao('span', '', 'Độ mờ'), oMo, soMo);
  const apDoMo = (phanTram: number) => {
    oMo.value = String(phanTram);
    soMo.textContent = `${phanTram} %`;
    const ro = phanTram / 100;
    dau.style.setProperty('--la-ban-do-ro', String(ro));
    // Chữ sơn mờ chậm hơn nền ô (căn bậc hai, có sàn – token): ở 30 % nền gần trong suốt mà chữ vẫn đọc được.
    const san = docTokenSo('--la-ban-do-ro-chu-toi-thieu') || 0.6;
    dau.style.setProperty('--la-ban-do-ro-chu', String(Math.round(Math.max(Math.sqrt(ro), Math.min(1, san)) * 1000) / 1000));
    dau.toggleAttribute('data-mo', phanTram < 100);
  };
  apDoMo(layTrangThai().doMoLaBan);
  theoDoi((t, cu) => t.doMoLaBan !== cu.doMoLaBan && apDoMo(t.doMoLaBan));
  dieuKhien.append(nhomBac, nhomVong, truotMo);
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
  // Gắn MỘT lần lúc khởi tạo (main.ts gọi khởi tạo một lần cho cả vòng đời trang); bật/tắt công cụ chỉ đổi trạng thái, không gắn lại
  // → không nhân bản khi mở lại. Khi la bàn tắt, thẻ đã ẩn nên đổi thuộc tính này vô hại.
  if (ghiNguon) new MutationObserver(anKhiGhiNguonMo).observe(ghiNguon, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', anKhiGhiNguonMo);
  anKhiGhiNguonMo();

  // ---------- Vẽ theo trạng thái ----------
  function capNhat(t: Readonly<TrangThaiLaBan>) {
    nutLaBan.setAttribute('aria-pressed', String(t.bat));
    nutLaBan.setAttribute('aria-label', t.bat ? 'Tắt la bàn' : 'Đặt la bàn ở giữa bản đồ');
    nutLaBan.title = t.bat
      ? 'Tắt la bàn (chạm giữ lên bản đồ để dời la bàn tới chỗ đó)'
      : 'Đặt la bàn 24 sơn ở giữa bản đồ (hoặc chạm giữ lên bản đồ để đặt tại chỗ đó)';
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

  return { bat, tat, datTai, layKetQuaDoHuong, layLaBan, datLaBan, doLechHienTai, lanGiuCuoi: () => boGiu.lanCuoi() };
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
