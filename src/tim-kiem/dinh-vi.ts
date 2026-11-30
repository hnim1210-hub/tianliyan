// Nút "vị trí của tôi": định vị bằng GPS/WiFi của thiết bị, hiện chấm vị trí + vòng sai số, chạm chấm thì hiện cao độ.
// Dùng GeolocateControl của MapLibre (nút, chấm, vòng sai số, bay về vị trí) – chỉ bọc thêm xử lý lỗi/độ chính xác tiếng Việt.
// Ví dụ đời thường: la bàn kèm bản đồ giấy – nút "tôi đang ở đây" luôn nói rõ mình chắc chắn đến đâu (sai số mấy chục mét hay mấy cây số).
import * as maplibregl from 'maplibre-gl';
import type { Map as BanDo, MapMouseEvent } from 'maplibre-gl';
import { docTokenSo } from '../giao-dien/token.ts';
import { chuLoiDinhVi, HAN_GIO_DINH_VI_MS, TEN_NUT_DINH_VI } from './dinh-vi-chu.ts';

/** Zoom lớn nhất khi bay tới vị trí của mình. */
const ZOOM_TOI_DA_DINH_VI = 16;

export interface ViTri {
  lng: number;
  lat: number;
  saiSoM: number;
}

export interface TuyChonDinhVi {
  /** Gọi khi có vị trí mới (đã định vị xong): hiện cao độ + sai số. */
  khiCoViTri: (v: ViTri) => void;
  /** Gọi khi định vị lỗi. */
  khiLoi: (chu: string) => void;
}

export interface DieuKhienDinhVi {
  /** Vị trí gần nhất đã định vị được (null nếu chưa). */
  viTri(): ViTri | null;
  /** true nếu cú chạm `e` rơi vào chấm vị trí / vòng sai số (để ô cao độ không chọn điểm theo cú chạm đó). */
  chamVaoChamViTri(e: MapMouseEvent): boolean;
}

/** Đặt nút định vị cạnh nhóm nút điều khiển MapLibre (bên phải trên). */
export function khoiTaoDinhVi(map: BanDo, tuyChon: TuyChonDinhVi): DieuKhienDinhVi {
  let viTri: ViTri | null = null;
  const dk = new maplibregl.GeolocateControl({
    positionOptions: { enableHighAccuracy: true, timeout: HAN_GIO_DINH_VI_MS, maximumAge: 0 },
    fitBoundsOptions: { maxZoom: ZOOM_TOI_DA_DINH_VI },
    trackUserLocation: false, // định vị một lần mỗi lần bấm: tiết kiệm pin, không giật bản đồ
    showUserLocation: true,
    showAccuracyCircle: true,
  });
  map.addControl(dk, 'top-right');

  const nut = map.getContainer().querySelector<HTMLButtonElement>('.maplibregl-ctrl-geolocate');
  let biChan = false; // quyền vị trí đang bị chặn trong trình duyệt
  if (nut) {
    // MapLibre đặt nhãn tiếng Anh và KHOÁ nút khi quyền bị chặn (người dùng bấm không thấy gì). Ta dịch nhãn và mở khoá
    // để bấm vào vẫn nhận được lời giải thích + cách bật lại quyền.
    const TIEU_DE_CHAN = `${TEN_NUT_DINH_VI} (quyền vị trí đang bị chặn: bấm để xem cách bật)`;
    const datNhan = () => {
      const mong = biChan ? TIEU_DE_CHAN : TEN_NUT_DINH_VI;
      if (nut.disabled) nut.disabled = false;
      if (nut.title !== mong) nut.title = mong;
      if (nut.getAttribute('aria-label') !== mong) nut.setAttribute('aria-label', mong);
    };
    new MutationObserver(datNhan).observe(nut, { attributes: true, attributeFilter: ['disabled', 'title', 'aria-label'] });
    void navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((st) => {
        const capNhat = () => {
          biChan = st.state === 'denied';
          datNhan();
        };
        capNhat();
        st.addEventListener('change', capNhat);
      })
      .catch(() => undefined);
    datNhan();
    // Quyền đang bị chặn: không gọi định vị (vô ích), báo ngay cách bật lại.
    nut.addEventListener(
      'click',
      (ev) => {
        if (!biChan) return;
        ev.stopImmediatePropagation();
        ev.preventDefault();
        tuyChon.khiLoi(chuLoiDinhVi(1));
      },
      true,
    );
  }

  dk.on('geolocate', (ev: unknown) => {
    const c = (ev as GeolocationPosition).coords;
    viTri = { lng: c.longitude, lat: c.latitude, saiSoM: c.accuracy };
    tuyChon.khiCoViTri(viTri);
  });
  dk.on('error', (ev: unknown) => tuyChon.khiLoi(chuLoiDinhVi((ev as GeolocationPositionError).code)));

  return {
    viTri: () => viTri,
    chamVaoChamViTri(e) {
      if (!viTri) return false;
      const dich = e.originalEvent?.target as Element | null;
      if (dich?.closest?.('.maplibregl-user-location-dot, .maplibregl-user-location-accuracy-circle')) return true;
      // Dự phòng khi dich là canvas: chạm trong vùng vài điểm ảnh quanh chấm (vùng chạm ≈ nửa nút 44 px).
      const p = map.project([viTri.lng, viTri.lat]);
      return Math.hypot(p.x - e.point.x, p.y - e.point.y) <= docTokenSo('--nut-toi-thieu') / 2;
    },
  };
}
