// Áp trạng thái dùng chung lên các lớp do P3 phụ trách: đồng mức (bật sau khi địa hình tải, đổi
// khoảng cao đều), đường giao thông, khối nhà 3D, làm nhạt lớp khi bật ảnh vệ tinh, ghi chú dữ liệu.
// tao-ban-do.ts gọi khoiTaoLop() một lần lúc `load` và apDungLop() mỗi khi trạng thái đổi.
import type { Map as BanDo, MapSourceDataEvent, VectorTileSource } from 'maplibre-gl';
import { ID_NGUON, THU_TU_LOP, type IdLop } from '../cau-hinh/nguon.ts';
import { docCaoDo } from '../cao-do/nguon-dem.ts';
import { docTokenSo } from '../giao-dien/token.ts';
import { layTrangThai, type TrangThai } from '../trang-thai/trang-thai.ts';
import { hienKhoiNha, paintTheoAnh, taoLopDongMuc, taoNguonDongMuc, urlDongMuc } from './cac-lop.ts';
import { GhiChuDuLieu } from './ghi-chu.ts';
import { doDocDacTrung, khoangHieuLuc, type DiaHinhKhungNhin } from './nguong-dong-muc.ts';
import './lop.css';

/** Lưới điểm đo độ dốc trên khung nhìn (N × N điểm). */
const SO_DIEM_DO_DOC = 7;
/** Bước đo độ dốc tại mỗi điểm (m): ~3 điểm ảnh DEM z12, đủ thấy sườn dốc thật mà không bị nhiễu. */
const BUOC_DO_DOC_M = 60;
/** Chờ bản đồ đứng yên chừng này rồi mới đo lại độ dốc (tránh đo liên tục khi đang kéo). */
const CHO_DUNG_YEN_MS = 400;

/** Địa hình khung nhìn đang dùng để tính khoảng đồng mức (null = chưa đo). */
let diaHinhHienTai: DiaHinhKhungNhin | null = null;
const dsNgheDongMuc = new Set<() => void>();

/** Khoảng đường con (m) đang vẽ ở tâm bản đồ, đã tính cả độ dốc (cho nút/nhãn giao diện). */
export function khoangDangVe(map: BanDo): number | null {
  return khoangHieuLuc(layTrangThai().khoangDongMuc, map.getZoom(), diaHinhHienTai);
}

/** Nghe khi khoảng đồng mức có thể đã đổi (đo lại độ dốc, đổi lựa chọn); trả hàm huỷ. */
export function theoDoiDongMuc(f: () => void): () => void {
  dsNgheDongMuc.add(f);
  return () => dsNgheDongMuc.delete(f);
}

export function khoiTaoLop(map: BanDo): void {
  map.addControl(new GhiChuDuLieu(), 'bottom-right');
  khiDiaHinhDaTai(map, async () => {
    diaHinhHienTai = await doDiaHinh(map);
    themDongMuc(map);
    let hen: ReturnType<typeof setTimeout> | undefined;
    map.on('moveend', () => {
      clearTimeout(hen);
      hen = setTimeout(() => void capNhatDoDoc(map), CHO_DUNG_YEN_MS);
    });
  });
}

export function apDungLop(map: BanDo, moi: TrangThai, cu: TrangThai | null): void {
  const doi = (k: keyof TrangThai) => !cu || cu[k] !== moi[k];
  if (doi('duong')) hien(map, ['duong', 'duong-ten'], moi.duong);
  if (doi('duong')) hien(map, ['duong-cau'], moi.duong);
  if (doi('khoiNha') || doi('cheDo') || doi('phongDai')) hien(map, ['khoi-nha'], hienKhoiNha(moi));
  if (doi('veTinh')) apDungTheoAnh(map, moi.veTinh);
  if (doi('khoangDongMuc') && cu) datNguongDongMuc(map);
}

/** Cập nhật URL ô đồng mức theo lựa chọn + độ dốc hiện tại; chỉ tải lại khi ngưỡng thật sự đổi. */
function datNguongDongMuc(map: BanDo) {
  const nguon = map.getSource<VectorTileSource>(ID_NGUON.dongMuc);
  const url = urlDongMuc(layTrangThai().khoangDongMuc, diaHinhHienTai);
  if (nguon && nguon.tiles?.[0] !== url) nguon.setTiles([url]);
  for (const f of dsNgheDongMuc) f();
}

async function capNhatDoDoc(map: BanDo) {
  diaHinhHienTai = await doDiaHinh(map);
  datNguongDongMuc(map);
}

/**
 * Đo độ dốc đặc trưng của vùng đang xem (phần nhìn thẳng từ trên xuống quanh tâm): lưới N × N điểm, mỗi điểm
 * đọc 3 cao độ cách nhau BUOC_DO_DOC_M để có độ dốc; lấy phân vị 80. Đọc từ ô DEM gốc (thường đã có trong bộ đệm).
 */
async function doDiaHinh(map: BanDo): Promise<DiaHinhKhungNhin> {
  const tam = map.getCenter();
  const { clientWidth: rong, clientHeight: cao } = map.getContainer();
  const metDo = 2 * Math.PI * 6_378_137 * Math.cos((tam.lat * Math.PI) / 180) / 360; // mét / độ kinh
  const mpp = (40_075_016.686 * Math.cos((tam.lat * Math.PI) / 180)) / (512 * 2 ** map.getZoom());
  const dLng = BUOC_DO_DOC_M / metDo;
  const dLat = BUOC_DO_DOC_M / 110_574;
  const viec: Promise<number>[] = [];
  for (let i = 0; i < SO_DIEM_DO_DOC; i++)
    for (let j = 0; j < SO_DIEM_DO_DOC; j++) {
      const lng = tam.lng + (((i + 0.5) / SO_DIEM_DO_DOC - 0.5) * rong * mpp) / metDo;
      const lat = tam.lat + (((j + 0.5) / SO_DIEM_DO_DOC - 0.5) * cao * mpp) / 110_574;
      viec.push(
        Promise.all([docCaoDo(lng, lat), docCaoDo(lng + dLng, lat), docCaoDo(lng, lat + dLat)]).then(([a, x, y]) =>
          a && x && y ? Math.hypot(x.caoDo - a.caoDo, y.caoDo - a.caoDo) / BUOC_DO_DOC_M : NaN,
        ),
      );
    }
  const cacDoDoc = await Promise.all(viec);
  return { doDoc: doDocDacTrung(cacDoDoc), viDo: tam.lat, cachToiThieuPx: docTokenSo('--ban-do-cach-dong-muc-toi-thieu') };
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
  // 2D tắt đổ bóng: không có ô DEM nào để chờ → đợi bản đồ đứng yên. Không đặt hẹn giờ cứng: hẹn giờ có thể
  // bật đồng mức khi ô DEM còn đang tải trên mạng chậm, đúng lúc cần tránh tranh CPU nhất.
  map.on('idle', chay);
}

function themDongMuc(map: BanDo) {
  if (map.getSource(ID_NGUON.dongMuc)) return;
  const tt = layTrangThai();
  map.addSource(ID_NGUON.dongMuc, taoNguonDongMuc(tt.khoangDongMuc, diaHinhHienTai));
  for (const lop of taoLopDongMuc()) {
    lop.layout = { ...lop.layout, visibility: tt.dongMuc ? 'visible' : 'none' };
    map.addLayer(lop, lopNgayTren(map, lop.id as IdLop));
  }
  apDungTheoAnh(map, tt.veTinh);
  for (const f of dsNgheDongMuc) f();
}

/** Id lớp đang có trên bản đồ nằm ngay trên `id` theo THU_TU_LOP (để addLayer chèn trước nó). */
function lopNgayTren(map: BanDo, id: IdLop): string | undefined {
  return THU_TU_LOP.slice(THU_TU_LOP.indexOf(id) + 1).find((l) => map.getLayer(l));
}
