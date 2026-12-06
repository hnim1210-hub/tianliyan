// Điều phối xuất PNG / PDF (GOAL C5): chụp hiện trạng → kiểm giấy phép, ghi nguồn → vẽ bản đồ phụ (Copernicus) → ghép tệp.
// Module này được TẢI SAU (dynamic import từ xuat.ts) để pdf-lib + phông không làm chậm lần mở app.
// Thiếu ảnh / thiếu ghi nguồn / dữ liệu không được phép → ném LoiXuat (câu tiếng Việt), không tạo tệp thiếu.
// Ví dụ đời thường: thư ký soạn hồ sơ gửi khách – gom giấy tờ, kiểm từng con dấu bản quyền, thiếu một tờ thì không gửi.
import type { StyleSpecification } from 'maplibre-gl';
import { DEM, ID_NGUON } from '../cau-hinh/nguon.ts';
import { TEN_NGUON_VI_TRI } from '../diem-khao-sat/hien-trang.ts';
import { docToken, docTokenSo } from '../giao-dien/token.ts';
import { paintTheoAnh } from '../lop/cac-lop.ts';
import { ANH_MAT_CAT_MAC_DINH, veAnhMatCat } from '../mat-cat/mat-cat.ts';
import { layMauMatCat, thongKe, type MatCat } from '../mat-cat/tinh-mat-cat.ts';
import { ghepPng } from './anh-png.ts';
import { taoPdf, type AnhPdf } from './bao-cao-pdf.ts';
import { laAnhTrong, LoiXuat, taoBanDoXuat, type CheDoAnh, type KhungXuat, type LopPhu } from './chup-ban-do.ts';
import { chuanHoaNguonAnhEsri, dongGhiNguon, dongGiayPhep, urlThongTinEsri } from './ghi-nguon-xuat.ts';
import { veAnhLaBan } from './la-ban-anh.ts';
import type { TrangThaiXuat } from './chup-trang-thai.ts';
import { docCaoDoXuat, giaoThucXuat, layNguonXuat, layOXuat } from './nguon-xuat.ts';
import { CHU_BO_QUA, tomTatPng, type NoiDungXuat } from './noi-dung-xuat.ts';
import { taoStyleXuat } from './style-xuat.ts';
import { nguonDem } from '../cao-do/nguon-dem.ts';

export { LoiXuat };

export interface KetQuaXuat {
  blob: Blob;
  tenTep: string;
}

export interface ThongTinXuat {
  ten: string;
  ghiChu: string;
}

type BaoTien = (chu: string) => void;

/** Nghiêng mặc định của ảnh 3D trong PDF khi đang xem 2D (hoặc 3D nghiêng ít). */
const NGHIENG_ANH_3D = 60;

/** Đọc ghi nguồn ảnh từ dữ liệu Esri (copyrightText của dịch vụ ô ảnh đang dùng). Lỗi → null. */
/** Hạn đọc ghi nguồn Esri (ms): quá hạn → coi như không đọc được (không xuất ảnh vệ tinh thiếu ghi nguồn). */
const HAN_DOC_NGUON_ESRI_MS = 15_000;
async function docNguonAnhEsri(mauO: string): Promise<string | null> {
  const url = urlThongTinEsri(mauO);
  if (!url) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(HAN_DOC_NGUON_ESRI_MS), redirect: 'error' });
    if (!r.ok) return null;
    return chuanHoaNguonAnhEsri((await r.json())?.copyrightText);
  } catch {
    return null;
  }
}

const tenTep = (duoi: string, ten: string, luc: Date) => {
  const goc = ten.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const ngan = goc.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).toLowerCase();
  const ngay = `${luc.getFullYear()}${String(luc.getMonth() + 1).padStart(2, '0')}${String(luc.getDate()).padStart(2, '0')}-${String(luc.getHours()).padStart(2, '0')}${String(luc.getMinutes()).padStart(2, '0')}`;
  return `tianliyan-${ngan ? ngan + '-' : ''}${ngay}.${duoi}`;
};

const veBlob = (c: HTMLCanvasElement, loai: string, chatLuong?: number) =>
  new Promise<Blob>((ok, loi) => c.toBlob((b) => (b ? ok(b) : loi(new LoiXuat('Không tạo được ảnh bản đồ (thiếu bộ nhớ?).'))), loai, chatLuong));

interface ChuanBi {
  nd: NoiDungXuat;
  style: StyleSpecification;
  phu: LopPhu;
  matCatXuat: MatCat | null;
  khung: KhungXuat;
  /** Chế độ xem lúc bấm xuất (2D/3D, phóng đại). */
  cheDo: '2d' | '3d';
  phongDai: number;
}

/** Gom dữ liệu, kiểm nguồn, dựng style xuất (chung cho PNG và PDF). */
async function chuanBi(ts: TrangThaiXuat, tt: ThongTinXuat, baoTien: BaoTien): Promise<ChuanBi> {
  // Trạng thái đã chụp ĐỒNG BỘ lúc bấm (chup-trang-thai.ts, trước cả bước tải mã xuất): kéo bản đồ / đổi la bàn trong lúc xuất không
  // làm bản xuất trộn hai khung.
  const { luc, ht, s, song, khung } = ts;
  const choLaBan = ts.laBan ? veAnhLaBan(ts.laBan) : Promise.resolve(null);
  choLaBan.catch(() => {}); // lỗi được xử lý khi await bên dưới

  // Ảnh vệ tinh: chỉ Esri và chỉ khi đọc được ghi nguồn từ dữ liệu Esri; EOX bị bỏ (ghi chú trong bản xuất).
  let nguonAnhEsri: string | null = null;
  if (s.veTinh && s.nguonVeTinh === 'esri') {
    const mau = (song.sources[ID_NGUON.veTinh] as { tiles?: string[] } | undefined)?.tiles?.[0];
    if (!mau) throw new LoiXuat('Ảnh vệ tinh chưa tải xong – đợi ảnh hiện rồi xuất lại (hoặc tắt ảnh vệ tinh).');
    baoTien('Đang đọc ghi nguồn ảnh vệ tinh Esri…');
    nguonAnhEsri = await docNguonAnhEsri(mau);
    if (!nguonAnhEsri)
      throw new LoiXuat('Không đọc được ghi nguồn ảnh vệ tinh từ Esri – chưa xuất (bản xuất bắt buộc ghi nguồn). Thử lại, hoặc tắt ảnh vệ tinh để xuất không có ảnh.');
  }

  baoTien('Đang đọc cao độ Copernicus…');
  layNguonXuat();
  const [cao, matCatXuat] = await Promise.all([
    docCaoDoXuat(ht.viTri.lng, ht.viTri.lat),
    ht.matCat ? layMauMatCat(ht.matCat.a, ht.matCat.b, layOXuat, DEM.maxzoom, DEM.tileSize) : Promise.resolve(null),
  ]);
  if (matCatXuat?.loiTai) throw new LoiXuat('Không tải được cao độ Copernicus dọc mặt cắt (lỗi mạng) – chưa xuất. Thử lại sau.');

  const laBan = await choLaBan.catch((e: Error) => {
    throw new LoiXuat(`Không vẽ được la bàn cho bản xuất (${e.message}) – thử lại.`);
  });
  const osm = song.layers.some(
    (l) => 'source' in l && l.source === ID_NGUON.osm && (l.layout as { visibility?: string } | undefined)?.visibility !== 'none',
  );
  const tc = (k: `--${string}`) => docTokenSo(k);
  const { style, boQua } = taoStyleXuat(song, {
    giaoThucSong: { dem: nguonDem.sharedDemProtocolId, dongMuc: nguonDem.contourProtocolId },
    giaoThucXuat: giaoThucXuat(),
    giuVeTinh: !!nguonAnhEsri,
    paintKhongAnh: paintTheoAnh(false),
    loDat: ht.loDat,
    matCat: matCatXuat ? { duong: matCatXuat.diem.map((p): [number, number] => [p.lng, p.lat]) } : null,
  });
  const phu: LopPhu = {
    laBan,
    goc: ht.loDat?.goc ?? [],
    tam: ht.loDat?.tam ?? null,
    ab: matCatXuat ? [[...matCatXuat.a], [...matCatXuat.b]] : null,
    mau: {
      loDat: docToken('--ban-do-lo-dat'),
      loDatVien: docToken('--ban-do-lo-dat-vien'),
      matCat: docToken('--ban-do-mat-cat'),
      matCatVien: docToken('--ban-do-mat-cat-vien'),
      coGocLo: tc('--co-goc-lo'),
      coTamLo: tc('--co-tam-lo'),
      coDauMatCat: tc('--co-dau-mat-cat'),
      vien: tc('--vien-focus'),
      coChu: tc('--co-chu'),
      phong: docToken('--phong-chu'),
    },
  };

  const nd: NoiDungXuat = {
    luc,
    ten: tt.ten.trim(),
    ghiChu: tt.ghiChu,
    viTri: ht.viTri,
    nguonViTri: TEN_NGUON_VI_TRI[ht.nguonViTri],
    caoDo: cao?.caoDo ?? null,
    huong: ht.huong,
    loDat: ht.loDat,
    matCat: matCatXuat ? { tongKhoangCach: matCatXuat.tongKhoangCach, tk: thongKe(matCatXuat), a: [...matCatXuat.a], b: [...matCatXuat.b] } : null,
    ghiNguon: dongGhiNguon({ osm, nguonAnhEsri }),
    giayPhep: dongGiayPhep({ osm, nguonAnhEsri }),
    boQua,
  };
  return { nd, style, phu, matCatXuat, khung, cheDo: s.cheDo, phongDai: s.phongDai };
}

async function veCacAnh(cb: ChuanBi, cheDo: CheDoAnh[], baoTien: BaoTien) {
  const tiLe = docTokenSo('--xuat-anh-mat-do');
  const bdx = await taoBanDoXuat(cb.khung, cb.style, tiLe);
  const phu = cb.phu;
  try {
    const kq: HTMLCanvasElement[] = [];
    for (const ch of cheDo) {
      baoTien(`Đang vẽ ảnh ${ch.cheDo.toUpperCase()}…`);
      const c = await bdx.chup(ch, phu);
      if (laAnhTrong(c)) throw new LoiXuat('Ảnh bản đồ bị trống (trình duyệt chưa vẽ xong) – chưa xuất. Thử lại.');
      kq.push(c);
    }
    return { anh: kq, tiLe: kq[0].width / Math.max(1, cb.khung.rong) };
  } finally {
    bdx.huy();
  }
}

/** Chế độ ảnh của khung lúc bấm xuất (PNG = đúng điều đang xem). */
const cheDoLucBam = (cb: ChuanBi): CheDoAnh =>
  cb.cheDo === '3d' ? { cheDo: '3d', nghieng: cb.khung.pitch, phongDai: cb.phongDai } : { cheDo: '2d', nghieng: 0, phongDai: cb.phongDai };

/** Ảnh PNG: khung bản đồ hiện tại (đúng chế độ 2D/3D đang xem) + la bàn + lô + tọa độ + ghi nguồn. */
export async function xuatPng(ts: TrangThaiXuat, tt: ThongTinXuat, baoTien: BaoTien = () => {}): Promise<KetQuaXuat> {
  const cb = await chuanBi(ts, tt, baoTien);
  const nd = cb.nd;
  const { anh, tiLe } = await veCacAnh(cb, [cheDoLucBam(cb)], baoTien);
  baoTien('Đang ghép ảnh…');
  const blob = await ghepPng(anh[0], tiLe, tomTatPng(nd), nd.ghiNguon, nd.boQua.map((b) => CHU_BO_QUA[b]), {
    nen: docToken('--xuat-giay'),
    chu: docToken('--xuat-chu'),
    chuPhu: docToken('--xuat-chu-phu'),
    vien: docToken('--xuat-vien'),
    phong: docToken('--phong-chu'),
    co: docTokenSo('--co-chu'),
    coNho: docTokenSo('--co-chu-nho'),
    le: docTokenSo('--khoang-3'),
  });
  return { blob, tenTep: tenTep('png', nd.ten, nd.luc) };
}

let phong: Promise<{ thuong: Uint8Array; dam: Uint8Array }> | null = null;
/** Phông Noto Sans (public/phong/, nằm trong bộ đệm PWA nên xuất được khi mạng yếu). */
function napPhong() {
  const tai = async (ten: string) => {
    const r = await fetch(`${import.meta.env.BASE_URL}phong/${ten}`);
    if (!r.ok) throw new LoiXuat('Không tải được phông chữ cho PDF – kiểm tra mạng rồi thử lại.');
    return new Uint8Array(await r.arrayBuffer());
  };
  phong ??= Promise.all([tai('NotoSans-Regular-vi.ttf'), tai('NotoSans-Bold-vi.ttf')])
    .then(([thuong, dam]) => ({ thuong, dam }))
    .catch((e) => {
      phong = null;
      throw e;
    });
  return phong;
}

const sangAnhPdf = async (b: Blob, loai: AnhPdf['loai']): Promise<AnhPdf> => ({ bytes: new Uint8Array(await b.arrayBuffer()), loai });

/** Báo cáo PDF A4: ảnh 2D + 3D, tọa độ, cao độ, hướng 3 vòng, lô + tâm lô, mặt cắt, ghi chú, ghi nguồn + giấy phép. */
export async function xuatPdf(ts: TrangThaiXuat, tt: ThongTinXuat, baoTien: BaoTien = () => {}): Promise<KetQuaXuat> {
  const phongCho = napPhong();
  const cb = await chuanBi(ts, tt, baoTien);
  const { nd, matCatXuat } = cb;
  const nghieng3d = cb.cheDo === '3d' && cb.khung.pitch >= 30 ? cb.khung.pitch : NGHIENG_ANH_3D;
  // Ảnh PDF đặt tâm vào vị trí chính (tâm la bàn / tâm lô): la bàn, lô không bị khung ảnh cắt.
  const tam: [number, number] = [nd.viTri.lng, nd.viTri.lat];
  const { anh } = await veCacAnh(
    cb,
    [{ cheDo: '2d', nghieng: 0, phongDai: cb.phongDai, tam }, { cheDo: '3d', nghieng: nghieng3d, phongDai: cb.phongDai, tam }],
    baoTien,
  );
  baoTien('Đang soạn PDF…');
  const giay = {
    nen: docToken('--xuat-giay'),
    chu: docToken('--xuat-chu'),
    chuPhu: docToken('--xuat-chu-phu'),
    luoi: docToken('--xuat-vien'),
    thieu: docToken('--xuat-mat-cat-thieu'),
  };
  const [anh2d, anh3d, anhMatCat] = await Promise.all([
    veBlob(anh[0], 'image/jpeg', 0.9).then((b) => sangAnhPdf(b, 'jpg')),
    veBlob(anh[1], 'image/jpeg', 0.9).then((b) => sangAnhPdf(b, 'jpg')),
    matCatXuat && thongKe(matCatXuat)
      ? veAnhMatCat(matCatXuat, ANH_MAT_CAT_MAC_DINH.rong, ANH_MAT_CAT_MAC_DINH.cao, ANH_MAT_CAT_MAC_DINH.tiLe, giay).then((b) => sangAnhPdf(b, 'png'))
      : Promise.resolve(null),
  ]);
  const bytes = await taoPdf({
    nd,
    anh2d,
    anh3d,
    anhMatCat,
    phong: await phongCho,
    kieu: {
      chu: giay.chu,
      chuPhu: giay.chuPhu,
      vien: giay.luoi,
      nhan: docToken('--xuat-nhan'),
      coTieuDe: docTokenSo('--xuat-pdf-co-tieu-de'),
      coMuc: docTokenSo('--xuat-pdf-co-muc'),
      coChu: docTokenSo('--xuat-pdf-co-chu'),
      coChuNho: docTokenSo('--xuat-pdf-co-chu-nho'),
      le: docTokenSo('--xuat-pdf-le'),
    },
  });
  return { blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }), tenTep: tenTep('pdf', nd.ten, nd.luc) };
}
