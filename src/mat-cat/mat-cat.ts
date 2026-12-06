// Công cụ mặt cắt địa hình (GOAL C2): nút "Mặt cắt" trên thanh công cụ → chạm điểm A, rồi điểm B trên bản đồ →
// bảng mặt cắt (thống kê + biểu đồ). Rê/chạm biểu đồ thì có dấu chạy theo trên bản đồ (2D và 3D).
// Ví dụ đời thường: cắt đôi quả núi bằng một nhát dao thẳng rồi nhìn vào mặt cắt để thấy dáng núi.
import { cuonToiTrongKhuTren } from './giu-khu-tren.ts';
import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import { lopNgayTren } from '../ban-do/tao-ban-do.ts';
import { DEM, ID_NGUON } from '../cau-hinh/nguon.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import { CHU_BAU_TROI, CHU_QUA_XA, phanLoaiDiem } from '../tim-kiem/cao-do-diem.ts';
import { datTrangThai, layTrangThai, theoDoi } from '../trang-thai/trang-thai.ts';
import {
  dinhDangCao,
  dinhDangKhoangCach,
  heSoPhongDung,
  taoBoCuc,
  taoSvgMatCat,
  veThanSvg,
  type BoCuc,
  type MauBieuDo,
} from './bieu-do.ts';
import { layBoGiu } from '../giao-dien/vung-trong.ts';
import {
  diemGanNhat,
  chiSoSauPhim,
  kinhDoLienMach,
  layMauMatCat,
  taoDiemMau,
  thongKe,
  type DiemLngLat,
  type MatCat,
  type PhimBieuDo,
} from './tinh-mat-cat.ts';
import './mat-cat.css';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CHU_CHON_A = 'Mặt cắt: chạm bản đồ chọn điểm đầu A.';
const CHU_CHON_B = 'Mặt cắt: chạm bản đồ chọn điểm cuối B.';
const CHU_DANG_DOC = 'Đang đọc cao độ dọc đường cắt…';
const CHU_CHON_LAI = 'Mặt cắt: chạm bản đồ để cắt mới, kéo dấu A/B để chỉnh.';

let matCatHienTai: MatCat | null = null;
/** Mở công cụ mặt cắt với A, B cho sẵn (Q3: "Bay tới" điểm khảo sát khôi phục mặt cắt đã lưu). Gán khi khởi tạo công cụ. */
let datABTuNgoai: ((a: DiemLngLat, b: DiemLngLat) => void) | null = null;

/** Mở mặt cắt A–B (bật công cụ mặt cắt, vẽ đường, đọc lại cao độ). Gọi trước khi khởi tạo công cụ thì không làm gì. */
export function moMatCat(a: DiemLngLat, b: DiemLngLat): void {
  datABTuNgoai?.(a, b);
}

/** Cỡ mặc định của ảnh mặt cắt xuất ra (điểm ảnh CSS × mật độ): vừa một nửa trang A4 dọc ở 150 dpi. */
export const ANH_MAT_CAT_MAC_DINH = { rong: 800, cao: 300, tiLe: 2 } as const;

/** Mặt cắt đang hiện (dữ liệu, để xuất ảnh/báo cáo – Q3); null nếu chưa có. */
export function layMatCatHienTai(): MatCat | null {
  return matCatHienTai;
}

/**
 * Vẽ lại mặt cắt thành ảnh PNG (cho bản xuất – Q3). Màu, chữ đọc từ token tại thời điểm gọi (theo giao diện sáng/tối đang dùng).
 * @param tiLe mật độ điểm ảnh (2 = nét trên màn Retina/bản in)
 * @param mau màu ghi đè (Q3: bản in PDF dùng màu giấy trắng cố định, không theo giao diện tối)
 */
export async function veAnhMatCat(
  mc: MatCat,
  rong = ANH_MAT_CAT_MAC_DINH.rong,
  cao = ANH_MAT_CAT_MAC_DINH.cao,
  tiLe = ANH_MAT_CAT_MAC_DINH.tiLe,
  mau: Partial<MauBieuDo> = {},
): Promise<Blob> {
  const coChu = docTokenSo('--co-chu');
  const svg = taoSvgMatCat(mc, rong, cao, { ...mauDaDoc(), ...mau }, coChu, docToken('--phong-chu'));
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const anh = new Image();
    anh.src = url;
    await anh.decode();
    const canvas = document.createElement('canvas');
    canvas.width = rong * tiLe;
    canvas.height = cao * tiLe;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(tiLe, tiLe);
    ctx.drawImage(anh, 0, 0, rong, cao);
    return await new Promise<Blob>((ok, loi) =>
      canvas.toBlob((b) => (b ? ok(b) : loi(new Error('Không tạo được ảnh mặt cắt'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Màu biểu đồ trên màn: tham chiếu token (tự đổi sáng/tối). */
function mauManHinh(): MauBieuDo {
  return {
    duong: 'var(--mau-mat-cat)',
    vung: 'var(--mau-mat-cat-vung)',
    thieu: 'var(--mau-mat-cat-thieu)',
    luoi: 'var(--mau-vien)',
    chu: 'var(--mau-chu)',
    chuPhu: 'var(--mau-chu-phu)',
    net: docTokenSo('--net-bieu-do'),
    banKinh: docTokenSo('--co-diem-bieu-do'),
    netLuoi: docTokenSo('--net-luoi-bieu-do'),
    daiVach: docTokenSo('--dai-vach-bieu-do'),
    netVienDiem: docTokenSo('--net-vien-diem-bieu-do'),
  };
}

/** Màu biểu đồ khi xuất ảnh: giá trị token đã đọc. */
function mauDaDoc(): MauBieuDo {
  return {
    duong: docToken('--mau-mat-cat'),
    vung: docToken('--mau-mat-cat-vung'),
    thieu: docToken('--mau-mat-cat-thieu'),
    luoi: docToken('--mau-vien'),
    chu: docToken('--mau-chu'),
    chuPhu: docToken('--mau-chu-phu'),
    nen: docToken('--mau-be-mat'),
    net: docTokenSo('--net-bieu-do'),
    banKinh: docTokenSo('--co-diem-bieu-do'),
    netLuoi: docTokenSo('--net-luoi-bieu-do'),
    daiVach: docTokenSo('--dai-vach-bieu-do'),
    netVienDiem: docTokenSo('--net-vien-diem-bieu-do'),
  };
}

/** Ở 3D, dấu nằm sau sườn núi: MapLibre mặc định làm mờ còn 0,2 (gần như mất) → dấu mặt cắt giữ rõ theo token. */
const moKhiKhuat = () => docToken('--ban-do-do-mo-dau-khuat');

const tao = <K extends keyof HTMLElementTagNameMap>(tag: K, lop?: string, chu?: string) => {
  const e = document.createElement(tag);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};

/**
 * Gắn công cụ mặt cắt.
 * @param khe nơi đặt bảng mặt cắt (#khe-mat-cat trong khu trên)
 * @param nhomCongCu nơi thêm nút "Mặt cắt" (#nhom-phan-tich của thanh công cụ)
 */
export function khoiTaoMatCat(map: BanDo, khe: HTMLElement, nhomCongCu: HTMLElement): void {
  // --- Nút trên thanh công cụ
  const nhomNut = tao('div', 'nhom');
  nhomNut.setAttribute('role', 'group');
  nhomNut.setAttribute('aria-label', 'Mặt cắt địa hình');
  const nut = tao('button', 'nut', 'Mặt cắt');
  nut.type = 'button';
  nut.dataset.id = 'mat-cat';
  nut.addEventListener('click', () => {
    const bat = layTrangThai().congCuCham !== 'mat-cat';
    datTrangThai({ congCuCham: bat ? 'mat-cat' : 'cao-do' });
    // Màn nhỏ: bật xong thì thu gọn "Công cụ" để chừa chỗ chạm bản đồ (bước tiếp theo là chạm A).
    const gon = document.querySelector<HTMLElement>('[data-id="cong-cu"]');
    if (bat && gon?.offsetParent && gon.getAttribute('aria-expanded') === 'true') gon.click();
  });
  nhomNut.append(nut);
  nhomCongCu.append(nhomNut);

  // --- Bảng mặt cắt: chưa có kết quả thì chỉ một dòng hướng dẫn + nút đóng; có kết quả thì thêm số liệu + biểu đồ (thu gọn được).
  const bang = tao('section', 'the mc-bang');
  bang.setAttribute('aria-label', 'Mặt cắt địa hình');
  bang.hidden = true;
  const dau = tao('div', 'mc-dau');
  const tin = tao('div', 'chu-phu mc-tin');
  tin.setAttribute('role', 'status');
  tin.setAttribute('aria-live', 'polite');
  const nutGon = tao('button', 'nut mc-nut-gon');
  nutGon.type = 'button';
  nutGon.hidden = true;
  nutGon.setAttribute('aria-controls', 'mc-chi-tiet');
  nutGon.addEventListener('click', () => {
    nguoiDungChonGon = true;
    datGon(!gon);
    if (!gon) hienTrongKhuTren();
  });
  const nutDong = tao('button', 'nut mc-dong', '×');
  nutDong.type = 'button';
  nutDong.setAttribute('aria-label', 'Đóng mặt cắt');
  nutDong.addEventListener('click', () => datTrangThai({ congCuCham: 'cao-do' }));
  dau.append(tin, nutGon, nutDong);
  const chiTiet = tao('div', 'mc-chi-tiet');
  chiTiet.id = 'mc-chi-tiet';
  chiTiet.hidden = true;
  const soLieu = tao('dl', 'mc-so-lieu');
  const khungBieuDo = tao('div', 'mc-bieu-do');
  const ghiChu = tao('div', 'chu-phu mc-ghi-chu');
  chiTiet.append(soLieu, khungBieuDo, ghiChu);
  bang.append(dau, chiTiet);
  khe.append(bang);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.classList.add('mc-svg');
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('role', 'slider');
  svg.setAttribute('aria-label', 'Vị trí trên mặt cắt (dùng phím mũi tên)');
  const thanSvg = document.createElementNS(SVG_NS, 'g');
  const conTro = document.createElementNS(SVG_NS, 'g');
  conTro.classList.add('mc-con-tro');
  conTro.innerHTML = '<line/><circle/>';
  svg.append(thanSvg, conTro);
  const nhanConTro = tao('div', 'mc-nhan-con-tro');
  nhanConTro.hidden = true;
  khungBieuDo.append(svg, nhanConTro);

  // --- Bản đồ: đường A–B (gấp khúc theo đường tròn lớn) + dấu A, B (kéo được) + dấu con trỏ
  let a: DiemLngLat | null = null;
  let b: DiemLngLat | null = null;
  let duongVe: [number, number][] = []; // toạ độ vẽ (kinh độ liền mạch qua 180°)
  let phien = 0;
  let bc: BoCuc | null = null;
  let dConTro: number | null = null;
  let gon = false;
  /** Người dùng đã tự bấm Gọn/Mở cho mặt cắt này (thì không tự thu gọn nữa); bảng đã tự thu gọn vì màn chật. */
  let nguoiDungChonGon = false;
  let tuThuGon = false;

  const taoDau = (chu: string) => {
    const e = tao('div', 'mc-dau-diem', chu);
    e.setAttribute('aria-label', `Điểm ${chu} của mặt cắt (kéo để chỉnh)`);
    const m = new maplibregl.Marker({ element: e, anchor: 'center', draggable: true, opacityWhenCovered: moKhiKhuat() });
    m.on('dragend', () => {
      const p = m.getLngLat().wrap();
      if (m === dauA) a = [p.lng, p.lat];
      else b = [p.lng, p.lat];
      capNhatDuong();
      if (a && b) void tinh(false);
      giuTrong(); // thả dấu dưới lớp phủ → dịch ra chỗ trống
    });
    return m;
  };
  const dauA = taoDau('A');
  const dauB = taoDau('B');
  const dauConTro = new maplibregl.Marker({ element: tao('div', 'mc-dau-con-tro'), anchor: 'center', opacityWhenCovered: moKhiKhuat() });

  const themLop = () => {
    if (map.getSource(ID_NGUON.matCat)) return;
    map.addSource(ID_NGUON.matCat, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    for (const [id, mau, net] of [
      ['mat-cat-vien', '--ban-do-mat-cat-vien', '--ban-do-net-mat-cat-vien'],
      ['mat-cat-duong', '--ban-do-mat-cat', '--ban-do-net-mat-cat'],
    ] as const)
      map.addLayer(
        {
          id,
          type: 'line',
          source: ID_NGUON.matCat,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': docToken(mau), 'line-width': docTokenSo(net) },
        },
        lopNgayTren(map, id),
      );
  };
  if (map.loaded()) themLop();
  else map.once('load', themLop);

  function capNhatDuong() {
    if (a && b) {
      const { diem } = taoDiemMau(a, b, DEM.maxzoom, DEM.tileSize);
      const lng = kinhDoLienMach(diem.map((p) => p.lng));
      duongVe = diem.map((p, i) => [lng[i], p.lat]);
    } else duongVe = [];
    if (!map.getSource(ID_NGUON.matCat)) themLop();
    (map.getSource(ID_NGUON.matCat) as GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: duongVe.length ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: duongVe } }] : [],
    });
    if (a) dauA.setLngLat([...a]).addTo(map);
    else dauA.remove();
    // B vẽ theo kinh độ liền mạch với A (đường qua kinh tuyến 180° không bị dấu B nhảy sang mép kia).
    if (b) dauB.setLngLat(duongVe.length ? duongVe[duongVe.length - 1] : [...b]).addTo(map);
    else dauB.remove();
  }

  /**
   * Giữ A, B VÀ dấu con trỏ (nếu đang hiện) CÙNG LÚC trong vùng trống của bản đồ – không bị bảng, chú giải, nút che;
   * dời con trỏ không được đẩy A/B vào dưới lớp phủ (cả ba cùng là một nhóm điểm phải lộ).
   */
  const banKinhDau = () => docTokenSo('--nut-toi-thieu') / 2;
  function diemCanThay(): [number, number][] {
    if (!a) return [];
    const ds: [number, number][] = [[...a]];
    if (duongVe.length) ds.push(duongVe[duongVe.length - 1]);
    if (dConTro !== null && matCatHienTai) {
      const i = matCatHienTai.diem.indexOf(diemGanNhat(matCatHienTai, dConTro));
      if (duongVe[i]) ds.push(duongVe[i]);
    }
    return ds;
  }
  // Giữ A, B, con trỏ trong vùng trống qua bộ điều phối chung (cùng la bàn): một lần dịch cho mọi công cụ, không tự thu nhỏ
  // bản đồ. Không vừa thì thu gọn bảng mặt cắt về một dòng tóm tắt (trừ khi người dùng đã tự bấm Gọn/Mở) – thấy A, B quan trọng hơn.
  const boGiu = layBoGiu(map);
  /** Ô vuông chạm quanh một điểm. Dấu đang trên bản đồ thì đo chính dấu đó (đúng chỗ người dùng thấy, kể cả khi 3D có địa hình). */
  const hinhDiem = (d: [number, number], dau?: maplibregl.Marker) => {
    const r = banKinhDau();
    const e = dau?.getElement();
    let x: number, y: number;
    if (e?.isConnected) {
      const h = e.getBoundingClientRect();
      [x, y] = [h.left + h.width / 2, h.top + h.height / 2];
    } else {
      const c = map.getContainer().getBoundingClientRect();
      const p = map.project(d);
      [x, y] = [c.left + p.x, c.top + p.y];
    }
    return { left: x - r, right: x + r, top: y - r, bottom: y + r };
  };
  const dtMatCat = boGiu.dangKy({
    // Mức ưu tiên: cả A, B, con trỏ → (không vừa) con trỏ + A → con trỏ + B → con trỏ (điểm người dùng đang xem quan trọng nhất);
    // chưa có con trỏ: A + B → A → B.
    hinh: () => {
      const ds = bang.hidden ? [] : diemCanThay();
      if (!ds.length) return null;
      const h = ds.map((d, i) => hinhDiem(d, [dauA, dauB, dauConTro][i]));
      if (h.length === 1) return [h];
      const [hA, hB, hCon] = h;
      // Không có con trỏ: A + B → A → B (ít nhất một đầu đoạn cắt lộ ra).
      if (!hCon) return [h, [hA], [hB]];
      return [h, [hCon, hA], [hCon, hB], [hCon]];
    },
    // Giá = số điểm bị bỏ (có con trỏ: [A,B,con] → [con,A] → [con,B] → [con]; không có: [A,B] → [A] → [B]).
    giaMuc: (m) => [0, 1, 1, 2][m],
    neo: () => {
      if (!a) return null;
      const b2 = duongVe.at(-1) ?? a; // B theo kinh độ liền mạch với A (qua kinh tuyến 180°)
      return [(a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2];
    },
    trenMan: () => {
      const c = map.getCanvas();
      return [a, duongVe.at(-1)].filter(Boolean).every((d) => {
        const p = map.project(d as [number, number]);
        return p.x >= 0 && p.y >= 0 && p.x <= c.clientWidth && p.y <= c.clientHeight;
      });
    },
    thuGon: (epBuoc) => {
      // Người dùng đã tự bấm Gọn/Mở: tôn trọng – trừ khi ép (công cụ khác đang được thao tác, xem bộ điều phối).
      if (gon || !matCatHienTai || (nguoiDungChonGon && !epBuoc)) return false;
      nguoiDungChonGon = false;
      tuThuGon = true;
      datGon(true);
      return true;
    },
  });
  const giuTrong = () => boGiu.yeuCau(true, dtMatCat);

  function datTin(chu: string, loi = false) {
    tin.textContent = chu;
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }

  function datGon(g: boolean) {
    gon = g;
    chiTiet.hidden = g || !matCatHienTai;
    nutGon.textContent = g ? 'Mở' : 'Gọn';
    nutGon.setAttribute('aria-expanded', String(!g));
    nutGon.setAttribute('aria-label', g ? 'Mở rộng bảng mặt cắt' : 'Thu gọn bảng mặt cắt');
    if (matCatHienTai) datTin(g ? tomTat(matCatHienTai) : CHU_CHON_LAI);
    if (!g) ve();
  }

  function boKetQua() {
    phien++;
    nguoiDungChonGon = false;
    if (tuThuGon) gon = false; // mặt cắt mới: mở lại bảng nếu lần trước chỉ tự thu gọn vì màn chật
    tuThuGon = false;
    matCatHienTai = null;
    chiTiet.hidden = true;
    nutGon.hidden = true;
    anConTro();
  }

  async function tinh(giuTrongSau: boolean) {
    boKetQua();
    const phienNay = phien;
    datTin(CHU_DANG_DOC);
    const mc = await layMauMatCat(a!, b!, (z, x, y) => nguonDem.getDemTile(z, x, y), DEM.maxzoom, DEM.tileSize);
    if (phienNay !== phien) return; // đã chọn điểm khác / đóng trong lúc đọc
    matCatHienTai = mc;
    hienKetQua(mc);
    if (giuTrongSau) giuTrong(); // bộ điều phối đo ở khung hình sau, khi bảng đã giãn ra
  }

  function tomTat(mc: MatCat): string {
    const tk = thongKe(mc);
    return tk
      ? `${dinhDangKhoangCach(mc.tongKhoangCach)} · cao nhất ${dinhDangCao(tk.caoNhat.caoDo!)} · chênh ${dinhDangCao(tk.chenhCao)}`
      : CHU_CHON_LAI;
  }

  function hienKetQua(mc: MatCat) {
    const tk = thongKe(mc);
    if (!tk) {
      datTin(
        mc.loiTai
          ? 'Không tải được dữ liệu cao độ dọc đường cắt (lỗi mạng hoặc máy chủ). Thử lại sau.'
          : 'Đường cắt nằm hoàn toàn ngoài vùng có dữ liệu cao độ.',
        true,
      );
      return;
    }
    const muc: [string, string][] = [
      ['Dài', dinhDangKhoangCach(mc.tongKhoangCach)],
      ['Cao nhất', dinhDangCao(tk.caoNhat.caoDo!)],
      ['Thấp nhất', dinhDangCao(tk.thapNhat.caoDo!)],
      ['Chênh cao', dinhDangCao(tk.chenhCao)],
    ];
    if (tk.chenhAB !== null) muc.push(['A → B', `${tk.chenhAB >= 0 ? '+' : '−'}${dinhDangCao(Math.abs(tk.chenhAB))}`]);
    soLieu.replaceChildren(
      ...muc.map(([ten, gt]) => {
        const o = tao('div', 'mc-muc');
        o.append(tao('dt', 'chu-phu', ten), tao('dd', undefined, gt));
        return o;
      }),
    );
    nutGon.hidden = false;
    datGon(gon);
    hienTrongKhuTren();
  }

  /** Khu trên thấp (điện thoại ngang) phải cuộn: đưa bảng mặt cắt vào tầm nhìn khi có kết quả / mở chi tiết (không cuộn quá thanh công cụ). */
  function hienTrongKhuTren() {
    requestAnimationFrame(() => cuonToiTrongKhuTren(bang));
  }

  /** Vẽ (lại) biểu đồ theo bề rộng thật của khung (gọi khi có kết quả, khi đổi cỡ). */
  function ve() {
    const mc = matCatHienTai;
    if (!mc || chiTiet.hidden) return;
    const rong = Math.round(khungBieuDo.clientWidth);
    const cao = docTokenSo('--cao-bieu-do-mat-cat');
    if (rong <= 0) return;
    const coChu = docTokenSo('--co-chu-nho');
    bc = taoBoCuc(mc, rong, cao, coChu);
    svg.setAttribute('width', String(rong));
    svg.setAttribute('height', String(cao));
    svg.setAttribute('viewBox', `0 0 ${rong} ${cao}`);
    thanSvg.innerHTML = veThanSvg(mc, bc, mauManHinh(), coChu);
    svg.setAttribute('aria-valuemin', '0');
    svg.setAttribute('aria-valuemax', String(Math.round(mc.tongKhoangCach)));
    const phong = heSoPhongDung(bc);
    const thieu = mc.soDiemThieu > 0 ? ` ${Math.round((100 * mc.soDiemThieu) / mc.diem.length)} % đường cắt không có dữ liệu (dải xám).` : '';
    ghiChu.textContent =
      `Chạm/rê biểu đồ để thấy vị trí trên bản đồ. Trục đứng phóng ×${phong >= 10 ? Math.round(phong) : phong.toFixed(1).replace('.', ',')}; ` +
      `cao độ thật (không nhân phóng đại 3D), mẫu ~${Math.round(mc.buoc)} m.${thieu}`;
    if (dConTro !== null) datConTro(dConTro, false);
  }
  new ResizeObserver(() => ve()).observe(khungBieuDo);

  function anConTro() {
    dConTro = null;
    conTro.classList.remove('hien');
    nhanConTro.hidden = true;
    dauConTro.remove();
  }

  function datConTro(d: number, giuThay = true) {
    const mc = matCatHienTai;
    if (!mc || !bc) return;
    const p = diemGanNhat(mc, d);
    dConTro = p.d;
    const x = bc.x(p.d);
    const [line, circle] = conTro.children as unknown as [SVGLineElement, SVGCircleElement];
    line.setAttribute('x1', String(x));
    line.setAttribute('x2', String(x));
    line.setAttribute('y1', String(bc.tren));
    line.setAttribute('y2', String(bc.cao - bc.duoi));
    circle.setAttribute('cx', String(x));
    circle.setAttribute('r', String(docTokenSo('--co-diem-bieu-do')));
    circle.style.visibility = p.caoDo === null ? 'hidden' : '';
    if (p.caoDo !== null) circle.setAttribute('cy', String(bc.y(p.caoDo)));
    conTro.classList.add('hien');
    const chu = `${p.caoDo === null ? 'Không có dữ liệu' : dinhDangCao(p.caoDo)} · cách A ${dinhDangKhoangCach(p.d)}`;
    nhanConTro.textContent = chu;
    nhanConTro.hidden = false;
    // Nhãn nằm ở hàng trên cùng (chừa sẵn trong bố cục), bên phải con trỏ; quá nửa biểu đồ thì lật sang trái.
    const lat = x > bc.rong / 2;
    nhanConTro.style.left = lat ? '' : `${x}px`;
    nhanConTro.style.right = lat ? `${bc.rong - x}px` : '';
    svg.setAttribute('aria-valuenow', String(Math.round(p.d)));
    svg.setAttribute('aria-valuetext', chu);
    const i = mc.diem.indexOf(p);
    const viTri: [number, number] = duongVe[i] ?? [p.lng, p.lat];
    dauConTro.setLngLat(viTri).addTo(map);
    // Dấu con trỏ bị che (người dùng đã kéo bản đồ đi) → dịch cho lộ ra, giữ cả A, B cùng lộ.
    if (giuThay) giuTrong();
  }

  // Rê chuột / chạm-kéo ngón tay trên biểu đồ. Ngón tay nhấc lên vẫn giữ dấu (tablet không có rê).
  const theoCon = (e: PointerEvent) => {
    if (!bc) return;
    const r = svg.getBoundingClientRect();
    datConTro(bc.d(e.clientX - r.left), e.type !== 'pointermove' || e.pointerType !== 'mouse');
  };
  svg.addEventListener('pointerdown', (e) => {
    svg.setPointerCapture(e.pointerId);
    theoCon(e);
  });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || svg.hasPointerCapture(e.pointerId)) theoCon(e);
  });
  svg.addEventListener('pointerup', (e) => {
    if (dConTro !== null && e.pointerType !== 'mouse') datConTro(dConTro); // nhấc ngón: dấu cuối cùng phải lộ
  });
  svg.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') anConTro();
  });
  const PHIM: Record<string, PhimBieuDo> = {
    ArrowRight: 'sau',
    ArrowUp: 'sau',
    ArrowLeft: 'truoc',
    ArrowDown: 'truoc',
    Home: 'dau',
    End: 'cuoi',
  };
  svg.addEventListener('keydown', (e) => {
    const mc = matCatHienTai;
    const phim = PHIM[e.key];
    if (!mc || !phim) return;
    e.preventDefault();
    datConTro(mc.diem[chiSoSauPhim(mc, dConTro, phim)].d);
  });

  // --- Chạm bản đồ khi đang ở chế độ mặt cắt: chọn A rồi B; đã đủ thì chạm tiếp là bắt đầu mặt cắt mới.
  // Gắn MỘT lần lúc khởi tạo (main.ts gọi khởi tạo một lần cho cả vòng đời trang); bật/tắt công cụ chỉ đổi trạng thái, không gắn lại
  // → không nhân bản khi mở lại. Tắt mặt cắt thì handler tự bỏ qua (congCuCham khác 'mat-cat').
  map.on('click', (e: MapMouseEvent) => {
    if (layTrangThai().congCuCham !== 'mat-cat') return;
    const loai = phanLoaiDiem(map, e);
    if (loai !== 'ok') {
      datTin(loai === 'troi' ? CHU_BAU_TROI : CHU_QUA_XA, true);
      return;
    }
    const w = e.lngLat.wrap();
    const p: DiemLngLat = [w.lng, w.lat];
    if (!a || b) {
      a = p;
      b = null;
      boKetQua();
      datTin(CHU_CHON_B);
      capNhatDuong();
      giuTrong();
    } else {
      b = p;
      capNhatDuong();
      void tinh(true);
    }
  });

  // --- Bật/tắt chế độ theo trạng thái chung
  const apDung = () => {
    const bat = layTrangThai().congCuCham === 'mat-cat';
    nut.setAttribute('aria-pressed', String(bat));
    nut.setAttribute('aria-label', bat ? 'Mặt cắt: đang bật – bấm để tắt' : 'Mặt cắt: chọn 2 điểm để xem dáng đất');
    if (bat === !bang.hidden) return;
    bang.hidden = !bat;
    if (bat) {
      datTin(CHU_CHON_A);
    } else {
      a = b = null;
      boKetQua();
      if (map.getSource(ID_NGUON.matCat)) capNhatDuong();
      else (dauA.remove(), dauB.remove());
    }
  };
  apDung();
  theoDoi((t, cu) => {
    if (t.congCuCham !== cu.congCuCham) apDung();
  });
  // Q3: khôi phục mặt cắt đã lưu kèm điểm khảo sát (bật công cụ → đặt A, B → đọc cao độ như khi chạm).
  datABTuNgoai = (pa, pb) => {
    datTrangThai({ congCuCham: 'mat-cat' });
    a = [pa[0], pa[1]];
    b = [pb[0], pb[1]];
    capNhatDuong();
    void tinh(true);
  };
}
