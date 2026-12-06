// Công cụ HỒ SƠ (GOAL C4 + C5, người dùng duyệt gộp 06/12/2026): nút "Hồ sơ" trong nhóm công cụ → một thẻ hai phần:
//  1. Điểm khảo sát: lưu điểm hiện tại (tên, ghi chú; tự kèm tọa độ, cao độ, la bàn, lô đất, mặt cắt, khung nhìn) · danh sách điểm
//     (bay tới – khôi phục la bàn/lô/mặt cắt, sửa, xoá có hỏi lại) · xuất/nhập tệp JSON · nhắc sao lưu. Lưu trên máy (kho-diem.ts).
//  2. Xuất ảnh PNG / báo cáo PDF (xuat/xuat.ts).
// Ví dụ đời thường: sổ tay thực địa – mỗi trang một điểm; lật lại trang nào thì bản đồ quay về đúng chỗ, đúng la bàn, đúng lô.
import type { Map as BanDo } from 'maplibre-gl';
import { docCaoDo } from '../cao-do/nguon-dem.ts';
import { TEN_BAC } from '../la-ban/do-huong.ts';
import { cuonToiTrongKhuTren } from '../mat-cat/giu-khu-tren.ts';
import { moMatCat } from '../mat-cat/mat-cat.ts';
import { dinhDangSoCaoDo } from '../tim-kiem/doc-moi-nhat.ts';
import { datTrangThai } from '../trang-thai/trang-thai.ts';
import { taiVe } from '../xuat/luu-tep.ts';
import { taoNut, taoPhanGap, taoPhanXuat } from '../xuat/xuat.ts';
import {
  chuChongCheo,
  chuDongThua,
  docTep,
  gopNhap,
  kiemDiem,
  lamTron,
  phanLoaiNhap,
  taoMaDiem,
  taoTep,
  tenTepSaoLuu,
  type DiemKhaoSat,
  type PhanLoaiNhap,
} from './du-lieu-diem.ts';
import { chupHienTrang, matCatLuu, TEN_NGUON_VI_TRI } from './hien-trang.ts';
import { canNhacSaoLuu, docKho, ghiKho, type DuLieuKho, type KhoLuu } from './kho-diem.ts';
import './diem-khao-sat.css';

/** Phần la bàn mà công cụ điểm khảo sát dùng (khôi phục la bàn đã lưu). */
export interface LaBanChoDiem {
  datTai(lng: number, lat: number): void;
  datLaBan(doi: { gocBacThat?: number; loaiBac?: 'tu' | 'that' }): void;
}

const tao = <K extends keyof HTMLElementTagNameMap>(ten: K, lop = '', chu?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(ten);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};

/** localStorage bọc trong hàm: chính việc chạm tới `localStorage` cũng có thể ném lỗi (trình duyệt chặn) → kho-diem bắt được. */
const khoMay: KhoLuu = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
};

const ngayGio = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
/** "kèm: la bàn, lô đất, mặt cắt" */
function phanKem(d: Pick<DiemKhaoSat, 'huong' | 'loDat' | 'matCat'>): string {
  const k = [d.huong && `la bàn ${d.huong.gocHienThi} (${TEN_BAC[d.huong.loaiBac]})`, d.loDat && `lô ${d.loDat.goc.length} góc`, d.matCat && 'mặt cắt'].filter(Boolean);
  return k.length ? `kèm ${k.join(', ')}` : 'chỉ vị trí';
}

/**
 * Gắn công cụ Hồ sơ.
 * @param khe nơi đặt thẻ (#khe-ho-so trong khu trên)
 * @param nhomCongCu nơi thêm nút "Hồ sơ" (#nhom-phan-tich của thanh công cụ)
 */
export function khoiTaoHoSo(map: BanDo, khe: HTMLElement, nhomCongCu: HTMLElement, laBan: LaBanChoDiem): void {
  const doc = docKho(khoMay);
  let du: DuLieuKho = doc.du;
  /** Kho có phần hỏng chưa cất được bản gốc: chặn ghi tới khi người dùng tải bản gốc (kho-diem.ts). */
  let khoaGhi = doc.khoaGhi;

  // --- Nút
  const nhomNut = tao('div', 'nhom');
  nhomNut.setAttribute('role', 'group');
  nhomNut.setAttribute('aria-label', 'Hồ sơ khảo sát');
  const nut = taoNut('Hồ sơ', 'ho-so', () => (the.hidden ? mo() : dong()));
  nut.title = 'Lưu điểm khảo sát, xuất ảnh PNG / báo cáo PDF';
  nut.setAttribute('aria-pressed', 'false');
  nhomNut.append(nut);
  nhomCongCu.append(nhomNut);

  // --- Thẻ
  const the = tao('section', 'the q3-the');
  the.setAttribute('aria-label', 'Hồ sơ khảo sát');
  the.hidden = true;
  const dau = tao('div', 'q3-dau');
  const nutDong = taoNut('×', 'ho-so-dong', () => dong());
  nutDong.setAttribute('aria-label', 'Đóng thẻ hồ sơ');
  dau.append(tao('strong', 'q3-tieu-de', 'Hồ sơ khảo sát'), nutDong);
  // Hai phần gập/mở, mỗi lúc mở MỘT phần (thẻ gọn, điện thoại không phải cuộn dài).
  const phanDiem = taoPhanGap('ho-so-diem', 'Điểm khảo sát');
  const tieuDe = phanDiem.chu;

  const oTen = tao('input', 'o-nhap');
  oTen.type = 'text';
  oTen.maxLength = 120;
  oTen.setAttribute('aria-label', 'Tên điểm mới');
  oTen.dataset.id = 'diem-ten';
  const oGhiChu = tao('textarea', 'o-nhap q3-ghi-chu');
  oGhiChu.maxLength = 4000;
  oGhiChu.placeholder = 'Ghi chú (không bắt buộc)';
  oGhiChu.setAttribute('aria-label', 'Ghi chú cho điểm mới');
  oGhiChu.dataset.id = 'diem-ghi-chu';
  const chuViTri = tao('div', 'chu-phu');
  const hangLuu = tao('div', 'q3-hang-nut');
  const nutLuu = taoNut('Lưu điểm', 'diem-luu', () => void luuDiem());
  hangLuu.append(nutLuu);

  const tin = tao('div', 'chu-phu q3-tin dk-tin');
  tin.setAttribute('role', 'status');
  tin.setAttribute('aria-live', 'polite');

  const hangNhac = tao('div', 'q3-nhac');
  hangNhac.append(
    tao('span', '', 'Điểm chỉ lưu trên trình duyệt này và có thể bị xoá (dọn dữ liệu, đổi máy) – hãy xuất tệp để sao lưu.'),
  );

  const ds = tao('ul', 'q3-ds');
  ds.setAttribute('aria-label', 'Danh sách điểm khảo sát');

  const hangTep = tao('div', 'q3-hang-nut');
  const nutXuatTep = taoNut('Xuất tệp', 'diem-xuat-tep', () => xuatTep());
  const nutNhapTep = taoNut('Nhập tệp', 'diem-nhap-tep', () => oTep.click());
  const oTep = tao('input');
  oTep.type = 'file';
  oTep.accept = 'application/json,.json';
  oTep.hidden = true;
  oTep.dataset.id = 'diem-o-tep';
  oTep.addEventListener('change', () => void nhapTep());
  hangTep.append(nutXuatTep, nutNhapTep, oTep);

  const hangHoiNhap = tao('div', 'q3-hoi');
  hangHoiNhap.hidden = true;
  hangHoiNhap.setAttribute('role', 'alertdialog');
  hangHoiNhap.setAttribute('aria-label', 'Điểm trùng khi nhập tệp');
  const chuHoiNhap = tao('div', 'q3-hoi-chu');
  const hangNutHoi = tao('div', 'q3-hang-nut');
  hangNutHoi.append(
    taoNut('Giữ bản đang có', 'diem-nhap-giu', () => xongNhap('giu')),
    taoNut('Ghi đè bằng tệp', 'diem-nhap-ghi-de', () => xongNhap('ghi-de')),
    taoNut('Huỷ', 'diem-nhap-huy', () => xongNhap(null)),
  );
  hangHoiNhap.append(chuHoiNhap, hangNutHoi);

  // Khoá ghi: tải bản gốc về (có thể bị trình duyệt chặn / người dùng huỷ – trang không biết được) → chỉ MỞ KHOÁ khi người dùng xác nhận
  // "Tôi đã lưu bản gốc" (nút này chỉ hiện sau khi đã bấm tải).
  const hangGoc = tao('div', 'q3-hang-nut');
  const nutDaLuu = taoNut('Tôi đã lưu bản gốc', 'diem-da-luu-goc', () => {
    khoaGhi = false;
    hangGoc.hidden = true;
    datTin('Đã mở khoá – có thể lưu điểm tiếp (bản gốc nằm trong tệp bạn đã tải).');
  });
  nutDaLuu.hidden = true;
  const nutTaiGoc = taoNut('Tải dữ liệu gốc', 'diem-tai-goc', () => {
    if (!doc.banGoc) return;
    taiVe(new Blob([doc.banGoc], { type: 'application/json' }), `tianliyan-diem-khao-sat-ban-goc-${new Date().toISOString().slice(0, 10)}.json`);
    nutDaLuu.hidden = false;
    datTin('Kiểm tra tệp đã tải về máy, rồi bấm "Tôi đã lưu bản gốc" để mở khoá.', true);
  });
  hangGoc.append(nutTaiGoc, nutDaLuu);
  hangGoc.hidden = !(doc.khoaGhi && doc.banGoc);
  // Nút tệp (xuất / nhập) đặt TRÊN danh sách: danh sách dài không đẩy chúng xuống dưới dải mờ đáy khu trên.
  phanDiem.than.append(oTen, oGhiChu, chuViTri, hangLuu, tin, hangGoc, hangHoiNhap, hangNhac, hangTep, ds);
  const xuat = taoPhanXuat(map, () => cuonToiTrongKhuTren(the));
  xuat.gap.datMo(false);
  for (const [nay, kia] of [[phanDiem, xuat.gap], [xuat.gap, phanDiem]] as const)
    nay.nut.addEventListener('click', () => {
      const mo = !nay.dangMo();
      nay.datMo(mo);
      if (mo) kia.datMo(false);
      requestAnimationFrame(() => cuonToiTrongKhuTren(the));
    });
  the.append(dau, phanDiem.phan, xuat.gap.phan);
  khe.append(the);

  // --- Mở / đóng
  function mo() {
    the.hidden = false;
    nut.setAttribute('aria-pressed', 'true');
    const gon = document.querySelector<HTMLElement>('[data-id="cong-cu"]');
    if (gon?.offsetParent && gon.getAttribute('aria-expanded') === 'true') gon.click();
    capNhatViTri();
    requestAnimationFrame(() => cuonToiTrongKhuTren(the));
  }
  function dong() {
    the.hidden = true;
    nut.setAttribute('aria-pressed', 'false');
  }

  function datTin(chu: string, loi = false) {
    tin.textContent = chu;
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }

  function capNhatViTri() {
    const ht = chupHienTrang(map);
    oTen.placeholder = `Tên điểm (mặc định "Điểm ${du.diem.length + 1}")`;
    chuViTri.textContent = `Vị trí lưu: ${TEN_NGUON_VI_TRI[ht.nguonViTri]} · ${phanKem({ huong: ht.huong, loDat: ht.loDat, matCat: ht.matCat ? matCatLuu(ht.matCat) : null })}`;
  }
  map.on('moveend', () => !the.hidden && capNhatViTri());

  // --- Ghi kho: lỗi thì giữ nguyên dữ liệu đang có (trong bộ nhớ và trên máy)
  function ghi(moi: DuLieuKho): boolean {
    if (khoaGhi) {
      datTin(
        doc.banGoc
          ? 'Chưa lưu: dữ liệu cũ trên máy hỏng và chưa cất được bản gốc – bấm "Tải dữ liệu gốc" trước để không mất dữ liệu.'
          : 'Chưa lưu: trình duyệt chặn bộ nhớ trên máy (chế độ riêng tư?).',
        true,
      );
      return false;
    }
    const kq = ghiKho(khoMay, moi);
    if (!kq.ok) {
      datTin(kq.loi, true);
      return false;
    }
    du = moi;
    if (kq.canhBaoDay) datTin('Bộ nhớ trình duyệt sắp đầy – hãy xuất tệp sao lưu và xoá bớt điểm cũ.', true);
    ve();
    return true;
  }
  const thayDiem = (diem: DiemKhaoSat[]) => ({ ...du, diem, doiSauSaoLuu: true });

  async function luuDiem() {
    nutLuu.disabled = true;
    try {
      const ht = chupHienTrang(map);
      const cao = await docCaoDo(ht.viTri.lng, ht.viTri.lat);
      const luc = new Date().toISOString();
      const d = kiemDiem({
        id: taoMaDiem(),
        ten: oTen.value.trim() || `Điểm ${du.diem.length + 1}`,
        ghiChu: oGhiChu.value,
        taoLuc: luc,
        suaLuc: luc,
        viTri: { lng: lamTron(ht.viTri.lng, 7), lat: lamTron(ht.viTri.lat, 7) },
        nguonViTri: ht.nguonViTri,
        caoDo: cao?.caoDo ?? null,
        camera: ht.camera,
        huong: ht.huong,
        loDat: ht.loDat,
        matCat: ht.matCat ? matCatLuu(ht.matCat) : null,
      });
      if (typeof d === 'string') return datTin(`Không lưu được: ${d}.`, true);
      if (!ghi(thayDiem([d, ...du.diem]))) return;
      void navigator.storage?.persist?.().catch(() => false); // xin trình duyệt đừng tự xoá dữ liệu (không bắt buộc)
      oTen.value = '';
      oGhiChu.value = '';
      capNhatViTri();
      datTin(`Đã lưu "${d.ten}" (${phanKem(d)}).`);
    } finally {
      nutLuu.disabled = false;
    }
  }

  function bayToi(d: DiemKhaoSat) {
    const daKhoiPhuc: string[] = [];
    datTrangThai({ cheDo: d.camera.cheDo, ...(d.loDat ? { loDat: { goc: d.loDat.goc.map(([a, b]): [number, number] => [a, b]), dong: d.loDat.dong } } : {}) });
    if (d.loDat) daKhoiPhuc.push('lô đất');
    map.flyTo({
      center: [d.viTri.lng, d.viTri.lat],
      zoom: d.camera.zoom,
      bearing: d.camera.bearing,
      pitch: d.camera.cheDo === '3d' ? d.camera.pitch : 0,
      essential: true,
    });
    if (d.huong) {
      laBan.datTai(d.huong.tam.lng, d.huong.tam.lat);
      laBan.datLaBan({ gocBacThat: d.huong.gocBacThat, loaiBac: d.huong.loaiBac });
      daKhoiPhuc.push('la bàn');
    }
    if (d.matCat) {
      moMatCat(d.matCat.a, d.matCat.b);
      daKhoiPhuc.push('mặt cắt');
    }
    xuat.ganThongTin(d.ten, d.ghiChu);
    datTin(`Đã tới "${d.ten}"${daKhoiPhuc.length ? ` – khôi phục ${daKhoiPhuc.join(', ')}` : ''}.`);
  }

  // --- Danh sách
  let dangSua: string | null = null;
  let dangHoiXoa: string | null = null;

  function ve() {
    tieuDe.textContent = `Điểm khảo sát (${du.diem.length})`;
    hangNhac.hidden = !canNhacSaoLuu(du);
    nutXuatTep.disabled = !du.diem.length;
    ds.hidden = !du.diem.length;
    ds.replaceChildren(...du.diem.map(veMuc));
  }

  function veMuc(d: DiemKhaoSat): HTMLLIElement {
    const li = tao('li', 'q3-muc');
    li.dataset.idDiem = d.id;
    if (dangSua === d.id) {
      const sTen = tao('input', 'o-nhap');
      sTen.value = d.ten;
      sTen.maxLength = 120;
      sTen.setAttribute('aria-label', 'Sửa tên điểm');
      sTen.dataset.id = 'diem-sua-ten';
      const sGhi = tao('textarea', 'o-nhap q3-ghi-chu');
      sGhi.value = d.ghiChu;
      sGhi.maxLength = 4000;
      sGhi.setAttribute('aria-label', 'Sửa ghi chú');
      sGhi.dataset.id = 'diem-sua-ghi-chu';
      const h = tao('div', 'q3-hang-nut');
      h.append(
        taoNut('Lưu', 'diem-sua-luu', () => {
          const ten = sTen.value.trim();
          if (!ten) return datTin('Tên điểm không được để trống.', true);
          const moi = { ...d, ten, ghiChu: sGhi.value, suaLuc: new Date().toISOString() };
          dangSua = null;
          if (ghi(thayDiem(du.diem.map((x) => (x.id === d.id ? moi : x))))) datTin(`Đã sửa "${ten}".`);
        }),
        taoNut('Huỷ', 'diem-sua-huy', () => {
          dangSua = null;
          ve();
        }),
      );
      li.append(sTen, sGhi, h);
      requestAnimationFrame(() => sTen.focus());
      return li;
    }
    const ten = tao('div', 'q3-muc-ten', d.ten);
    const phu = tao('div', 'chu-phu');
    phu.textContent = `${ngayGio(d.taoLuc)} · ${d.viTri.lat.toFixed(5)}, ${d.viTri.lng.toFixed(5)}${d.caoDo === null ? '' : ` · ${dinhDangSoCaoDo(d.caoDo)}`} · ${phanKem(d)}`;
    li.append(ten, phu);
    if (d.ghiChu.trim()) li.append(tao('div', 'q3-muc-ghi-chu', d.ghiChu.trim()));
    const h = tao('div', 'q3-hang-nut');
    if (dangHoiXoa === d.id) {
      h.setAttribute('role', 'alertdialog');
      h.setAttribute('aria-label', `Xác nhận xoá điểm ${d.ten}`);
      const chac = taoNut('Xoá', 'diem-xoa-chac', () => {
        dangHoiXoa = null;
        if (ghi(thayDiem(du.diem.filter((x) => x.id !== d.id)))) datTin(`Đã xoá "${d.ten}".`);
      });
      chac.classList.add('nut-nguy-hiem');
      const khong = taoNut('Không', 'diem-xoa-khong', () => {
        dangHoiXoa = null;
        ve();
      });
      h.append(tao('span', 'q3-hoi-chu', 'Xoá điểm này?'), chac, khong);
      requestAnimationFrame(() => khong.focus());
    } else {
      h.append(
        taoNut('Bay tới', 'diem-bay', () => bayToi(d)),
        taoNut('Sửa', 'diem-sua', () => {
          dangSua = d.id;
          dangHoiXoa = null;
          ve();
        }),
        taoNut('Xoá', 'diem-xoa', () => {
          dangHoiXoa = d.id;
          dangSua = null;
          ve();
        }),
      );
      for (const b of h.querySelectorAll('button')) b.setAttribute('aria-label', `${b.textContent} – ${d.ten}`);
    }
    li.append(h);
    return li;
  }

  // --- Tệp JSON
  function xuatTep() {
    if (!du.diem.length) return;
    const luc = new Date();
    taiVe(new Blob([JSON.stringify(taoTep(du.diem, luc), null, 1)], { type: 'application/json' }), tenTepSaoLuu(luc));
    if (ghi({ ...du, lanSaoLuu: luc.toISOString(), doiSauSaoLuu: false })) datTin(`Đã xuất ${du.diem.length} điểm ra tệp ${tenTepSaoLuu(luc)}.`);
  }

  /** Điểm đọc từ tệp đang chờ người dùng chọn giữ / ghi đè. Lúc xác nhận phân loại LẠI theo danh sách hiện tại (có thể đã đổi). */
  let choNhap: DiemKhaoSat[] | null = null;
  async function nhapTep() {
    const tep = oTep.files?.[0];
    oTep.value = ''; // chọn lại cùng tệp vẫn nhận sự kiện
    if (!tep) return;
    if (tep.size > 20 * 1024 * 1024) return datTin('Tệp quá lớn (> 20 MB) – không phải tệp sao lưu điểm khảo sát.', true);
    const kq = docTep(await tep.text());
    if (!kq.ok) return datTin(`Không nhập: ${kq.loi} Dữ liệu đang có giữ nguyên.`, true);
    const pl = phanLoaiNhap(du.diem, kq.diem);
    if (!pl.trung.length && !pl.thua.length && !pl.chongCheo.length) return xongNhapVoi(pl, 'giu');
    choNhap = kq.diem;
    const ten = pl.trung.slice(0, 3).map(([c]) => `"${c.ten}"`).join(', ') + (pl.trung.length > 3 ? '…' : '');
    chuHoiNhap.textContent =
      `Tệp có ${pl.trung.length} điểm trùng${pl.trung.length ? ` (${ten})` : ''} và ${pl.moi.length} điểm mới. ` +
      (chuDongThua(pl) ? chuDongThua(pl) + ' ' : '') +
      (chuChongCheo(pl) ? chuChongCheo(pl) + ' ' : '') +
      (pl.trung.length ? 'Điểm trùng: giữ bản đang có hay ghi đè bằng bản trong tệp?' : 'Nhập các điểm mới?');
    hangHoiNhap.hidden = false;
    requestAnimationFrame(() => {
      hangNutHoi.querySelector<HTMLButtonElement>('button')?.focus();
      cuonToiTrongKhuTren(the);
    });
  }
  function xongNhap(chon: 'giu' | 'ghi-de' | null) {
    hangHoiNhap.hidden = true;
    const tepDiem = choNhap;
    choNhap = null;
    if (!tepDiem || !chon) return datTin('Đã huỷ nhập tệp – dữ liệu giữ nguyên.');
    xongNhapVoi(phanLoaiNhap(du.diem, tepDiem), chon);
  }
  function xongNhapVoi(pl: PhanLoaiNhap, chon: 'giu' | 'ghi-de') {
    if (ghi(thayDiem(gopNhap(du.diem, pl, chon))))
      datTin(
        `Đã nhập ${pl.moi.length} điểm mới` +
          (pl.trung.length ? `; ${pl.trung.length} điểm trùng ${chon === 'ghi-de' ? 'đã ghi đè' : 'giữ bản đang có'}` : '') +
          (pl.thua.length ? `; bỏ qua ${pl.thua.length} dòng lặp` : '') + '.',
      );
  }

  ve();
  if (doc.canhBao) datTin(doc.canhBao, true);
}
