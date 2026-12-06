// Vẽ ảnh bản đồ cho bản xuất bằng một bản đồ MapLibre PHỤ, đặt ngoài màn hình, cùng khung nhìn với bản đồ thật.
// - Style lấy từ style-xuat.ts (chỉ nguồn được phép thương mại); DEM qua nguồn xuất (Copernicus).
// - `preserveDrawingBuffer` để đọc được điểm ảnh sau khi vẽ (cần cho tablet: không phụ thuộc thời điểm trình duyệt xoá khung vẽ).
// - Mọi ô đều tải qua CORS (MapLibre bắt buộc) nên khung vẽ không bị "bẩn"; ô lỗi → báo lỗi, không xuất bản thiếu.
// - Kiểm chặn cuối: yêu cầu mạng nào tới FABDEM/EOX (transformRequest) → báo lỗi, không xuất.
// Ví dụ đời thường: máy ảnh thứ hai dựng ngay sau lưng người xem, cùng góc chụp, nhưng lắp ống kính "chỉ được phép in".
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo, StyleSpecification } from 'maplibre-gl';
import { ID_NGUON } from '../cau-hinh/nguon.ts';
import type { AnhLaBan } from './la-ban-anh.ts';
import { laUrlCam, timUrlCam } from './style-xuat.ts';

type Goc = [number, number];

/** Màu / cỡ dấu vẽ chồng (đọc từ token lúc xuất – cùng token với dấu trên màn hình). */
export interface MauDau {
  loDat: string;
  loDatVien: string;
  matCat: string;
  matCatVien: string;
  /** Cỡ (CSS px). */
  coGocLo: number;
  coTamLo: number;
  coDauMatCat: number;
  vien: number;
  coChu: number;
  phong: string;
}

/**
 * Lớp vẽ chồng lên ảnh bản đồ, theo đúng cách Marker của bản đồ thật nằm trên màn hình: la bàn (nghiêng + xoay theo bản đồ, cùng cỡ
 * CSS), rồi dấu góc lô, tâm lô, A/B (luôn đứng thẳng, nằm trên la bàn – như z-index trên màn hình).
 */
export interface LopPhu {
  laBan: AnhLaBan | null;
  goc: Goc[];
  tam: Goc | null;
  ab: [Goc, Goc] | null;
  mau: MauDau;
}

/** Lỗi xuất có câu cho người dùng (tiếng Việt). */
export class LoiXuat extends Error {
  override name = 'LoiXuat';
}

/** Hạn chờ một ảnh vẽ xong (ms): tablet chậm + 3D cần tải nhiều ô. */
export const HAN_CHO_VE_MS = 90_000;
/** Cạnh dài nhất của ảnh xuất (điểm ảnh thật): đủ nét in A4, không quá sức bộ nhớ tablet. */
export const CANH_TOI_DA = 2400;

const TEN_NGUON: Record<string, string> = {
  [ID_NGUON.diaHinh]: 'địa hình 3D',
  [ID_NGUON.doBong]: 'đổ bóng',
  [ID_NGUON.dongMuc]: 'đồng mức',
  [ID_NGUON.osm]: 'bản đồ OpenStreetMap',
  [ID_NGUON.veTinh]: 'ảnh vệ tinh',
};

export interface CheDoAnh {
  /** Ảnh 3D: địa hình nổi, nghiêng; 2D: phẳng, nhìn thẳng xuống. */
  cheDo: '2d' | '3d';
  nghieng: number;
  phongDai: number;
}

export interface BanDoXuat {
  /** Vẽ một ảnh theo chế độ (kèm lớp vẽ chồng), trả khung vẽ 2D đã chép điểm ảnh. */
  chup(ch: CheDoAnh, phu: LopPhu): Promise<HTMLCanvasElement>;
  /** Huỷ bản đồ phụ (giải phóng ngữ cảnh WebGL). */
  huy(): void;
}

/**
 * Tạo bản đồ phụ cùng tâm, zoom, hướng với bản đồ thật, cùng cỡ khung (CSS px).
 * @param tiLe mật độ điểm ảnh (tự giảm để cạnh dài ≤ CANH_TOI_DA)
 */
export async function taoBanDoXuat(song: BanDo, style: StyleSpecification, tiLe = 2): Promise<BanDoXuat> {
  const cam = timUrlCam(style);
  if (cam.length) throw new LoiXuat(`Bản xuất còn nguồn không được phép (${cam.join(', ')}) – đã dừng.`);
  const khungSong = song.getContainer();
  const rong = Math.max(1, khungSong.clientWidth), cao = Math.max(1, khungSong.clientHeight);
  const pr = Math.min(tiLe, CANH_TOI_DA / Math.max(rong, cao));

  const khung = document.createElement('div');
  khung.className = 'xuat-khung-an';
  khung.setAttribute('aria-hidden', 'true');
  khung.style.width = `${rong}px`;
  khung.style.height = `${cao}px`;
  document.body.append(khung);

  const loi: string[] = [];
  const urlCam: string[] = [];
  const c = song.getCenter();
  const map = new maplibregl.Map({
    container: khung,
    style,
    center: [c.lng, c.lat],
    zoom: song.getZoom(),
    bearing: song.getBearing(),
    pitch: 0,
    maxPitch: 85,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    pixelRatio: pr,
    canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
    transformRequest: (url) => {
      if (laUrlCam(url)) urlCam.push(url);
      return { url };
    },
  });
  map.on('error', (ev) => {
    const e = ev as unknown as { error?: Error; sourceId?: string };
    if (e.error?.name === 'AbortError') return;
    console.warn('Bản đồ xuất lỗi:', e.sourceId ?? '', e.error?.message ?? e.error);
    loi.push(e.sourceId ? (TEN_NGUON[e.sourceId] ?? e.sourceId) : (e.error?.message ?? 'lỗi bản đồ'));
  });

  const choVeXong = () =>
    new Promise<void>((xong, hong) => {
      const hen = setTimeout(() => hong(new LoiXuat('Bản đồ xuất vẽ quá lâu (mạng chậm?) – chưa xuất. Thử lại sau.')), HAN_CHO_VE_MS);
      const kiem = () => {
        if (map.loaded() && map.areTilesLoaded() && !map.isMoving()) {
          clearTimeout(hen);
          xong();
        } else map.once('idle', kiem);
      };
      map.once('idle', kiem);
      map.triggerRepaint();
    });

  try {
    await new Promise<void>((xong) => (map.loaded() ? xong() : map.once('load', () => xong())));
  } catch (e) {
    map.remove();
    khung.remove();
    throw e;
  }

  return {
    async chup(ch, phu) {
      loi.length = 0;
      if (ch.cheDo === '3d') {
        map.setTerrain({ source: ID_NGUON.diaHinh, exaggeration: ch.phongDai });
        map.jumpTo({ pitch: ch.nghieng });
      } else {
        map.setTerrain(null);
        map.jumpTo({ pitch: 0 });
      }
      await choVeXong();
      if (urlCam.length) throw new LoiXuat('Bản xuất định tải dữ liệu không được phép (FABDEM/EOX) – đã dừng, không xuất.');
      if (loi.length) throw new LoiXuat(`Thiếu dữ liệu: không tải được ${[...new Set(loi)].join(', ')} – chưa xuất. Kiểm tra mạng rồi thử lại.`);
      const nguon = map.getCanvas();
      const ra = document.createElement('canvas');
      ra.width = nguon.width;
      ra.height = nguon.height;
      const ctx = ra.getContext('2d')!;
      ctx.drawImage(nguon, 0, 0);
      veLopPhu(ctx, map, pr, phu);
      return ra;
    },
    huy() {
      map.remove();
      khung.remove();
    },
  };
}

/** Vẽ la bàn + dấu lên ảnh (toạ độ màn hình lấy từ chính bản đồ phụ, có địa hình 3D). */
function veLopPhu(ctx: CanvasRenderingContext2D, map: maplibregl.Map, pr: number, phu: LopPhu) {
  const m = phu.mau;
  const diem = (p: Goc | { lng: number; lat: number }) => map.project(p as maplibregl.LngLatLike).mult(pr);
  if (phu.laBan) {
    // Marker la bàn của MapLibre: translate(tâm) rotateX(nghiêng) rotateZ(−hướng) → trên mặt phẳng: co dọc cos(nghiêng), xoay −hướng.
    const p = diem(phu.laBan.tam);
    const w = phu.laBan.rongCss * pr;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, Math.cos((map.getPitch() * Math.PI) / 180));
    ctx.rotate((-map.getBearing() * Math.PI) / 180);
    ctx.drawImage(phu.laBan.anh, -w / 2, -w / 2, w, w);
    ctx.restore();
  }
  const tron = (p: { x: number; y: number }, r: number, nen: string, vien: string, net: number) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
    ctx.fillStyle = nen;
    ctx.fill();
    ctx.lineWidth = net;
    ctx.strokeStyle = vien;
    ctx.stroke();
  };
  for (const g of phu.goc) tron(diem(g), (m.coGocLo / 2) * pr, m.loDat, m.loDatVien, m.vien * pr);
  if (phu.tam) {
    const p = diem(phu.tam);
    tron(p, (m.coTamLo / 2) * pr, m.loDatVien, m.loDat, m.vien * 2 * pr);
    tron(p, (m.coTamLo / 6) * pr, m.loDat, m.loDat, 0.01);
  }
  if (phu.ab)
    phu.ab.forEach((g, i) => {
      const p = diem(g);
      tron(p, (m.coDauMatCat / 2) * pr, m.matCat, m.matCatVien, m.vien * pr);
      ctx.fillStyle = m.matCatVien;
      ctx.font = `bold ${m.coChu * pr}px ${m.phong}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i ? 'B' : 'A', p.x, p.y);
    });
}

/** Ảnh trống (toàn một màu: WebGL chưa vẽ hoặc khung vẽ bị xoá) – không được xuất. */
export function laAnhTrong(c: HTMLCanvasElement): boolean {
  // Lấy mẫu thưa cho nhanh.
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const buoc = Math.max(4, Math.floor(data.length / 4 / 5000)) * 4;
  for (let i = buoc; i < data.length; i += buoc)
    if (Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 6) return false;
  return true;
}
