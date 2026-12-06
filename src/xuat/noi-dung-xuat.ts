// Nội dung chữ của bản xuất (dùng chung cho chân ảnh PNG và báo cáo PDF) – hàm thuần, có test.
// Ví dụ đời thường: một tờ "phiếu kết quả" duy nhất; ảnh PNG in tóm tắt phiếu ở chân ảnh, PDF in cả phiếu.
import { TEN_BAC, dinhDangDoLech, type KetQuaDoHuong } from '../la-ban/do-huong.ts';
import { CAC_VONG, TEN_VONG, TEN_VONG_NGAN } from '../la-ban/son.ts';
import type { Goc } from '../lo-dat/hinh-lo.ts';
import { dinhDangCao, dinhDangKhoangCach } from '../mat-cat/bieu-do.ts';
import type { ThongKeMatCat } from '../mat-cat/tinh-mat-cat.ts';
import type { BoQua } from './style-xuat.ts';

export interface NoiDungXuat {
  luc: Date;
  ten: string;
  ghiChu: string;
  viTri: { lng: number; lat: number };
  /** "tâm la bàn" / "tâm lô đất" / "tâm bản đồ". */
  nguonViTri: string;
  /** Cao độ Copernicus tại vị trí (m); null = không có dữ liệu. */
  caoDo: number | null;
  huong: KetQuaDoHuong | null;
  loDat: { goc: Goc[]; dong: boolean; tam: Goc | null } | null;
  matCat: { tongKhoangCach: number; tk: ThongKeMatCat | null; a: Goc; b: Goc } | null;
  ghiNguon: string[];
  giayPhep: string[];
  boQua: BoQua[];
}

/** Tọa độ 6 chữ số lẻ (~0,1 m), quy ước N/S/E/W như ô tìm kiếm của app. */
export function toaDo6(lat: number, lng: number): string {
  const am = (x: number) => x < 0 && Number(Math.abs(x).toFixed(6)) !== 0;
  return `${Math.abs(lat).toFixed(6)}°${am(lat) ? 'S' : 'N'}, ${Math.abs(lng).toFixed(6)}°${am(lng) ? 'W' : 'E'}`;
}
const ngayGio = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ` +
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const ngayViet = (iso: string) => iso.split('-').reverse().join('/');

export const CHU_CHUA_DO_HUONG = 'Chưa đo hướng (chưa đặt la bàn)';

export const CHU_BO_QUA: Record<BoQua, string> = {
  've-tinh-eox': 'Ảnh vệ tinh dự phòng (EOX, chỉ dùng phi thương mại) không được đưa vào bản xuất – bản xuất không có ảnh vệ tinh.',
  'dia-the': 'Lớp độ dốc / hướng sườn không có trong bản xuất (lớp này tính từ dữ liệu mặt đất trần FABDEM, chỉ dùng phi thương mại).',
};

export interface MucThongTin {
  tieuDe: string;
  dong: [nhan: string, giaTri: string][];
}

/** Các mục thông tin theo thứ tự in (bỏ mục không có dữ liệu). */
export function mucThongTin(nd: NoiDungXuat): MucThongTin[] {
  const muc: MucThongTin[] = [];
  muc.push({
    tieuDe: 'Vị trí',
    dong: [
      ['Tọa độ (WGS84)', `${toaDo6(nd.viTri.lat, nd.viTri.lng)} (${nd.nguonViTri})`],
      ['Cao độ', nd.caoDo === null ? 'không có dữ liệu' : `${dinhDangCao(nd.caoDo)} (Copernicus GLO-30, mặt trên cùng gồm nhà, cây)`],
      ['Thời điểm xuất', ngayGio(nd.luc)],
    ],
  });
  const h = nd.huong;
  if (!h) muc.push({ tieuDe: 'Hướng la bàn (Tam Hợp)', dong: [['Hướng', CHU_CHUA_DO_HUONG]] });
  else
    muc.push({
      tieuDe: 'Hướng la bàn (Tam Hợp)',
      dong: [
        ['Hướng', `${h.gocHienThi} theo ${TEN_BAC[h.loaiBac]}`],
        ['Độ lệch từ', `${dinhDangDoLech(h.doLech)} · ${h.phienBanWmm} · ngày ${ngayViet(h.ngay)}${h.ngoaiHanWmm ? ' (ngoài hạn mô hình – chỉ tham khảo)' : ''}`],
        ...CAC_VONG.map((v): [string, string] => [TEN_VONG[v], `hướng ${h.son[v]} – tọa ${h.sonToa[v]}`]),
      ],
    });
  const lo = nd.loDat;
  if (lo && lo.goc.length)
    muc.push({
      tieuDe: 'Lô đất',
      dong: [
        ['Số góc', `${lo.goc.length}${lo.dong ? '' : ' (chưa khép lô)'}`],
        ['Tâm lô', lo.tam ? toaDo6(lo.tam[1], lo.tam[0]) : 'chưa có (cần ≥ 3 góc, ranh không cắt chéo)'],
        ...lo.goc.map((g, i): [string, string] => [`Góc ${i + 1}`, toaDo6(g[1], g[0])]),
      ],
    });
  const mc = nd.matCat;
  if (mc) {
    const dong: [string, string][] = [
      ['A', toaDo6(mc.a[1], mc.a[0])],
      ['B', toaDo6(mc.b[1], mc.b[0])],
      ['Dài', dinhDangKhoangCach(mc.tongKhoangCach)],
    ];
    if (mc.tk) {
      dong.push(['Cao nhất', dinhDangCao(mc.tk.caoNhat.caoDo!)], ['Thấp nhất', dinhDangCao(mc.tk.thapNhat.caoDo!)], ['Chênh cao', dinhDangCao(mc.tk.chenhCao)]);
      if (mc.tk.chenhAB !== null) dong.push(['Chênh A đến B', `${mc.tk.chenhAB >= 0 ? '+' : '−'}${dinhDangCao(Math.abs(mc.tk.chenhAB))}`]);
    } else dong.push(['Cao độ', 'không có dữ liệu dọc đường cắt']);
    muc.push({ tieuDe: 'Mặt cắt địa hình (Copernicus GLO-30)', dong });
  }
  return muc;
}

/** Tóm tắt 1–3 dòng cho chân ảnh PNG. */
export function tomTatPng(nd: NoiDungXuat): string[] {
  const d: string[] = [];
  d.push(
    `${nd.ten ? nd.ten + ' · ' : ''}${toaDo6(nd.viTri.lat, nd.viTri.lng)} (${nd.nguonViTri}) · cao độ ${nd.caoDo === null ? 'không có dữ liệu' : dinhDangCao(nd.caoDo)} · ${ngayGio(nd.luc)}`,
  );
  const h = nd.huong;
  if (!h) d.push(`Hướng: ${CHU_CHUA_DO_HUONG.toLowerCase()}`);
  else
    d.push(
      `Hướng ${h.gocHienThi} (${TEN_BAC[h.loaiBac]}, độ lệch ${dinhDangDoLech(h.doLech)}, ${h.phienBanWmm}, ${ngayViet(h.ngay)}) · ` +
        CAC_VONG.map((v) => `${TEN_VONG_NGAN[v]} ${h.son[v]}/tọa ${h.sonToa[v]}`).join(' · '),
    );
  const lo = nd.loDat;
  if (lo && lo.goc.length) d.push(`Lô đất ${lo.goc.length} góc${lo.tam ? ` · tâm lô ${toaDo6(lo.tam[1], lo.tam[0])}` : ''}`);
  return d;
}
