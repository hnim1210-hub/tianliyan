// Chụp trạng thái xuất ĐỒNG BỘ ngay lúc bấm "Ảnh PNG" / "Báo cáo PDF" – trước mọi lần chờ (tải mã xuất, mạng, giải mã ảnh).
// Người dùng kéo bản đồ, dời la bàn, đổi lớp trong lúc xuất không làm bản xuất trộn hai khung.
// Module nhỏ, tải cùng app (không nằm trong phần tải sau).
// Ví dụ đời thường: bấm máy chụp trước rồi mới mang phim đi rửa – người trong ảnh có đi đâu thì ảnh vẫn là khoảnh khắc lúc bấm.
import type { Map as BanDo, StyleSpecification } from 'maplibre-gl';
import { chupHienTrang, type HienTrang } from '../diem-khao-sat/hien-trang.ts';
import { layTrangThai, type TrangThai } from '../trang-thai/trang-thai.ts';
import type { KhungXuat } from './chup-ban-do.ts';
import { chepLaBan, type BanChepLaBan } from './la-ban-anh.ts';

export interface TrangThaiXuat {
  luc: Date;
  ht: HienTrang;
  s: TrangThai;
  song: StyleSpecification;
  khung: KhungXuat;
  laBan: BanChepLaBan | null;
}

export function chupTrangThaiXuat(map: BanDo): TrangThaiXuat {
  const c = map.getCenter().wrap();
  const k = map.getContainer();
  return {
    luc: new Date(),
    ht: chupHienTrang(map),
    s: { ...layTrangThai() },
    song: map.getStyle(),
    khung: { tam: [c.lng, c.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), rong: k.clientWidth, cao: k.clientHeight },
    laBan: chepLaBan(),
  };
}
