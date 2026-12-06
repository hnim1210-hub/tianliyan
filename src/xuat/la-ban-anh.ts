// La bàn trong bản xuất: chép NGUYÊN mặt la bàn SVG đang hiện (đúng xoay theo loại bắc, tia, vòng bật/tắt, ô sơn tô sáng, chữ lật
// theo góc xoay bản đồ), gắn sẵn style đã tính (ảnh SVG tách khỏi trang không đọc được CSS), vẽ thành ảnh. chup-ban-do.ts dán ảnh
// này lên ảnh bản đồ đúng cách Marker la bàn của MapLibre đặt trên màn hình (cùng cỡ, nằm trên mặt đất: nghiêng theo bản đồ, xoay
// theo hướng bản đồ) → bản xuất giống hệt điều người dùng đang thấy, kể cả ở 3D trên đỉnh núi (không bị méo theo sườn).
// Không vẽ mặt la bàn thứ hai: mọi hình học, màu, chữ là của module la bàn (Q1).
// Ví dụ đời thường: in lại đúng tấm la bàn đang đặt trên bàn, rồi dán bản in vào đúng chỗ đó trên tấm bản đồ in.
import { layKetQuaDoHuong } from '../la-ban/trang-thai-la-ban.ts';

/** Thuộc tính trình bày cần chép từ style đã tính sang bản sao SVG. */
const THUOC_TINH = [
  'display', 'visibility', 'opacity', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray',
  'stroke-linecap', 'stroke-linejoin', 'paint-order', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline',
] as const;
/** Cạnh ảnh la bàn (điểm ảnh) – đủ nét khi in A4. */
const CANH_ANH = 1024;

/** Chép style đã tính của cây gốc sang cây bản sao (hai cây cùng cấu trúc). */
function chepStyle(goc: Element, sao: Element) {
  const cs = getComputedStyle(goc);
  const s = (sao as SVGElement).style;
  for (const k of THUOC_TINH) s.setProperty(k, cs.getPropertyValue(k));
  s.setProperty('pointer-events', 'none');
  const a = goc.children, b = sao.children;
  for (let i = 0; i < a.length && i < b.length; i++) chepStyle(a[i], b[i]);
}

export interface AnhLaBan {
  /** Ảnh vuông của cả khung SVG la bàn. */
  anh: HTMLCanvasElement;
  /** Tâm la bàn (Marker đặt ở đây). */
  tam: { lng: number; lat: number };
  /** Bề rộng la bàn trên màn hình (CSS px) – bản xuất dán đúng cỡ này. */
  rongCss: number;
}

/** Bản chép la bàn ĐỒNG BỘ lúc bấm xuất (chuỗi SVG đã gắn style, tâm, cỡ) – chưa giải mã thành ảnh. */
export interface BanChepLaBan {
  svg: string;
  tam: { lng: number; lat: number };
  rongCss: number;
}

/** Chép mặt la bàn đang hiện (đồng bộ, không chờ gì). null khi la bàn tắt / chưa đặt. */
export function chepLaBan(): BanChepLaBan | null {
  const kq = layKetQuaDoHuong();
  const svg = document.querySelector<SVGSVGElement>('.lb-dau .lb-svg');
  const dau = svg?.closest<HTMLElement>('.lb-dau');
  if (!kq || !svg || !dau || !dau.isConnected || !dau.offsetWidth) return null;
  const sao = svg.cloneNode(true) as SVGSVGElement;
  chepStyle(svg, sao);
  sao.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  sao.setAttribute('width', String(CANH_ANH));
  sao.setAttribute('height', String(CANH_ANH));
  sao.removeAttribute('class');
  return { svg: new XMLSerializer().serializeToString(sao), tam: { lng: kq.tam.lng, lat: kq.tam.lat }, rongCss: dau.offsetWidth };
}

/** Hạn giải mã ảnh la bàn (ms). */
const HAN_GIAI_MA_MS = 15_000;

/** Giải mã bản chép thành ảnh (có hạn giờ: quá hạn → lỗi, không treo bản xuất). */
export async function veAnhLaBan(chep: BanChepLaBan): Promise<AnhLaBan> {
  const url = URL.createObjectURL(new Blob([chep.svg], { type: 'image/svg+xml' }));
  const c = document.createElement('canvas');
  let hen: ReturnType<typeof setTimeout> | undefined;
  try {
    const anh = new Image();
    anh.src = url;
    await Promise.race([
      anh.decode(),
      new Promise((_, hong) => (hen = setTimeout(() => hong(new Error('Vẽ ảnh la bàn quá lâu')), HAN_GIAI_MA_MS))),
    ]);
    c.width = c.height = CANH_ANH;
    c.getContext('2d')!.drawImage(anh, 0, 0, CANH_ANH, CANH_ANH);
  } finally {
    clearTimeout(hen);
    URL.revokeObjectURL(url);
  }
  return { anh: c, tam: chep.tam, rongCss: chep.rongCss };
}
