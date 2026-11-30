// Test hàm đọc cao độ: chạy bằng `npm test` (Node test runner, không cần trình duyệt).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  noiSuySongTuyen,
  taoBoDocCaoDo,
  toaDoHopLe,
  toaDoO,
  type OCaoDo,
} from './doc-cao-do.ts';

const fx = JSON.parse(
  readFileSync(new URL('./du-lieu-test/fansipan-z12.json', import.meta.url), 'utf8'),
) as {
  z: number; x: number; y: number; kichThuocO: number;
  i0: number; j0: number; rong: number; cao: number; caoDo: number[][];
};

/** Dựng lại ô 512×512 từ cửa sổ dữ liệu thật quanh Fansipan (ngoài cửa sổ = NaN). */
function oFansipan(): OCaoDo {
  const n = fx.kichThuocO;
  const data = new Float32Array(n * n).fill(Number.NaN);
  for (let j = 0; j < fx.cao; j++)
    for (let i = 0; i < fx.rong; i++) data[(fx.j0 + j) * n + fx.i0 + i] = fx.caoDo[j][i];
  return { width: n, height: n, data };
}

const DINH_FANSIPAN = { lng: 103.77528, lat: 22.30306 }; // 22°18′11″N 103°46′31″E

test('toaDoO: điểm (0,0) nằm giữa lưới', () => {
  const t = toaDoO(0, 0, 1);
  assert.equal(t.x, 1);
  assert.ok(Math.abs(t.y - 1) < 1e-12);
});

test('toaDoO: Fansipan rơi đúng ô z12 3228/1787', () => {
  const t = toaDoO(DINH_FANSIPAN.lng, DINH_FANSIPAN.lat, 12);
  assert.equal(Math.floor(t.x), 3228);
  assert.equal(Math.floor(t.y), 1787);
});

test('noiSuySongTuyen: đúng tại tâm điểm ảnh, đúng trung bình ở giữa, kẹp ở mép', () => {
  const o: OCaoDo = { width: 2, height: 2, data: new Float32Array([0, 10, 20, 30]) };
  assert.equal(noiSuySongTuyen(o, 0, 0), 0);
  assert.equal(noiSuySongTuyen(o, 1, 1), 30);
  assert.equal(noiSuySongTuyen(o, 0.5, 0.5), 15);
  assert.equal(noiSuySongTuyen(o, -5, -5), 0);
  assert.equal(noiSuySongTuyen(o, 9, 9), 30);
});

test('toaDoHopLe: chặn tọa độ ngoài phạm vi', () => {
  assert.ok(toaDoHopLe(105.8, 21.0));
  assert.ok(!toaDoHopLe(181, 0));
  assert.ok(!toaDoHopLe(0, 86));
  assert.ok(!toaDoHopLe(Number.NaN, 0));
});

test('docCaoDo: luôn đọc ô ở maxzoom, trả null khi tọa độ sai hoặc thiếu ô', async () => {
  const goi: string[] = [];
  const doc = taoBoDocCaoDo(async (z, x, y) => {
    goi.push(`${z}/${x}/${y}`);
    if (x === 0) throw new Error('404');
    return { width: 1, height: 1, data: new Float32Array([42]) };
  }, 12);
  assert.equal((await doc(105.8, 21.0))?.caoDo, 42);
  assert.equal(goi[0].split('/')[0], '12');
  assert.equal(await doc(200, 0), null);
  assert.equal(await doc(-180, 0), null); // ô x=0 lỗi → null
});

test('docCaoDo: không phụ thuộc độ phóng đại 3D (hàm không có tham số phóng đại)', () => {
  const doc = taoBoDocCaoDo(async () => oFansipan(), 12);
  assert.equal(doc.length, 2);
});

test('docCaoDo: Fansipan đọc đúng dữ liệu Mapterhorn (≈ 3.107 m)', async () => {
  const doc = taoBoDocCaoDo(async () => oFansipan(), 12);
  const kq = await doc(DINH_FANSIPAN.lng, DINH_FANSIPAN.lat);
  assert.ok(kq);
  assert.ok(Math.abs(kq.caoDo - 3107) <= 3, `đọc được ${kq.caoDo} m`);
});

// Tiêu chí B8 của GOAL: sai lệch ≤ 30 m so với 3.143 m. Dữ liệu Mapterhorn z12 tại đỉnh chỉ cao
// nhất 3.109,5 m (lệch 33,5 m) → chưa đạt do dữ liệu, không do hàm. Đánh dấu "todo" để báo rõ
// mà không che lỗi; xem mục Vướng mắc trong tien-do/p1-nen-tang.md.
test(
  'B8: Fansipan lệch ≤ 30 m so với 3.143 m',
  { todo: 'Dữ liệu Mapterhorn z12 đỉnh chỉ ~3.110 m – chờ GM quyết định' },
  async () => {
    const doc = taoBoDocCaoDo(async () => oFansipan(), 12);
    const kq = await doc(DINH_FANSIPAN.lng, DINH_FANSIPAN.lat);
    assert.ok(kq);
    assert.ok(Math.abs(kq.caoDo - 3143) <= 30, `đọc được ${kq.caoDo} m`);
  },
);
