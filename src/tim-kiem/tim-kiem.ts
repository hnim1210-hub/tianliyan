// Ô tìm địa điểm: theo tên (Nominatim, chỉ khi bấm Enter/nút Tìm) hoặc theo tọa độ (chạy tại chỗ, không cần mạng).
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo } from 'maplibre-gl';
import { docTokenSo } from '../giao-dien/token.ts';
import { khoiTaoCaoDoDiem } from './cao-do-diem.ts';
import { LoiTimKiem, taoTimTheoTen, type DiaDiem } from './nominatim.ts';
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
  const tim = taoTimTheoTen();
  let huy: AbortController | null = null;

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
  const nguon = tao('div', 'the chu-phu tk-nguon', 'Kết quả tìm tên: Nominatim · © OpenStreetMap');
  nguon.hidden = true;
  hop.append(form, tin, ds, nguon);

  const oCaoDo = tao('div', 'the tk-cao-do');
  oCaoDo.hidden = true;
  kheTimKiem.append(hop);
  kheCaoDo.append(oCaoDo);

  const doTai = khoiTaoCaoDoDiem(map, oCaoDo);

  // Một dấu duy nhất đánh dấu điểm vừa tìm/vừa chạm.
  const dau = new maplibregl.Marker({ element: tao('div', 'tk-dau'), anchor: 'center' });

  function hienTin(chu: string | null, loi = false) {
    tin.hidden = chu === null;
    tin.textContent = chu ?? '';
    tin.classList.toggle('chu-loi', loi);
    tin.classList.toggle('chu-phu', !loi);
  }
  function anDs() {
    ds.hidden = true;
    ds.replaceChildren();
    nguon.hidden = true;
  }

  function diToi(lat: number, lng: number, khungBao: DiaDiem['khungBao'] = null) {
    anDs();
    dau.setLngLat([lng, lat]).addTo(map);
    const lonKhung = khungBao && khungBao[2] - khungBao[0] > 0.0005 && khungBao[3] - khungBao[1] > 0.0005;
    if (lonKhung)
      map.fitBounds([[khungBao[0], khungBao[1]], [khungBao[2], khungBao[3]]], {
        maxZoom: ZOOM_DIEM,
        padding: docTokenSo('--nut-toi-thieu'),
      });
    else map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), ZOOM_DIEM) });
    void doTai(lng, lat);
  }

  // Chạm/nhấp lên bản đồ: dời dấu tới điểm đó (ô cao độ do khoiTaoCaoDoDiem lo).
  map.on('click', (e) => {
    anDs();
    hienTin(null);
    dau.setLngLat(e.lngLat).addTo(map);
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
    nguon.hidden = false;
  }

  async function timTheoTen(truyVan: string) {
    huy?.abort();
    huy = new AbortController();
    hienTin('Đang tìm…');
    anDs();
    try {
      const kq = await tim(truyVan, huy.signal);
      if (kq.length === 0) return hienTin(`Không tìm thấy "${truyVan}". Thử tên khác hoặc nhập tọa độ.`, true);
      hienTin(null);
      if (kq.length === 1) diToi(kq[0].lat, kq[0].lng, kq[0].khungBao);
      else hienDs(kq);
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      hienTin(e instanceof LoiTimKiem ? e.message : 'Tìm kiếm gặp lỗi không rõ.', true);
    }
  }
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const q = o.value.trim();
    if (!q) return;
    const t = phanTichToaDo(q);
    if (t.kieu === 'ok') {
      huy?.abort();
      hienTin(null);
      diToi(t.lat, t.lng);
    } else if (t.kieu === 'loi') {
      huy?.abort();
      anDs();
      hienTin(t.thongBao, true);
    } else void timTheoTen(q);
  });
  o.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      hienTin(null);
      anDs();
    }
  });
}
