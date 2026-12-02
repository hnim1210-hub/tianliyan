// Công cụ mặt cắt địa hình (GOAL C2): nút "Mặt cắt" trên thanh công cụ → chạm điểm A, rồi điểm B trên bản đồ →
// bảng mặt cắt (thống kê + biểu đồ). Rê/chạm biểu đồ thì có dấu chạy theo trên bản đồ (2D và 3D).
// Ví dụ đời thường: cắt đôi quả núi bằng một nhát dao thẳng rồi nhìn vào mặt cắt để thấy dáng núi.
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
import { diemGanNhat, layMauMatCat, thongKe, type DiemLngLat, type MatCat } from './tinh-mat-cat.ts';
import './mat-cat.css';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CHU_CHON_A = 'Chạm bản đồ để chọn điểm đầu A.';
const CHU_CHON_B = 'Chạm bản đồ để chọn điểm cuối B.';
const CHU_DANG_DOC = 'Đang đọc cao độ dọc đường cắt…';
const CHU_CHON_LAI = 'Chạm bản đồ để bắt đầu mặt cắt mới, hoặc kéo dấu A/B để chỉnh.';

let matCatHienTai: MatCat | null = null;

/** Mặt cắt đang hiện (dữ liệu, để xuất ảnh/báo cáo – Q3); null nếu chưa có. */
export function layMatCatHienTai(): MatCat | null {
  return matCatHienTai;
}

/**
 * Vẽ lại mặt cắt thành ảnh PNG (cho bản xuất – Q3). Màu, chữ đọc từ token tại thời điểm gọi (theo giao diện sáng/tối đang dùng).
 * @param tiLe mật độ điểm ảnh (2 = nét trên màn Retina/bản in)
 */
export async function veAnhMatCat(mc: MatCat, rong = 800, cao = 300, tiLe = 2): Promise<Blob> {
  const coChu = docTokenSo('--co-chu');
  const svg = taoSvgMatCat(mc, rong, cao, mauDaDoc(), coChu, docToken('--phong-chu'));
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
  };
}

const tao = <K extends keyof HTMLElementTagNameMap>(tag: K, lop?: string, chu?: string) => {
  const e = document.createElement(tag);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};

/**
 * Gắn công cụ mặt cắt.
 * @param khe nơi đặt bảng mặt cắt (#khe-mat-cat trong khu trên)
 * @param nhomCongCu nơi thêm nút "Mặt cắt" (#nhom-cong-cu của thanh công cụ)
 */
export function khoiTaoMatCat(map: BanDo, khe: HTMLElement, nhomCongCu: HTMLElement): void {
  // --- Nút trên thanh công cụ
  const nhomNut = tao('div', 'nhom');
  nhomNut.setAttribute('role', 'group');
  nhomNut.setAttribute('aria-label', 'Mặt cắt địa hình');
  const nut = tao('button', 'nut', 'Mặt cắt');
  nut.type = 'button';
  nut.dataset.id = 'mat-cat';
  nut.addEventListener('click', () =>
    datTrangThai({ congCuCham: layTrangThai().congCuCham === 'mat-cat' ? 'cao-do' : 'mat-cat' }),
  );
  nhomNut.append(nut);
  nhomCongCu.append(nhomNut);

  // --- Bảng mặt cắt
  const bang = tao('section', 'the mc-bang');
  bang.setAttribute('aria-label', 'Mặt cắt địa hình');
  bang.hidden = true;
  const dau = tao('div', 'mc-dau');
  const tieuDe = tao('strong', undefined, 'Mặt cắt địa hình');
  const nutDong = tao('button', 'nut mc-dong', '×');
  nutDong.type = 'button';
  nutDong.setAttribute('aria-label', 'Đóng mặt cắt');
  nutDong.addEventListener('click', () => datTrangThai({ congCuCham: 'cao-do' }));
  dau.append(tieuDe, nutDong);
  const tin = tao('div', 'chu-phu mc-tin');
  tin.setAttribute('role', 'status');
  tin.setAttribute('aria-live', 'polite');
  const soLieu = tao('dl', 'mc-so-lieu');
  soLieu.hidden = true;
  const khungBieuDo = tao('div', 'mc-bieu-do');
  khungBieuDo.hidden = true;
  const ghiChu = tao('div', 'chu-phu mc-ghi-chu');
  ghiChu.hidden = true;
  bang.append(dau, tin, soLieu, khungBieuDo, ghiChu);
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

  // --- Bản đồ: đường A–B + dấu A, B (kéo được) + dấu con trỏ
  const taoDau = (chu: string) => {
    const e = tao('div', 'mc-dau-diem', chu);
    e.setAttribute('aria-label', `Điểm ${chu} của mặt cắt (kéo để chỉnh)`);
    const m = new maplibregl.Marker({ element: e, anchor: 'center', draggable: true });
    m.on('dragend', () => {
      const p = m.getLngLat();
      if (m === dauA) a = [p.lng, p.lat];
      else b = [p.lng, p.lat];
      capNhatDuong();
      if (a && b) void tinh();
    });
    return m;
  };
  const dauA = taoDau('A');
  const dauB = taoDau('B');
  const dauConTro = new maplibregl.Marker({ element: tao('div', 'mc-dau-con-tro'), anchor: 'center' });

  let a: DiemLngLat | null = null;
  let b: DiemLngLat | null = null;
  let phien = 0;
  let bc: BoCuc | null = null;
  let dConTro: number | null = null;

  const themLop = () => {
    if (map.getSource(ID_NGUON.matCat)) return;
    map.addSource(ID_NGUON.matCat, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer(
      {
        id: 'mat-cat-vien',
        type: 'line',
        source: ID_NGUON.matCat,
        layout: { 'line-cap': 'round' },
        paint: { 'line-color': docToken('--ban-do-mat-cat-vien'), 'line-width': docTokenSo('--ban-do-net-mat-cat-vien') },
      },
      lopNgayTren(map, 'mat-cat-vien'),
    );
    map.addLayer(
      {
        id: 'mat-cat-duong',
        type: 'line',
        source: ID_NGUON.matCat,
        layout: { 'line-cap': 'round' },
        paint: { 'line-color': docToken('--ban-do-mat-cat'), 'line-width': docTokenSo('--ban-do-net-mat-cat') },
      },
      lopNgayTren(map, 'mat-cat-duong'),
    );
  };
  if (map.loaded()) themLop();
  else map.once('load', themLop);

  function capNhatDuong() {
    if (!map.getSource(ID_NGUON.matCat)) themLop();
    const nguon = map.getSource(ID_NGUON.matCat) as GeoJSONSource;
    nguon.setData({
      type: 'FeatureCollection',
      features:
        a && b ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[...a], [...b]] } }] : [],
    });
    if (a) dauA.setLngLat([...a]).addTo(map);
    else dauA.remove();
    if (b) dauB.setLngLat([...b]).addTo(map);
    else dauB.remove();
  }

  function datTin(chu: string, loi = false) {
    tin.textContent = chu;
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }

  function boKetQua() {
    phien++;
    matCatHienTai = null;
    soLieu.hidden = true;
    khungBieuDo.hidden = true;
    ghiChu.hidden = true;
    anConTro();
  }

  async function tinh() {
    boKetQua();
    const phienNay = phien;
    datTin(CHU_DANG_DOC);
    const mc = await layMauMatCat(a!, b!, (z, x, y) => nguonDem.getDemTile(z, x, y), DEM.maxzoom, DEM.tileSize);
    if (phienNay !== phien) return; // đã chọn điểm khác / đóng trong lúc đọc
    matCatHienTai = mc;
    hienKetQua(mc);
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
    datTin(CHU_CHON_LAI);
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
    soLieu.hidden = false;
    khungBieuDo.hidden = false;
    ghiChu.hidden = false;
    ve();
  }

  /** Vẽ (lại) biểu đồ theo bề rộng thật của khung (gọi khi có kết quả, khi đổi cỡ). */
  function ve() {
    const mc = matCatHienTai;
    if (!mc || khungBieuDo.hidden) return;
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
      `Chạm hoặc rê trên biểu đồ để thấy vị trí trên bản đồ. Trục đứng phóng ×${phong >= 10 ? Math.round(phong) : phong.toFixed(1).replace('.', ',')} ` +
      `so với trục ngang; số cao độ là thật (không nhân phóng đại 3D). Lấy mẫu mỗi ~${Math.round(mc.buoc)} m.${thieu}`;
    if (dConTro !== null) datConTro(dConTro);
  }
  new ResizeObserver(() => ve()).observe(khungBieuDo);

  function anConTro() {
    dConTro = null;
    conTro.style.display = 'none';
    nhanConTro.hidden = true;
    dauConTro.remove();
  }

  function datConTro(d: number) {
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
    circle.style.display = p.caoDo === null ? 'none' : '';
    if (p.caoDo !== null) circle.setAttribute('cy', String(bc.y(p.caoDo)));
    conTro.style.display = '';
    const chu = `${p.caoDo === null ? 'Không có dữ liệu' : dinhDangCao(p.caoDo)} · cách A ${dinhDangKhoangCach(p.d)}`;
    nhanConTro.textContent = chu;
    nhanConTro.hidden = false;
    // Nhãn nằm bên phải con trỏ; quá nửa biểu đồ thì lật sang trái để không tràn mép.
    const lat = x > bc.rong / 2;
    nhanConTro.style.left = lat ? '' : `${x}px`;
    nhanConTro.style.right = lat ? `${bc.rong - x}px` : '';
    svg.setAttribute('aria-valuenow', String(Math.round(p.d)));
    svg.setAttribute('aria-valuetext', chu);
    dauConTro.setLngLat([p.lng, p.lat]).addTo(map);
  }

  // Rê chuột / chạm-kéo ngón tay trên biểu đồ. Ngón tay nhấc lên vẫn giữ dấu (tablet không có rê).
  const theoCon = (e: PointerEvent) => {
    if (!bc) return;
    const r = svg.getBoundingClientRect();
    datConTro(bc.d(e.clientX - r.left));
  };
  svg.addEventListener('pointerdown', (e) => {
    svg.setPointerCapture(e.pointerId);
    theoCon(e);
  });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || svg.hasPointerCapture(e.pointerId)) theoCon(e);
  });
  svg.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') anConTro();
  });
  svg.addEventListener('keydown', (e) => {
    const mc = matCatHienTai;
    if (!mc) return;
    const buoc = mc.tongKhoangCach / 100;
    const hien = dConTro ?? 0;
    const moi =
      e.key === 'ArrowRight' || e.key === 'ArrowUp' ? hien + buoc
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? hien - buoc
      : e.key === 'Home' ? 0
      : e.key === 'End' ? mc.tongKhoangCach
      : null;
    if (moi === null) return;
    e.preventDefault();
    datConTro(Math.min(mc.tongKhoangCach, Math.max(0, moi)));
  });

  // --- Chạm bản đồ khi đang ở chế độ mặt cắt: chọn A rồi B; đã đủ thì chạm tiếp là bắt đầu mặt cắt mới.
  map.on('click', (e: MapMouseEvent) => {
    if (layTrangThai().congCuCham !== 'mat-cat') return;
    const loai = phanLoaiDiem(map, e);
    if (loai !== 'ok') {
      datTin(loai === 'troi' ? CHU_BAU_TROI : CHU_QUA_XA, true);
      return;
    }
    const p: DiemLngLat = [e.lngLat.lng, e.lngLat.lat];
    if (!a || b) {
      a = p;
      b = null;
      boKetQua();
      datTin(CHU_CHON_B);
    } else {
      b = p;
      void tinh();
    }
    capNhatDuong();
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
}
