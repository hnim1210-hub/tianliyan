// Vẽ mặt la bàn bằng SVG: 3 vòng 24 sơn, vạch bắc, tia hướng, tia tọa, tâm kéo được.
// Màu/nét/cỡ chữ lấy từ token qua lớp CSS (la-ban.css); ở đây chỉ có hình học (đơn vị của khung SVG).
// Khung SVG: tâm (0, 0), trục y hướng xuống, góc 0° = lên trên = Bắc của mặt la bàn, tăng theo chiều kim đồng hồ.
import { CAC_VONG, DANH_SACH_SON, khoangSon, type Vong } from './son.ts';

/** Bán kính (đơn vị SVG) trong/ngoài của mỗi vòng: Địa trong cùng, Nhân giữa, Thiên ngoài cùng (như la bàn Tam Hợp). */
export const BAN_KINH_VONG: Record<Vong, [number, number]> = { dia: [84, 122], nhan: [122, 160], thien: [160, 198] };
const R_TAM = 26; // tâm kéo được (≥ 44 px trên màn khi la bàn đủ lớn)
const R_TAY_NAM = 226; // tay nắm cuối tia hướng
const R_TAY_NAM_CHAM = 30; // vùng chạm của tay nắm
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

export interface MatLaBan {
  goc: SVGSVGElement;
  /** Nhóm quay theo loại bắc (bắc từ: mặt xoay theo độ lệch). */
  mat: SVGGElement;
  vong: Record<Vong, SVGGElement>;
  /** Quạt của từng sơn ở mỗi vòng (chỉ số 0 = Nhâm). */
  quatSon: Record<Vong, SVGPathElement[]>;
  tia: SVGGElement;
  tayNam: SVGCircleElement;
  duongTiaCham: SVGLineElement;
  tam: SVGCircleElement;
}

export function taoMatLaBan(): MatLaBan {
  const goc = svg('svg', 'lb-svg', { viewBox: `${-NUA_KHUNG} ${-NUA_KHUNG} ${2 * NUA_KHUNG} ${2 * NUA_KHUNG}`, 'aria-hidden': 'true' });
  const mat = svg('g', 'lb-mat');
  const vong = {} as Record<Vong, SVGGElement>;
  const quatSon = {} as Record<Vong, SVGPathElement[]>;
  for (const v of CAC_VONG) {
    const [r1, r2] = BAN_KINH_VONG[v];
    const g = svg('g', `lb-vong lb-vong-${v}`);
    g.dataset.vong = v;
    quatSon[v] = [];
    for (let i = 0; i < 24; i++) {
      const [a] = khoangSon(i, v);
      const p = svg('path', 'lb-quat', { d: quat(r1, r2, a, a + 15) });
      quatSon[v].push(p);
      g.append(p);
      // Chữ xếp dọc theo bán kính, luôn đọc được từ trái sang phải (nửa trái lật 180°).
      const giua = a + 7.5;
      const [x, y] = diem((r1 + r2) / 2, giua);
      const xoay = ((giua % 360) + 360) % 360 < 180 ? giua - 90 : giua + 90;
      const t = svg('text', 'lb-chu', { x: so(x), y: so(y), transform: `rotate(${so(xoay)} ${so(x)} ${so(y)})` });
      t.textContent = DANH_SACH_SON[i];
      g.append(t);
    }
    g.append(svg('circle', 'lb-vien', { r: r2 }));
    vong[v] = g;
    mat.append(g);
  }
  mat.append(svg('circle', 'lb-vien', { r: BAN_KINH_VONG.dia[0] }));
  // Vạch bắc của mặt la bàn: tam giác đỏ ngoài vòng Thiên, kèm chữ "B"; đặt ở giữa Tý của Địa bàn (0°).
  const r = BAN_KINH_VONG.thien[1];
  mat.append(svg('path', 'lb-bac', { d: `M0 ${-r - 26}L-9 ${-r - 2}L9 ${-r - 2}Z` }));
  // Vạch tâm bốn hướng chính trong lòng la bàn.
  for (const a of [0, 90, 180, 270]) {
    const [x1, y1] = diem(R_TAM + 6, a), [x2, y2] = diem(BAN_KINH_VONG.dia[0], a);
    mat.append(svg('line', 'lb-chu-thap', { x1: so(x1), y1: so(y1), x2: so(x2), y2: so(y2) }));
  }

  // Tia hướng (quay theo góc bắc thật) + tia tọa đối diện + tay nắm.
  const tia = svg('g', 'lb-tia');
  tia.append(svg('line', 'lb-tia-toa', { x1: 0, y1: 0, x2: 0, y2: r }));
  tia.append(svg('line', 'lb-tia-huong', { x1: 0, y1: 0, x2: 0, y2: -R_TAY_NAM }));
  const duongTiaCham = svg('line', 'lb-tia-cham', { x1: 0, y1: -R_TAM - 4, x2: 0, y2: -R_TAY_NAM });
  const tayNam = svg('circle', 'lb-tay-nam', { cx: 0, cy: -R_TAY_NAM, r: R_TAY_NAM_CHAM });
  tia.append(duongTiaCham, svg('circle', 'lb-tay-nam-hinh', { cx: 0, cy: -R_TAY_NAM, r: 12 }), tayNam);

  const tam = svg('circle', 'lb-tam', { r: R_TAM });
  goc.append(mat, tia, tam, svg('circle', 'lb-tam-cham', { r: 4 }));
  return { goc, mat, vong, quatSon, tia, tayNam, duongTiaCham, tam };
}
