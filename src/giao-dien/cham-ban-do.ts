// CHẠM BẢN ĐỒ dùng chung (tích hợp GĐ2). Một quy tắc cho mọi công cụ, không giẫm nhau:
// - Chạm/nhấp THƯỜNG: thuộc công cụ đang giữ `trangThai.congCuCham` ('cao-do' = ô cao độ GĐ1, 'mat-cat' = chọn A/B của Q2).
//   Công cụ tự nghe `map.on('click')` và chỉ xử lý khi `layTrangThai().congCuCham` là mình.
// - Chạm GIỮ (~0,6 s, không xê dịch): dùng `ganChamGiu` (la bàn Q1 đặt/dời la bàn) – chạy ở mọi chế độ chạm. Cú click do CHÍNH
//   lần giữ đó sinh ra (chuột) bị chặn, nên công cụ chạm thường không nhận nhầm.
// Ví dụ đời thường: một cái chuông cửa – bấm nhanh là gọi người đang trực (công cụ đang chọn), bấm giữ là tín hiệu riêng.
import type { Map as BanDo } from 'maplibre-gl';

/** Chạm giữ bao lâu thì tính; ngón tay xê dịch quá bấy nhiêu px thì coi là kéo bản đồ (huỷ). */
export const GIU_MS = 600;
const XE_DICH_PX = 10;
/** Click của chính lần nhả đến ngay sau pointerup; chỉ chặn trong khoảng này. */
const CHAN_CLICK_MS = 300;

/**
 * Gắn xử lý chạm giữ trên bản đồ. `khiGiu(e)` nhận sự kiện pointerdown gốc (toạ độ chỗ giữ); trả false nếu không dùng
 * (ví dụ chạm vào bầu trời) – khi đó cú click sau đó không bị chặn.
 */
export function ganChamGiu(map: BanDo, khiGiu: (e: PointerEvent) => boolean): void {
  let hen: ReturnType<typeof setTimeout> | undefined;
  let diemDau: { x: number; y: number; id: number; camUng: boolean } | null = null;
  /** Lần giữ vừa được dùng: id con trỏ. Chỉ click của CHÍNH con trỏ này, ngay sau khi nhả, bị chặn. */
  let giuVuaDung: number | null = null;
  let chan: { id: number; den: number; x: number; y: number } | null = null;

  const huyGiu = () => {
    clearTimeout(hen);
    diemDau = null;
  };
  const vung = map.getCanvasContainer();
  vung.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return huyGiu(); // ngón thứ hai (chụm/xoay) hoặc chuột phải → huỷ
    // Nhấn trên một DẤU (góc lô, A/B mặt cắt, tâm/tay nắm la bàn…) là cầm dấu đó để kéo – giữ lâu trước khi kéo không được
    // thành "chạm giữ đặt la bàn".
    if ((e.target as Element | null)?.closest?.('.maplibregl-marker')) return huyGiu();
    diemDau = { x: e.clientX, y: e.clientY, id: e.pointerId, camUng: e.pointerType === 'touch' };
    clearTimeout(hen);
    hen = setTimeout(() => {
      if (!diemDau) return;
      diemDau = null;
      if (!khiGiu(e)) return;
      navigator.vibrate?.(15);
      giuVuaDung = e.pointerId;
    }, GIU_MS);
  });
  vung.addEventListener('pointermove', (e) => {
    if (diemDau && (e.pointerId !== diemDau.id || Math.hypot(e.clientX - diemDau.x, e.clientY - diemDau.y) > XE_DICH_PX))
      huyGiu();
  });
  for (const loai of ['pointerup', 'pointercancel', 'pointerleave'] as const) vung.addEventListener(loai, huyGiu);
  // Con trỏ bị trình duyệt/hệ điều hành huỷ sau khi lần giữ đã dùng: sẽ không có pointerup → không có click để chặn – xoá cờ của
  // đúng con trỏ đó. KHÔNG dùng lostpointercapture ở đây: MapLibre tự bắt rồi nhả con trỏ ngay trong lúc ngón tay/chuột còn giữ yên
  // (đã đo: lần giữ chuột bị huỷ nhầm) – nó không có nghĩa là đã rời tay; rời thật luôn đến qua pointerup hoặc pointercancel.
  document.addEventListener('pointercancel', (e) => giuVuaDung === e.pointerId && (giuVuaDung = null), true);
  map.on('movestart', huyGiu);

  // Mọi lần nhấn mới (con trỏ, phím) xoá cờ chặn: không bao giờ nuốt chạm hay phím thật.
  const xoa = () => {
    chan = null;
    giuVuaDung = null;
  };
  document.addEventListener('pointerdown', xoa, true);
  document.addEventListener('keydown', xoa, true);
  document.addEventListener(
    'pointerup',
    (e) => {
      if (giuVuaDung !== e.pointerId) return;
      giuVuaDung = null;
      chan = { id: e.pointerId, den: performance.now() + CHAN_CLICK_MS, x: e.clientX, y: e.clientY };
    },
    true,
  );
  map.getContainer().addEventListener(
    'click',
    (e) => {
      if (!chan || performance.now() > chan.den || e.detail === 0) return; // detail 0 = click do phím
      // Click là PointerEvent (Chrome, Firefox, Safari mới): phải ĐÚNG con trỏ của lần giữ. Trình duyệt cũ (click là MouseEvent,
      // không có pointerId): chỉ chặn khi click rơi đúng chỗ vừa nhả – click ở chỗ khác là chạm thật, không nuốt.
      const id = (e as PointerEvent).pointerId;
      if (typeof id === 'number' ? id !== chan.id : Math.hypot(e.clientX - chan.x, e.clientY - chan.y) > XE_DICH_PX) return;
      chan = null;
      e.stopPropagation();
    },
    true,
  );
  // Chạm giữ trên cảm ứng: trình duyệt bật menu ngữ cảnh → chặn RIÊNG lúc đó (chuột phải do MapLibre tự quyết).
  vung.addEventListener('contextmenu', (e) => {
    if (diemDau?.camUng || giuVuaDung !== null) e.preventDefault();
  });
}
