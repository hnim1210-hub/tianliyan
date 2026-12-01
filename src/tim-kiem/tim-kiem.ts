// Ô tìm địa điểm: theo tên (Nominatim, chỉ khi bấm Enter/nút Tìm) hoặc theo tọa độ (chạy tại chỗ, không cần mạng).
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo } from 'maplibre-gl';
import { docTokenSo } from '../giao-dien/token.ts';
import { khoiTaoCaoDoDiem } from './cao-do-diem.ts';
import { khoiTaoDinhVi } from './dinh-vi.ts';
import { chuSaiSo, CHU_DANG_DINH_VI, NHAN_DINH_VI, TEN_NUT_DINH_VI } from './dinh-vi-chu.ts';
import { LoiTimKiem, timTheoTen, type DiaDiem } from './nominatim.ts';
import { dinhDangToaDo, phanTichToaDo } from './toa-do.ts';
import './tim-kiem.css';

/** Zoom khi nhảy tới một điểm (đủ rõ thế đất, vẫn thấy xung quanh). */
const ZOOM_DIEM = 14;

const tao = <K extends keyof HTMLElementTagNameMap>(tag: K, lop?: string, chu?: string) => {
  const e = document.createElement(tag);
  if (lop) e.className = lop;
  if (chu) e.textContent = chu;
  return e;
};

/**
 * Dựng ô tìm kiếm + ô cao độ vào khe cắm của P2 (`#khe-tim-kiem`, `#khe-cao-do`, hợp đồng mục 10).
 * Chưa có khe (khung tạm của P1 trên `main`) thì chèn vào `#khu-tren`. Chỉ cần gọi một lần ở `main.ts`.
 */
export function khoiTaoTimKiem(map: BanDo): void {
  const khuTren = document.getElementById('khu-tren')!;
  const kheTimKiem = document.getElementById('khe-tim-kiem') ?? khuTren;
  const kheCaoDo = document.getElementById('khe-cao-do') ?? khuTren;
  let huy: AbortController | null = null;
  // Mỗi hành động của người dùng (tìm mới, chạm bản đồ, đóng ô cao độ) tăng số này; kết quả định vị về muộn của lần bấm cũ bị bỏ.
  let phienHanhDong = 0;
  let phienDinhVi = -1;

  const hop = tao('div', 'tk-hop');
  const form = tao('form', 'tk-form');
  form.setAttribute('role', 'search');
  form.noValidate = true;
  const o = tao('input', 'o-nhap tk-o');
  Object.assign(o, { type: 'search', placeholder: 'Tìm tên hoặc tọa độ…', autocomplete: 'off', enterKeyHint: 'search' });
  o.setAttribute('aria-label', 'Tìm địa điểm theo tên hoặc tọa độ');
  const nut = tao('button', 'nut tk-nut', 'Tìm');
  nut.type = 'submit';
  form.append(o, nut);
  const tin = tao('div', 'the chu-phu tk-tin');
  tin.setAttribute('role', 'status');
  tin.hidden = true;
  const ds = tao('ul', 'the tk-ds');
  ds.hidden = true;
  // Ghi nguồn: hiện sau MỌI lần tìm theo tên (kể cả khi chỉ có một kết quả và tự bay tới), tắt khi tìm theo tọa độ hoặc bấm Esc.
  const nguon = tao('div', 'the chu-phu tk-nguon', 'Kết quả tìm tên: Nominatim · © OpenStreetMap');
  nguon.hidden = true;
  hop.append(form, tin, ds, nguon);

  const oCaoDo = tao('div', 'the');
  kheTimKiem.append(hop);
  kheCaoDo.append(oCaoDo);

  // Một dấu duy nhất đánh dấu điểm đang chọn (kết quả tìm kiếm hoặc điểm vừa chạm).
  const dau = new maplibregl.Marker({ element: tao('div', 'tk-dau'), anchor: 'center' });
  const dinhVi = khoiTaoDinhVi(map, {
    conHieuLuc: () => phienDinhVi === phienHanhDong,
    khiCoViTri: (v) => {
      if (phienDinhVi !== phienHanhDong) return; // người dùng đã làm việc khác từ lúc bấm nút → không ghi đè
      o.value = ''; // chữ tọa độ/tên cũ trong ô tìm không còn đúng với vị trí mới
      dau.remove(); // chấm vị trí đã là dấu; bỏ dấu điểm cũ để không có hai dấu
      caoDo.chon(v.lng, v.lat, { nhan: NHAN_DINH_VI, ghiChu: chuSaiSo(v.saiSoM), khongDatDau: true });
    },
    khiBam: () => {
      phienDinhVi = ++phienHanhDong;
      // Bấm "Vị trí của tôi": đóng danh sách/ghi nguồn/yêu cầu tìm tên đang chạy, báo đang định vị (có thể chờ tới 15 s).
      huyDangTim();
      hienTin(null);
      anDs();
      nguon.hidden = true;
      caoDo.baoTin(TEN_NUT_DINH_VI, CHU_DANG_DINH_VI);
    },
    khiLoi: (chu) => {
      if (phienDinhVi !== phienHanhDong) return;
      dau.remove(); // dấu điểm tìm trước không còn ý nghĩa
      caoDo.baoTin(TEN_NUT_DINH_VI, chu, true);
    },
  });
  const caoDo = khoiTaoCaoDoDiem(map, oCaoDo, {
    khiChon: (lng, lat) => dau.setLngLat([lng, lat]).addTo(map),
    khiDong: () => {
      phienHanhDong++;
      dau.remove();
    },
    // Chạm vào chấm vị trí của tôi: hiện cao độ của chính vị trí đó (kèm sai số), không phải điểm chạm lệch vài điểm ảnh.
    chanChon: (e) => {
      const v = dinhVi.viTri();
      if (!v || !dinhVi.chamVaoChamViTri(e)) return false;
      phienHanhDong++;
      dau.remove(); // bỏ dấu điểm đã đo trước đó: chấm vị trí là dấu duy nhất
      caoDo.chon(v.lng, v.lat, { nhan: NHAN_DINH_VI, ghiChu: chuSaiSo(v.saiSoM), khongDatDau: true });
      return true;
    },
  });

  function hienTin(chu: string | null, loi = false) {
    tin.hidden = chu === null;
    tin.textContent = chu ?? '';
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }
  function anDs() {
    ds.hidden = true;
    ds.replaceChildren();
  }
  /** Huỷ yêu cầu tìm tên đang chạy: kết quả về muộn sẽ không bật lại danh sách hay kéo bản đồ. */
  function huyDangTim() {
    huy?.abort();
    huy = null;
  }

  function diToi(lat: number, lng: number, khungBao: DiaDiem['khungBao'] = null) {
    anDs();
    const lonKhung = khungBao && khungBao[2] - khungBao[0] > 0.0005 && khungBao[3] - khungBao[1] > 0.0005;
    if (lonKhung)
      map.fitBounds([[khungBao[0], khungBao[1]], [khungBao[2], khungBao[3]]], {
        maxZoom: ZOOM_DIEM,
        padding: docTokenSo('--nut-toi-thieu'),
      });
    else map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), ZOOM_DIEM) });
    caoDo.chon(lng, lat); // đặt dấu + đọc cao độ tại đúng điểm này
  }

  // Chạm/nhấp lên bản đồ: đóng danh sách, huỷ yêu cầu tìm đang chạy (ô cao độ + dấu do khoiTaoCaoDoDiem lo).
  map.on('click', () => {
    phienHanhDong++;
    if (huy) hienTin(null);
    huyDangTim();
    anDs();
  });

  function hienDs(kq: DiaDiem[]) {
    ds.replaceChildren(
      ...kq.map((d) => {
        const li = tao('li');
        const b = tao('button', 'nut tk-muc', d.ten);
        b.type = 'button';
        b.title = dinhDangToaDo(d.lat, d.lng);
        b.addEventListener('click', () => {
          hienTin(null);
          diToi(d.lat, d.lng, d.khungBao);
        });
        li.append(b);
        return li;
      }),
    );
    ds.hidden = false;
  }

  async function timTheoTenNguoiDung(truyVan: string) {
    huyDangTim();
    const mine = (huy = new AbortController());
    hienTin('Đang tìm…');
    anDs();
    nguon.hidden = true;
    try {
      const kq = await timTheoTen(truyVan, mine.signal);
      if (mine.signal.aborted) return; // bị huỷ (Esc, chạm bản đồ, tìm mới) trong lúc kết quả đang về
      huy = null;
      nguon.hidden = false;
      if (kq.length === 0) return hienTin(`Không tìm thấy "${truyVan}". Thử tên khác hoặc nhập tọa độ.`, true);
      hienTin(null);
      if (kq.length === 1) diToi(kq[0].lat, kq[0].lng, kq[0].khungBao);
      else hienDs(kq);
    } catch (e) {
      if (mine.signal.aborted || (e instanceof DOMException && e.name === 'AbortError')) return;
      huy = null;
      hienTin(e instanceof LoiTimKiem ? e.message : 'Tìm kiếm gặp lỗi không rõ.', true);
    }
  }
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const q = o.value.trim();
    if (!q) return;
    huyDangTim();
    caoDo.xoa(); // số và dấu của điểm cũ không được ở lại như thể là của kết quả mới
    const t = phanTichToaDo(q);
    if (t.kieu === 'ok') {
      hienTin(null);
      anDs();
      nguon.hidden = true;
      diToi(t.lat, t.lng);
    } else if (t.kieu === 'loi') {
      anDs();
      nguon.hidden = true;
      hienTin(t.thongBao, true);
    } else void timTheoTenNguoiDung(q);
  });
  // Esc huỷ tìm kiếm đang chạy / đóng danh sách kể cả khi ô nhập không có focus.
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (!huy && ds.hidden && tin.hidden && nguon.hidden) return; // không có gì của tìm kiếm đang mở
    huyDangTim();
    hienTin(null);
    anDs();
    nguon.hidden = true;
  });
}
