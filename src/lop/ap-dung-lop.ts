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
import { giuOnDinh, ketQuaDoDoc, khoangHieuLuc, type DiaHinhKhungNhin } from './nguong-dong-muc.ts';
import './lop.css';

/** Lưới điểm đo độ dốc trên khung nhìn (N × N điểm). */
const SO_DIEM_DO_DOC = 7;
/** Bước đo độ dốc tại mỗi điểm (m): ~3 điểm ảnh DEM z12, đủ thấy sườn dốc thật mà không bị nhiễu. */
const BUOC_DO_DOC_M = 60;
/** Chờ bản đồ đứng yên chừng này rồi mới đo lại độ dốc (tránh đo liên tục khi đang kéo). */
const CHO_DUNG_YEN_MS = 400;
/** Lần đo hỏng (ô DEM chưa về) thì thử lại sau chừng này, tối đa SO_LAN_THU_LAI lần. */
const THU_LAI_SAU_MS = 2000;
const SO_LAN_THU_LAI = 3;

/** Địa hình khung nhìn đang dùng để tính khoảng đồng mức (null = chưa đo). */
let diaHinhHienTai: DiaHinhKhungNhin | null = null;
const dsNgheDongMuc = new Set<() => void>();
/** Số phiên đo mới nhất: kết quả của phiên cũ về muộn (ô DEM chậm) bị bỏ, không ghi đè khung nhìn hiện tại. */
let phienDoMoiNhat = 0;
/** Đồng mức đang tắt thì không đo; bật lại thì đo ngay. */
let canDoLai = false;
/**
 * Khoảng thực vẽ ở phần GẦN camera khi nghiêng (ô zoom cao hơn tâm nên có thể dày hơn), đo từ chính các nét đang
 * hiện ở 1/3 dưới màn hình; null khi không nghiêng hoặc không dày hơn tâm.
 */
let khoangGanHienTai: number | null = null;
/** Góc nghiêng tối thiểu để xét phần gần camera. */
const NGHIENG_XET_GAN = 20;

/** Khoảng đường con (m) đang vẽ ở tâm bản đồ, đã tính cả độ dốc (cho nút/nhãn giao diện). */
export function khoangDangVe(map: BanDo): number | null {
  return khoangHieuLuc(layTrangThai().khoangDongMuc, map.getZoom(), diaHinhHienTai);
}

/**
 * Câu mô tả khoảng đồng mức cho người dùng (nút; P2 dùng lại được): `chu` ngắn để hiện trên nút, `troNang` đủ ý
 * (khoảng đang vẽ + lý do) cho aria-label. Ví dụ chu: "Đồng mức 50 m (tự động)", "Đồng mức 50 m (chọn 5 m, núi dốc)",
 * "Đồng mức 5 m (đang tắt)".
 */
export function moTaKhoangDongMuc(map: BanDo): { chu: string; troNang: string } {
  const t = layTrangThai();
  const chon = t.khoangDongMuc;
  const tenChon = chon === 'tu-dong' ? 'tự động' : `${chon} m`;
  if (!t.dongMuc) return { chu: `Đồng mức ${tenChon} (đang tắt)`, troNang: `Đồng mức đang tắt. Khoảng đã chọn: ${tenChon}. Bấm để đổi khoảng.` };
  const dangVe = khoangDangVe(map);
  if (dangVe === null)
    return { chu: `Đồng mức ${tenChon} (phóng to để thấy)`, troNang: `Đồng mức ${tenChon}: bản đồ đang quá xa nên chưa vẽ, phóng to để thấy. Bấm để đổi khoảng.` };
  const gan = khoangGanHienTai;
  const chuGan = gan ? `gần hơn: ${gan} m` : '';
  const yGan = gan ? ` Phần gần mắt nhìn (nghiêng 3D) vẽ dày hơn: mỗi ${gan} m.` : '';
  const ngoac = (...phan: string[]) => {
    const co = phan.filter(Boolean);
    return co.length ? ` (${co.join('; ')})` : '';
  };
  if (chon === 'tu-dong')
    return { chu: `Đồng mức ${dangVe} m${ngoac('tự động', chuGan)}`, troNang: `Đồng mức tự động, đang vẽ mỗi ${dangVe} m.${yGan} Bấm để đổi khoảng.` };
  if (dangVe === chon) return { chu: `Đồng mức ${chon} m${ngoac(chuGan)}`, troNang: `Đồng mức mỗi ${chon} m.${yGan} Bấm để đổi khoảng.` };
  const nhinXa = (khoangHieuLuc(chon, map.getZoom(), null) ?? 0) > chon;
  return {
    chu: `Đồng mức ${dangVe} m${ngoac(nhinXa ? `đã chọn ${chon} m – phóng to để thấy` : `đã chọn ${chon} m, núi dốc`, chuGan)}`,
    troNang: `Đã chọn đồng mức mỗi ${chon} m nhưng đang vẽ mỗi ${dangVe} m vì ${nhinXa ? 'bản đồ đang nhìn xa, phóng to để thấy' : 'núi dốc'}: vẽ ${chon} m các đường sẽ dính thành mảng.${yGan} Bấm để đổi khoảng.`,
  };
}

/** Đo khoảng thực vẽ ở 1/3 dưới màn hình (gần camera) từ các nét đồng mức đang hiện. */
function doKhoangGan(map: BanDo): number | null {
  if (map.getPitch() < NGHIENG_XET_GAN || !layTrangThai().dongMuc || !map.getLayer('dong-muc-duong')) return null;
  const { clientWidth: rong, clientHeight: cao } = map.getContainer();
  const ele = [
    ...new Set(
      map
        .queryRenderedFeatures([[0, (cao * 2) / 3], [rong, cao]], { layers: ['dong-muc-duong'] })
        .map((f) => Number(f.properties.ele)),
    ),
  ].sort((a, b) => a - b);
  if (ele.length < 3) return null;
  let buoc = Infinity;
  for (let i = 1; i < ele.length; i++) buoc = Math.min(buoc, ele[i] - ele[i - 1]);
  const giua = khoangDangVe(map);
  return giua !== null && buoc < giua ? buoc : null;
}

/** Nghe khi khoảng đồng mức có thể đã đổi (đo lại độ dốc, đổi lựa chọn); trả hàm huỷ. */
export function theoDoiDongMuc(f: () => void): () => void {
  dsNgheDongMuc.add(f);
  return () => dsNgheDongMuc.delete(f);
}

export function khoiTaoLop(map: BanDo): void {
  map.addControl(new GhiChuDuLieu(), 'bottom-right');
  khiDiaHinhDaTai(map, async () => {
    // Đo trước khi thêm nguồn để lần vẽ đầu đã đúng khoảng (đỡ phải sinh lại đồng mức).
    if (layTrangThai().dongMuc) {
      const phien = ++phienDoMoiNhat;
      const dh = await doDiaHinh(map);
      if (dh && phien === phienDoMoiNhat) diaHinhHienTai = dh;
    } else canDoLai = true;
    themDongMuc(map);
    if (!diaHinhHienTai && layTrangThai().dongMuc) henDoLai(map, 0);
    let hen: ReturnType<typeof setTimeout> | undefined;
    // Bắt đầu di chuyển: mọi lần đo đang chờ trở thành cũ ngay (không đợi lần đo sau mới bỏ).
    map.on('movestart', () => ++phienDoMoiNhat);
    // Bản đồ vẽ xong: đo khoảng thực ở phần gần camera để nút nói đúng điều đang thấy.
    map.on('idle', () => {
      const gan = doKhoangGan(map);
      if (gan === khoangGanHienTai) return;
      khoangGanHienTai = gan;
      for (const f of dsNgheDongMuc) f();
    });
    map.on('moveend', () => {
      clearTimeout(hen);
      hen = setTimeout(() => void capNhatDoDoc(map, 0), CHO_DUNG_YEN_MS);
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
  if (doi('dongMuc') && !moi.dongMuc) {
    ++phienDoMoiNhat; // tắt đồng mức: bỏ ngay lần đo đang chờ
    canDoLai = true;
  }
  if (doi('dongMuc') && moi.dongMuc && canDoLai) void capNhatDoDoc(map, 0);
  // Ở 3D nhãn đồng mức nằm ngang theo màn hình: không bao giờ lộn ngược hay dựng đứng khi nghiêng/xoay.
  // Ở 2D nhãn chạy dọc theo đường (kiểu bản đồ địa hình quen thuộc; MapLibre tự giữ chiều đọc).
  if (doi('cheDo') && map.getLayer('dong-muc-nhan'))
    map.setLayoutProperty('dong-muc-nhan', 'text-rotation-alignment', moi.cheDo === '3d' ? 'viewport' : 'map');
}

/**
 * Cập nhật ngưỡng đồng mức theo lựa chọn + độ dốc hiện tại; chỉ làm khi ngưỡng thật sự đổi.
 * KHÔNG dùng `setTiles()`: nếu một ô đang tải dở (với ngưỡng cũ), MapLibre chỉ hẹn "tải lại" và khi đó xử lý lại
 * dữ liệu ô cũ đã nhận (lệnh RT) chứ không xin ô mới → ô giữ ngưỡng cũ mãi (lỗi vòng 3: nút 50 m, vẽ 10 m).
 * Gỡ nguồn rồi thêm lại thì mọi ô cũ bị huỷ, ô mới chắc chắn sinh theo ngưỡng mới.
 */
function datNguongDongMuc(map: BanDo) {
  const nguon = map.getSource<VectorTileSource>(ID_NGUON.dongMuc);
  const url = urlDongMuc(layTrangThai().khoangDongMuc, diaHinhHienTai);
  if (nguon && nguon.tiles?.[0] !== url) themDongMuc(map);
  for (const f of dsNgheDongMuc) f();
}

async function capNhatDoDoc(map: BanDo, lanThu: number) {
  if (!layTrangThai().dongMuc) {
    canDoLai = true; // tắt đồng mức: không đọc ô DEM để đo
    return;
  }
  canDoLai = false;
  const phien = ++phienDoMoiNhat;
  const dh = await doDiaHinh(map);
  if (phien !== phienDoMoiNhat) return; // đã có lần đo mới hơn (bản đồ đã đi chỗ khác)
  if (!dh) {
    henDoLai(map, lanThu); // đo hỏng: giữ khoảng cũ, thử lại sau
    return;
  }
  diaHinhHienTai = giuOnDinh(diaHinhHienTai, dh);
  datNguongDongMuc(map);
}

function henDoLai(map: BanDo, lanThu: number) {
  if (lanThu >= SO_LAN_THU_LAI) return;
  const phien = phienDoMoiNhat;
  setTimeout(() => {
    if (phien === phienDoMoiNhat) void capNhatDoDoc(map, lanThu + 1);
  }, THU_LAI_SAU_MS);
}

/**
 * Đo độ dốc đặc trưng của vùng đang xem (phần nhìn thẳng từ trên xuống quanh tâm): lưới N × N điểm, mỗi điểm
 * đọc 3 cao độ cách nhau BUOC_DO_DOC_M để có độ dốc; lấy phân vị 80. Đọc từ ô DEM gốc (thường đã có trong bộ đệm).
 */
async function doDiaHinh(map: BanDo): Promise<DiaHinhKhungNhin | null> {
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
          !a || !x || !y
            ? NaN
            : // Có điểm ở mặt nước biển (≤ 0 m): mặt nước phẳng, không tính dốc (đáy biển/nhiễu ven bờ làm vống độ dốc).
              Math.min(a.caoDo, x.caoDo, y.caoDo) <= 0
              ? 0
              : Math.hypot(x.caoDo - a.caoDo, y.caoDo - a.caoDo) / BUOC_DO_DOC_M,
        ).catch(() => NaN),
      );
    }
  const doDoc = ketQuaDoDoc(await Promise.all(viec));
  if (doDoc === null) return null;
  return { doDoc, viDo: tam.lat, cachToiThieuPx: docTokenSo('--ban-do-cach-dong-muc-toi-thieu') };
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

/** Thêm (hoặc thay hẳn) nguồn + 2 lớp đồng mức theo ngưỡng hiện tại. */
function themDongMuc(map: BanDo) {
  for (const id of ['dong-muc-nhan', 'dong-muc-duong']) if (map.getLayer(id)) map.removeLayer(id);
  if (map.getSource(ID_NGUON.dongMuc)) map.removeSource(ID_NGUON.dongMuc);
  const tt = layTrangThai();
  map.addSource(ID_NGUON.dongMuc, taoNguonDongMuc(tt.khoangDongMuc, diaHinhHienTai));
  for (const lop of taoLopDongMuc()) {
    lop.layout = { ...lop.layout, visibility: tt.dongMuc ? 'visible' : 'none' };
    if (lop.type === 'symbol') lop.layout['text-rotation-alignment'] = tt.cheDo === '3d' ? 'viewport' : 'map';
    map.addLayer(lop, lopNgayTren(map, lop.id as IdLop));
  }
  apDungTheoAnh(map, tt.veTinh);
  for (const f of dsNgheDongMuc) f();
}

/** Id lớp đang có trên bản đồ nằm ngay trên `id` theo THU_TU_LOP (để addLayer chèn trước nó). */
function lopNgayTren(map: BanDo, id: IdLop): string | undefined {
  return THU_TU_LOP.slice(THU_TU_LOP.indexOf(id) + 1).find((l) => map.getLayer(l));
}
