// Áp trạng thái dùng chung lên các lớp do P3 phụ trách: đồng mức (bật sau khi địa hình tải, đổi
// khoảng cao đều), đường giao thông, khối nhà 3D, làm nhạt lớp khi bật ảnh vệ tinh, ghi chú dữ liệu.
// tao-ban-do.ts gọi khoiTaoLop() một lần lúc `load` và apDungLop() mỗi khi trạng thái đổi.
import type { Map as BanDo, MapSourceDataEvent, VectorTileSource } from 'maplibre-gl';
import { ID_NGUON, THU_TU_LOP, type IdLop } from '../cau-hinh/nguon.ts';
import { layTrangThai, type TrangThai } from '../trang-thai/trang-thai.ts';
import { paintTheoAnh, taoLopDongMuc, taoNguonDongMuc, urlDongMuc } from './cac-lop.ts';
import { GhiChuDuLieu } from './ghi-chu.ts';
import './lop.css';

/** Chờ địa hình tối đa chừng này rồi vẫn bật đồng mức (mạng chậm/không có ô DEM). */
const CHO_DIA_HINH_TOI_DA_MS = 15_000;

export function khoiTaoLop(map: BanDo): void {
  map.addControl(new GhiChuDuLieu(), 'bottom-right');
  khiDiaHinhDaTai(map, () => themDongMuc(map));
}

export function apDungLop(map: BanDo, moi: TrangThai, cu: TrangThai | null): void {
  const doi = (k: keyof TrangThai) => !cu || cu[k] !== moi[k];
  if (doi('duong')) hien(map, ['duong', 'duong-ten'], moi.duong);
  if (doi('khoiNha') || doi('cheDo')) hien(map, ['khoi-nha'], moi.khoiNha && moi.cheDo === '3d');
  if (doi('veTinh')) apDungTheoAnh(map, moi.veTinh);
  if (doi('khoangDongMuc') && cu) {
    const nguon = map.getSource<VectorTileSource>(ID_NGUON.dongMuc);
    nguon?.setTiles([urlDongMuc(moi.khoangDongMuc)]);
  }
}

function hien(map: BanDo, ids: IdLop[], bat: boolean) {
  for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', bat ? 'visible' : 'none');
}

function apDungTheoAnh(map: BanDo, veTinh: boolean) {
  for (const [lop, thuocTinh, giaTri] of paintTheoAnh(veTinh))
    if (map.getLayer(lop)) map.setPaintProperty(lop, thuocTinh, giaTri);
}

/**
 * Đo trong container: sinh đồng mức chạy cùng lúc với tải địa hình làm "bản đồ dùng được" chậm ~6 s
 * (docs/hieu-nang.md). Nên đợi ô DEM của khung nhìn đầu tải xong mới thêm nguồn đồng mức.
 * Ví dụ đời thường: dọn bàn ăn trước, bày món phụ sau.
 */
function khiDiaHinhDaTai(map: BanDo, f: () => void) {
  let xong = false;
  const coO = new Set<string>();
  const chay = () => {
    if (xong) return;
    xong = true;
    map.off('sourcedata', kiem);
    map.off('idle', chay);
    clearTimeout(hen);
    f();
  };
  const kiem = (e: MapSourceDataEvent) => {
    if (e.tile) coO.add(e.sourceId);
    const can: string[] = [];
    if (map.getTerrain()) can.push(ID_NGUON.diaHinh);
    if (layTrangThai().doBong) can.push(ID_NGUON.doBong);
    if (can.length && can.every((id) => coO.has(id) && map.isSourceLoaded(id))) chay();
  };
  map.on('sourcedata', kiem);
  map.on('idle', chay); // 2D tắt đổ bóng: không có ô DEM nào để chờ
  const hen = setTimeout(chay, CHO_DIA_HINH_TOI_DA_MS);
}

function themDongMuc(map: BanDo) {
  if (map.getSource(ID_NGUON.dongMuc)) return;
  const tt = layTrangThai();
  map.addSource(ID_NGUON.dongMuc, taoNguonDongMuc(tt.khoangDongMuc));
  for (const lop of taoLopDongMuc()) {
    lop.layout = { ...lop.layout, visibility: tt.dongMuc ? 'visible' : 'none' };
    map.addLayer(lop, lopNgayTren(map, lop.id as IdLop));
  }
  apDungTheoAnh(map, tt.veTinh);
}

/** Id lớp đang có trên bản đồ nằm ngay trên `id` theo THU_TU_LOP (để addLayer chèn trước nó). */
function lopNgayTren(map: BanDo, id: IdLop): string | undefined {
  return THU_TU_LOP.slice(THU_TU_LOP.indexOf(id) + 1).find((l) => map.getLayer(l));
}
