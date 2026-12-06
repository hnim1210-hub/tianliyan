// Chụp "hiện trạng khảo sát" đang có trên bản đồ: vị trí chính, la bàn, lô đất, mặt cắt, khung nhìn.
// Dùng chung cho LƯU ĐIỂM (C4) và XUẤT PNG/PDF (C5) – một nơi quyết định "điểm đang khảo sát là điểm nào".
// Ví dụ đời thường: chụp một tấm ảnh hiện trường trước khi ghi sổ hoặc in báo cáo – cả hai đều nhìn cùng một tấm ảnh.
import type { Map as BanDo } from 'maplibre-gl';
import type { KetQuaDoHuong } from '../la-ban/do-huong.ts';
import { layKetQuaDoHuong } from '../la-ban/trang-thai-la-ban.ts';
import { tamLo, tuCat, type Goc } from '../lo-dat/hinh-lo.ts';
import { layMatCatHienTai } from '../mat-cat/mat-cat.ts';
import { thongKe, type MatCat } from '../mat-cat/tinh-mat-cat.ts';
import { layTrangThai } from '../trang-thai/trang-thai.ts';
import { lamTron, type DiemKhaoSat, type MatCatLuu, type NguonViTri } from './du-lieu-diem.ts';

export interface HienTrang {
  viTri: { lng: number; lat: number };
  nguonViTri: NguonViTri;
  camera: DiemKhaoSat['camera'];
  huong: KetQuaDoHuong | null;
  loDat: DiemKhaoSat['loDat'];
  /** Mặt cắt đang hiện (dữ liệu đầy đủ của app). */
  matCat: MatCat | null;
}

export const TEN_NGUON_VI_TRI: Record<NguonViTri, string> = {
  'la-ban': 'tâm la bàn',
  'tam-lo': 'tâm lô đất',
  'tam-ban-do': 'tâm bản đồ',
};

/** Lô đất kèm tâm (tâm chỉ có khi ≥ 3 góc và ranh không tự cắt – như công cụ lô đất). */
export function loKemTam(): DiemKhaoSat['loDat'] {
  const lo = layTrangThai().loDat;
  if (!lo || !lo.goc.length) return null;
  const tam = lo.goc.length >= 3 && !tuCat(lo.goc) ? tamLo(lo.goc) : null;
  return { goc: lo.goc.map(([a, b]): Goc => [a, b]), dong: lo.dong, tam };
}

/** Vị trí chính: tâm la bàn → tâm lô → tâm bản đồ. */
export function chupHienTrang(map: BanDo): HienTrang {
  const huong = layKetQuaDoHuong();
  const loDat = loKemTam();
  const c = map.getCenter().wrap();
  const [viTri, nguonViTri]: [{ lng: number; lat: number }, NguonViTri] = huong
    ? [huong.tam, 'la-ban']
    : loDat?.tam
      ? [{ lng: loDat.tam[0], lat: loDat.tam[1] }, 'tam-lo']
      : [{ lng: c.lng, lat: c.lat }, 'tam-ban-do'];
  return {
    viTri: { lng: viTri.lng, lat: viTri.lat },
    nguonViTri,
    camera: {
      zoom: lamTron(map.getZoom(), 2),
      bearing: lamTron(map.getBearing(), 1),
      pitch: lamTron(map.getPitch(), 1),
      cheDo: layTrangThai().cheDo,
    },
    huong,
    loDat,
    matCat: layMatCatHienTai(),
  };
}

/** Mặt cắt gọn để lưu kèm điểm (A, B, thống kê, mẫu đã làm tròn). */
export function matCatLuu(mc: MatCat): MatCatLuu {
  const tk = thongKe(mc);
  return {
    a: [lamTron(mc.a[0], 7), lamTron(mc.a[1], 7)],
    b: [lamTron(mc.b[0], 7), lamTron(mc.b[1], 7)],
    tongKhoangCach: lamTron(mc.tongKhoangCach, 1),
    caoNhat: tk?.caoNhat.caoDo ?? null,
    thapNhat: tk?.thapNhat.caoDo ?? null,
    chenhCao: tk ? lamTron(tk.chenhCao, 1) : null,
    chenhAB: tk?.chenhAB === null || !tk ? null : lamTron(tk.chenhAB, 1),
    mau: mc.diem.map((p): [number, number | null] => [lamTron(p.d, 1), p.caoDo === null ? null : lamTron(p.caoDo, 1)]),
  };
}
