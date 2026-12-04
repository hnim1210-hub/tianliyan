// Vẽ mặt la bàn bằng SVG: 3 vòng 24 sơn, vạch bắc, tia hướng, tia tọa, tâm kéo được.
// Màu/nét/cỡ chữ lấy từ token qua lớp CSS (la-ban.css); ở đây chỉ có hình học (đơn vị của khung SVG).
// Khung SVG: tâm (0, 0), trục y hướng xuống, góc 0° = lên trên = Bắc của mặt la bàn, tăng theo chiều kim đồng hồ.
import { CAC_VONG, DANH_SACH_SON, khoangSon, type Vong } from './son.ts';

/** Bán kính (đơn vị SVG) trong/ngoài của mỗi vòng: Địa trong cùng, Nhân giữa, Thiên ngoài cùng (như la bàn Tam Hợp). */
/** Vòng Địa (vòng chính, chữ to đậm) rộng hơn để chữ dài như "Canh", "Khôn" có lề. */
export const BAN_KINH_VONG: Record<Vong, [number, number]> = { dia: [76, 124], nhan: [124, 162], thien: [162, 198] };
/** Lề tối thiểu giữa chữ và viền ô (đơn vị SVG); chữ dài hơn ô trừ lề thì được nén vừa. */
const LE_CHU = 4;
export const R_TAM = 26; // hình tâm
export const R_TAY_NAM = 226; // tay nắm cuối tia hướng
/** Bán kính hình tay nắm nhìn thấy. */
export const R_TAY_NAM_HINH = 12;
const R_TAY_NAM_CHAM = 30; // vùng chạm của tay nắm
/**
 * Trần bán kính vùng chạm (đơn vị SVG): tâm và tay nắm cách nhau 226, mỗi vùng ≤ 113 thì không chồng nhau.
 * La bàn không được co nhỏ tới mức cần vượt trần này (la-ban.ts: coToiThieuChoCham).
 */
const R_CHAM_TOI_DA = R_TAY_NAM / 2;
/** Nửa cạnh khung SVG. */
export const NUA_KHUNG = 260;

const NS = 'http://www.w3.org/2000/svg';
function svg<K extends keyof SVGElementTagNameMap>(ten: K, lop?: string, thuocTinh: Record<string, string | number> = {}) {
  const e = document.createElementNS(NS, ten);
  if (lop) e.setAttribute('class', lop);
  for (const [k, v] of Object.entries(thuocTinh)) e.setAttribute(k, String(v));
  return e;
}

/** Điểm trên vòng tròn bán kính r tại góc la bàn a (độ). */
function diem(r: number, a: number): [number, number] {
  const t = (a * Math.PI) / 180;
  return [r * Math.sin(t), -r * Math.cos(t)];
}
const so = (x: number) => x.toFixed(2);

/** Hình quạt vành khăn từ góc a tới b (theo chiều kim đồng hồ), bán kính r1 → r2. */
function quat(r1: number, r2: number, a: number, b: number): string {
  const [x1, y1] = diem(r2, a), [x2, y2] = diem(r2, b), [x3, y3] = diem(r1, b), [x4, y4] = diem(r1, a);
  return `M${so(x1)} ${so(y1)}A${r2} ${r2} 0 0 1 ${so(x2)} ${so(y2)}L${so(x3)} ${so(y3)}A${r1} ${r1} 0 0 0 ${so(x4)} ${so(y4)}Z`;
}

/** Một chữ tên sơn: vị trí và góc giữa sơn trên mặt la bàn (để lật cho khỏi lộn ngược khi bản đồ xoay). */
interface ChuSon {
  el: SVGTextElement;
  x: number;
  y: number;
  giua: number;
  /** Độ rộng ô theo bán kính (chữ xếp dọc bán kính). */
  rongO: number;
}

export interface MatLaBan {
  goc: SVGSVGElement;
  /** Nhóm quay theo loại bắc (bắc từ: mặt xoay theo độ lệch). */
  mat: SVGGElement[];
  /** Mỗi vòng có 2 nhóm: nền (quạt, viền) nằm dưới tia, chữ nằm trên tia (tia không cắt ngang chữ). */
  vong: Record<Vong, SVGGElement[]>;
  /** Quạt của từng sơn ở mỗi vòng (chỉ số 0 = Nhâm). */
  quatSon: Record<Vong, SVGPathElement[]>;
  /** Nhóm quay theo hướng tia: phần dưới lớp chữ (đường tia) và phần trên (tay nắm, vùng chạm). */
  tia: SVGGElement[];
  /** Vòng tròn tham chiếu (vô hình) bằng vòng ngoài cùng: dùng để biết vùng phải giữ không bị che. */
  khungNgoai: SVGCircleElement;
  tayNam: SVGCircleElement;
  /** Hình tay nắm nhìn thấy (để biết vùng cần giữ không bị che). */
  tayNamHinh: SVGCircleElement;
  duongTiaCham: SVGLineElement;
  tam: SVGCircleElement;
  /** Vùng chạm vô hình của tâm (bán kính đổi theo cỡ la bàn và góc nghiêng, để luôn ≥ 44 px). */
  tamVung: SVGCircleElement;
  chu: ChuSon[];
}

/**
 * Xoay chữ dọc theo bán kính sao cho đọc được từ trái sang phải TRÊN MÀN HÌNH.
 * gocLech = góc mà hướng "lên" của mặt la bàn đang lệch so với hướng lên của màn hình (độ, theo chiều kim đồng hồ).
 */
export function latChu(mat: MatLaBan, gocLech: number): void {
  for (const c of mat.chu) {
    const manHinh = (((c.giua + gocLech) % 360) + 360) % 360;
    const xoay = manHinh < 180 ? c.giua - 90 : c.giua + 90;
    const tf = `rotate(${so(xoay)} ${so(c.x)} ${so(c.y)})`;
    if (c.el.getAttribute('transform') !== tf) c.el.setAttribute('transform', tf);
  }
}

/** Đặt bán kính vùng chạm (đơn vị SVG) cho tâm, tay nắm và độ rộng dải chạm dọc tia. */
export function datVungCham(mat: MatLaBan, r: number): void {
  mat.tamVung.setAttribute('r', so(Math.min(Math.max(r, R_TAM), R_CHAM_TOI_DA)));
  mat.tayNam.setAttribute('r', so(Math.min(Math.max(r, R_TAY_NAM_CHAM), R_CHAM_TOI_DA)));
  mat.duongTiaCham.style.strokeWidth = so(2 * Math.min(r, R_CHAM_TOI_DA));
}

/** Chữ dài hơn ô (trừ lề) thì nén vừa ô. Gọi khi mặt la bàn đã nằm trong trang (cần đo chữ). */
export function canChu(mat: MatLaBan): void {
  for (const c of mat.chu) {
    const toiDa = c.rongO - 2 * LE_CHU;
    c.el.removeAttribute('textLength');
    if (c.el.getComputedTextLength() > toiDa) {
      c.el.setAttribute('textLength', so(toiDa));
      c.el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
  }
}

export function taoMatLaBan(): MatLaBan {
  const goc = svg('svg', 'lb-svg', { viewBox: `${-NUA_KHUNG} ${-NUA_KHUNG} ${2 * NUA_KHUNG} ${2 * NUA_KHUNG}`, 'aria-hidden': 'true' });
  // Thứ tự lớp (dưới → trên): nền mặt la bàn → đường tia → chữ tên sơn → tay nắm, tâm.
  const matNen = svg('g', 'lb-mat');
  const matChu = svg('g', 'lb-mat');
  // Lòng la bàn (trong vòng Địa): nền trong suốt nhẹ, vẽ TRƯỚC các vòng để không phủ lên chữ.
  matNen.append(svg('circle', 'lb-long', { r: BAN_KINH_VONG.dia[0] }));
  const chu: ChuSon[] = [];
  const vong = {} as Record<Vong, SVGGElement[]>;
  const quatSon = {} as Record<Vong, SVGPathElement[]>;
  for (const v of CAC_VONG) {
    const [r1, r2] = BAN_KINH_VONG[v];
    const nen = svg('g', `lb-vong lb-vong-${v}`);
    const nhomChu = svg('g', `lb-vong lb-vong-${v}`);
    nen.dataset.vong = nhomChu.dataset.vong = v;
    quatSon[v] = [];
    for (let i = 0; i < 24; i++) {
      const [a] = khoangSon(i, v);
      const p = svg('path', 'lb-quat', { d: quat(r1, r2, a, a + 15) });
      p.dataset.so = String(i);
      quatSon[v].push(p);
      nen.append(p);
      // Chữ xếp dọc theo bán kính, luôn đọc được từ trái sang phải trên màn hình (latChu).
      const giua = a + 7.5;
      const [x, y] = diem((r1 + r2) / 2, giua);
      const t = svg('text', 'lb-chu', { x: so(x), y: so(y) });
      t.dataset.so = String(i);
      t.textContent = DANH_SACH_SON[i];
      chu.push({ el: t, x, y, giua, rongO: r2 - r1 });
      nhomChu.append(t);
    }
    nen.append(svg('circle', 'lb-vien', { r: r2 }), svg('circle', 'lb-vien', { r: r1 }));
    vong[v] = [nen, nhomChu];
    matNen.append(nen);
    matChu.append(nhomChu);
  }
  // Vạch bắc của mặt la bàn: tam giác đỏ ngoài vòng Thiên; đặt ở giữa Tý của Địa bàn (0°).
  const r = BAN_KINH_VONG.thien[1];
  matNen.append(svg('path', 'lb-bac', { d: `M0 ${-r - 26}L-9 ${-r - 2}L9 ${-r - 2}Z` }));
  // Vạch tâm bốn hướng chính trong lòng la bàn.
  for (const a of [0, 90, 180, 270]) {
    const [x1, y1] = diem(R_TAM + 6, a), [x2, y2] = diem(BAN_KINH_VONG.dia[0], a);
    matNen.append(svg('line', 'lb-chu-thap', { x1: so(x1), y1: so(y1), x2: so(x2), y2: so(y2) }));
  }

  // Đường tia hướng + tia tọa (dưới lớp chữ); tay nắm + dải chạm (trên cùng).
  const tiaDuoi = svg('g', 'lb-tia');
  // Tia tọa: viền sáng bên dưới nét đứt xám đậm – vẫn thấy trên nền tối (rừng, ảnh vệ tinh).
  tiaDuoi.append(svg('line', 'lb-tia-toa-vien', { x1: 0, y1: 0, x2: 0, y2: r }));
  tiaDuoi.append(svg('line', 'lb-tia-toa', { x1: 0, y1: 0, x2: 0, y2: r }));
  tiaDuoi.append(svg('line', 'lb-tia-huong', { x1: 0, y1: 0, x2: 0, y2: -R_TAY_NAM }));
  const tiaTren = svg('g', 'lb-tia');
  const duongTiaCham = svg('line', 'lb-tia-cham', { x1: 0, y1: -R_TAM - 4, x2: 0, y2: -R_TAY_NAM });
  const tayNam = svg('circle', 'lb-tay-nam', { cx: 0, cy: -R_TAY_NAM, r: R_TAY_NAM_CHAM });
  const tayNamHinh = svg('circle', 'lb-tay-nam-hinh', { cx: 0, cy: -R_TAY_NAM, r: R_TAY_NAM_HINH });
  tiaTren.append(duongTiaCham, tayNamHinh, tayNam);

  const tam = svg('circle', 'lb-tam', { r: R_TAM });
  const tamVung = svg('circle', 'lb-tam-vung', { r: R_TAM });
  const khungNgoai = svg('circle', 'lb-khung-ngoai', { r: BAN_KINH_VONG.thien[1] });
  goc.append(matNen, tiaDuoi, matChu, khungNgoai, tiaTren, tam, svg('circle', 'lb-tam-cham', { r: 4 }), tamVung);
  const ket: MatLaBan = {
    goc, mat: [matNen, matChu], vong, quatSon, tia: [tiaDuoi, tiaTren], khungNgoai, tayNam, tayNamHinh, duongTiaCham, tam, tamVung, chu,
  };
  latChu(ket, 0);
  return ket;
}
