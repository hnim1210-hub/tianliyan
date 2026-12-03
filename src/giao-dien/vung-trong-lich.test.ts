// Test LẬP LỊCH của bộ điều phối vùng trống (bản đồ, khung hình, DOM giả): `npm test`.
// Ví dụ đời thường: người phục vụ chỉ dọn bàn khi khách đã ngồi yên; khách gọi món mới thì phiếu cũ bỏ ngay, không làm nốt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Map as BanDo } from 'maplibre-gl';
import { layBoGiu, type HinhChuNhat } from './vung-trong.ts';

// ---------- Môi trường giả ----------
let hangKhung: (() => void)[] = [];
const chayKhung = () => {
  for (let i = 0; i < 20 && hangKhung.length; i++) {
    const h = hangKhung;
    hangKhung = [];
    for (const f of h) f();
  }
};
/** Bộ nghe sự kiện giả (document, vùng bản đồ). */
const taoNguonSuKien = () => {
  const nghe = new Map<string, ((e: { pointerId: number }) => void)[]>();
  return {
    addEventListener: (su: string, f: (e: { pointerId: number }) => void) => nghe.set(su, [...(nghe.get(su) ?? []), f]),
    ban: (su: string, e: { pointerId: number }) => (nghe.get(su) ?? []).forEach((f) => f(e)),
  };
};
const taiLieu = taoNguonSuKien();
Object.assign(globalThis, {
  requestAnimationFrame: (f: () => void) => (hangKhung.push(f), hangKhung.length),
  ResizeObserver: class { observe() {} },
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {},
  MutationObserver: class { observe() {} },
  document: { getElementById: () => null, querySelectorAll: () => [], documentElement: {}, addEventListener: taiLieu.addEventListener },
  getComputedStyle: () => ({ getPropertyValue: () => '8' }),
});

/** Bản đồ giả 375×700: panBy dời "tâm"; công cụ đọc vị trí theo tâm (trừ khi `dichDuoc` = false: mô phỏng phối cảnh 3D không theo kịp). */
function taoBanDo() {
  const nghe = new Map<string, (() => void)[]>();
  const vung = taoNguonSuKien();
  const bd = {
    vung,
    getCanvasContainer: () => vung,
    dangChuyen: false,
    tam: { x: 0, y: 0 },
    dichDuoc: true,
    soLanDich: 0,
    getContainer: () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, right: 375, bottom: 700, width: 375, height: 700 }) }),
    isMoving: () => bd.dangChuyen,
    on: (su: string, f: () => void) => nghe.set(su, [...(nghe.get(su) ?? []), f]),
    once: (su: string, f: () => void) => {
      const g = () => (nghe.set(su, (nghe.get(su) ?? []).filter((x) => x !== g)), f());
      bd.on(su, g);
    },
    ban: (su: string) => [...(nghe.get(su) ?? [])].forEach((f) => f()),
    getCenter: () => ({ lng: bd.tam.x, lat: bd.tam.y }),
    getZoom: () => 14,
    getBearing: () => 0,
    getPitch: () => 0,
    panBy: ([x, y]: [number, number]) => {
      bd.soLanDich++;
      if (bd.dichDuoc) bd.tam = { x: bd.tam.x + x, y: bd.tam.y + y };
    },
    jumpTo: ({ center }: { center: { lng: number; lat: number } }) => (bd.tam = { x: center.lng, y: center.lat }),
  };
  return bd;
}

/** Công cụ một điểm 40×40 ở vị trí `goc` (toạ độ bản đồ) – trên màn = goc − tâm. */
function taoCongCu(bd: ReturnType<typeof taoBanDo>, goc: { x: number; y: number }) {
  const hinh = (): HinhChuNhat => {
    const x = goc.x - bd.tam.x, y = goc.y - bd.tam.y;
    return { left: x, top: y, right: x + 40, bottom: y + 40 };
  };
  return { hinh: () => [[hinh()]], trenMan: () => true, goc };
}

test('không dịch bản đồ khi bản đồ đang chuyển động; chạy khi moveend', () => {
  const bd = taoBanDo();
  const bo = layBoGiu(bd as unknown as BanDo);
  const cc = bo.dangKy(taoCongCu(bd, { x: 400, y: 300 })); // tràn mép phải
  bd.dangChuyen = true;
  bo.yeuCau(true, cc);
  chayKhung();
  assert.equal(bd.soLanDich, 0);
  bd.dangChuyen = false;
  bd.ban('moveend');
  chayKhung();
  assert.ok(bd.soLanDich > 0);
  assert.ok(bd.tam.x >= 400 + 40 + 8 - 375 - 0.5, JSON.stringify(bd.tam)); // đã kéo vào trong màn (lề 8)
});

test('lượt đo lại đã xếp bị huỷ NGAY khi có yêu cầu mới (không dịch giữa lúc người dùng thao tác)', () => {
  const bd = taoBanDo();
  const bo = layBoGiu(bd as unknown as BanDo);
  const goc = { x: 400, y: 300 };
  bo.dangKy(taoCongCu(bd, goc));
  bo.yeuCau(true);
  // Chạy đúng một khung: lượt đầu dịch và xếp một lượt đo lại.
  const h = hangKhung;
  hangKhung = [];
  h.forEach((f) => f());
  const truoc = bd.soLanDich;
  assert.ok(truoc > 0 && hangKhung.length > 0);
  // Người dùng bắt đầu kéo bản đồ; công cụ bị đẩy ra ngoài; một yêu cầu thường đến.
  bd.dangChuyen = true;
  goc.x = 900;
  bo.yeuCau();
  chayKhung();
  assert.equal(bd.soLanDich, truoc); // lượt đo lại cũ không chạy, lượt mới đợi moveend
});

test('nhớ lần giải hỏng theo cả hình công cụ: dời công cụ thì giải lại', () => {
  const bd = taoBanDo();
  bd.dichDuoc = false; // mô phỏng: dịch không có tác dụng → không giải hết được
  const bo = layBoGiu(bd as unknown as BanDo);
  const goc = { x: 400, y: 300 };
  bo.dangKy(taoCongCu(bd, goc));
  bo.yeuCau(true);
  chayKhung();
  const sau1 = bd.soLanDich;
  assert.ok(sau1 > 0);
  // Bản đồ yên lại (idle) mà không gì đổi → không giải lại y hệt.
  bo.yeuCau();
  chayKhung();
  assert.equal(bd.soLanDich, sau1);
  // Dời tay nắm/con trỏ (hình công cụ đổi) → giải lại.
  goc.y = 320;
  bo.yeuCau();
  chayKhung();
  assert.ok(bd.soLanDich > sau1);
});

test('không dịch khi đang có con trỏ nhấn trên bản đồ (kể cả giữ yên); nhả ra mới dịch', () => {
  const bd = taoBanDo();
  const bo = layBoGiu(bd as unknown as BanDo);
  bo.dangKy(taoCongCu(bd, { x: 400, y: 300 }));
  bd.vung.ban('pointerdown', { pointerId: 7 });
  bo.yeuCau(true);
  chayKhung();
  assert.equal(bd.soLanDich, 0);
  taiLieu.ban('pointerup', { pointerId: 7 });
  chayKhung();
  assert.ok(bd.soLanDich > 0);
});
