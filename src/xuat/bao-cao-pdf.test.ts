import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { taoKetQuaDoHuong } from '../la-ban/do-huong.ts';
import { tinhDoLech } from '../la-ban/wmm.ts';
import { taoPdf, type KieuPdf } from './bao-cao-pdf.ts';
import { dongGhiNguon, dongGiayPhep, GHI_NGUON_COPERNICUS } from './ghi-nguon-xuat.ts';
import { mucThongTin, toaDo6, tomTatPng, type NoiDungXuat } from './noi-dung-xuat.ts';

const PNG_1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/** Kiểu PDF đọc thẳng từ token.css (nhóm --xuat-*): kiểm luôn token hợp lệ cho PDF (màu hex, cỡ là số). */
const token = (ten: string) => {
  const m = new RegExp(`${ten}:\\s*([^;]+);`).exec(readFileSync('src/giao-dien/token.css', 'utf8'));
  if (!m) throw new Error(`thiếu token ${ten}`);
  return m[1].trim();
};
const KIEU: KieuPdf = {
  chu: token('--xuat-chu'), chuPhu: token('--xuat-chu-phu'), vien: token('--xuat-vien'), nhan: token('--xuat-nhan'),
  coTieuDe: Number(token('--xuat-pdf-co-tieu-de')), coMuc: Number(token('--xuat-pdf-co-muc')), coChu: Number(token('--xuat-pdf-co-chu')),
  coChuNho: Number(token('--xuat-pdf-co-chu-nho')), le: Number(token('--xuat-pdf-le')),
};

function noiDung(them: Partial<NoiDungXuat> = {}): NoiDungXuat {
  const lng = 103.7753, lat = 22.3031;
  const nguonAnhEsri = 'Esri, Vantor, Earthstar Geographics, and the GIS User Community';
  return {
    luc: new Date(2026, 11, 6, 9, 5),
    ten: 'Đỉnh Fansipan – thế Tọa Cấn',
    ghiChu: 'Long mạch từ Tây Bắc, nước tụ trước mặt.\nCần đo lại bằng la bàn thật.',
    viTri: { lng, lat },
    nguonViTri: 'tâm la bàn',
    caoDo: 3109.5,
    huong: taoKetQuaDoHuong({ lng, lat }, 45, 'tu', tinhDoLech(lat, lng, new Date('2026-12-06T00:00:00Z'))),
    loDat: { goc: [[lng, lat], [lng + 0.001, lat], [lng + 0.001, lat + 0.001]], dong: true, tam: [lng + 0.00067, lat + 0.00033] },
    matCat: {
      tongKhoangCach: 2534,
      tk: { caoNhat: { d: 10, lng, lat, caoDo: 3109.5 }, thapNhat: { d: 2000, lng, lat, caoDo: 2600.2 }, chenhCao: 510, chenhAB: -300 },
      a: [lng, lat],
      b: [lng + 0.02, lat],
    },
    ghiNguon: dongGhiNguon({ osm: true, nguonAnhEsri }),
    giayPhep: dongGiayPhep({ osm: true, nguonAnhEsri }),
    boQua: ['dia-the'],
    ...them,
  };
}

test('nội dung: đủ mục vị trí, hướng 3 vòng (loại bắc, độ lệch, WMM), lô + tâm lô, mặt cắt', () => {
  const muc = mucThongTin(noiDung());
  assert.deepEqual(muc.map((m) => m.tieuDe), ['Vị trí', 'Hướng la bàn (Tam Hợp)', 'Lô đất', 'Mặt cắt địa hình (Copernicus GLO-30)']);
  const chu = JSON.stringify(muc);
  for (const can of ['Địa bàn chính châm', 'Nhân bàn trung châm', 'Thiên bàn phùng châm', 'bắc từ', 'WMM2025', '06/12/2026', 'Tâm lô', 'Chênh cao', '3 110 m'])
    assert.ok(chu.includes(can), `thiếu "${can}"`);
  // Không có la bàn / lô / mặt cắt → mục vị trí + "Chưa đo hướng" (không bỏ trống hướng).
  const it = mucThongTin(noiDung({ huong: null, loDat: null, matCat: null, caoDo: null }));
  assert.deepEqual(it.map((m) => m.tieuDe), ['Vị trí', 'Hướng la bàn (Tam Hợp)']);
  assert.match(JSON.stringify(it[1]), /Chưa đo hướng/);
  assert.match(tomTatPng(noiDung({ huong: null })).join(' '), /chưa đo hướng/);
  assert.equal(toaDo6(-8.5, -0.0000001), '8.500000°S, 0.000000°E');
  assert.equal(tomTatPng(noiDung()).length, 3);
});

test('PDF A4: nhúng phông, chữ tiếng Việt đủ dấu trích lại được, có ghi nguồn + giấy phép', async (t) => {
  const phong = { thuong: readFileSync('public/phong/NotoSans-Regular-vi.ttf'), dam: readFileSync('public/phong/NotoSans-Bold-vi.ttf') };
  const pdf = await taoPdf({ nd: noiDung(), anh2d: { bytes: PNG_1x1, loai: 'png' }, anh3d: { bytes: PNG_1x1, loai: 'png' }, anhMatCat: { bytes: PNG_1x1, loai: 'png' }, phong, kieu: KIEU });
  assert.equal(Buffer.from(pdf.slice(0, 5)).toString(), '%PDF-');
  const thuMuc = mkdtempSync(join(tmpdir(), 'tly-pdf-'));
  const tep = join(thuMuc, 'bao-cao.pdf');
  writeFileSync(tep, pdf);
  let thongTin: string, chu: string;
  try {
    thongTin = execFileSync('pdfinfo', [tep]).toString();
    chu = execFileSync('pdftotext', ['-layout', tep, '-']).toString().normalize('NFC');
  } catch {
    t.skip('máy không có poppler (pdfinfo/pdftotext)');
    return;
  }
  assert.match(thongTin, /Page size:\s+595\.28 x 841\.89 pts \(A4\)/);
  const phongNhung = execFileSync('pdffonts', [tep]).toString();
  assert.match(phongNhung, /NotoSans.*yes/i, 'phông phải được nhúng');
  const gon = chu.replace(/\s+/g, ' ');
  for (const can of [
    'Báo cáo khảo sát địa hình', 'Đỉnh Fansipan – thế Tọa Cấn', 'Long mạch từ Tây Bắc, nước tụ trước mặt.',
    'Địa bàn chính châm', 'Nhân bàn trung châm', 'Thiên bàn phùng châm', 'Độ lệch từ', 'WMM2025', 'Tâm lô',
    'Mặt cắt địa hình', 'Bản đồ 2D', 'Bản đồ 3D', 'Powered by Esri', '© OpenStreetMap contributors',
    'Lớp độ dốc / hướng sườn không có trong bản xuất', 'Tọa độ (WGS84)',
    'do not incur any liability for any use of the Copernicus WorldDEM-30',
  ])
    assert.ok(gon.includes(can), `PDF thiếu chữ "${can}"`);
  assert.ok(gon.includes(GHI_NGUON_COPERNICUS.slice(0, 60)), 'PDF thiếu câu ghi nguồn Copernicus');
  assert.ok(!/fabdem v1|sentinel-2 cloudless –/i.test(gon));
});
