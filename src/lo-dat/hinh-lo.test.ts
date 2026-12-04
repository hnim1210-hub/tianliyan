// Test hình học lô đất (C7): `npm test`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chuanHoaLo, khoangCachM, tamLo, tuCat, type Goc } from './hinh-lo.ts';

/** Dựng đa giác từ toạ độ mét quanh một điểm ở Việt Nam (21° N) để biết trước đáp án. */
const LAT0 = 21.0285, LNG0 = 105.8542;
const mDoLat = 111_195.08, mDoLng = mDoLat * Math.cos((LAT0 * Math.PI) / 180);
const tuMet = (pts: [number, number][]): Goc[] => pts.map(([x, y]) => [LNG0 + x / mDoLng, LAT0 + y / mDoLat]);
const gan = (a: Goc, b: Goc, m: number) => assert.ok(khoangCachM(a, b) < m, `lệch ${khoangCachM(a, b).toFixed(3)} m`);

test('hình vuông 20 m: tâm ở giữa (sai < 0,05 m), không phụ thuộc chiều vẽ', () => {
  const vuong = tuMet([[0, 0], [20, 0], [20, 20], [0, 20]]);
  gan(tamLo(vuong)!, tuMet([[10, 10]])[0], 0.05);
  gan(tamLo([...vuong].reverse())!, tuMet([[10, 10]])[0], 0.05);
});

test('lô chữ L: tâm diện tích (không phải trung bình các góc)', () => {
  // Chữ L: hình 30×10 + hình 10×20 phía trên bên trái. Diện tích 300 + 200; tâm = (300·(15,5) + 200·(5,20)) / 500 = (11, 11).
  const L = tuMet([[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]]);
  gan(tamLo(L)!, tuMet([[11, 11]])[0], 0.05);
  // Trung bình các góc là (13,33; 13,33) – khác hẳn: đúng là không dùng cách này.
  assert.ok(khoangCachM(tamLo(L)!, tuMet([[40 / 3, 40 / 3]])[0]) > 3);
});

test('tam giác: tâm = trung bình 3 đỉnh', () => {
  gan(tamLo(tuMet([[0, 0], [60, 0], [0, 30]]))!, tuMet([[20, 10]])[0], 0.05);
});

test('ít hơn 3 góc / thẳng hàng → trung bình các góc; rỗng → null', () => {
  assert.equal(tamLo([]), null);
  gan(tamLo(tuMet([[0, 0], [10, 0]]))!, tuMet([[5, 0]])[0], 0.05);
  gan(tamLo(tuMet([[0, 0], [10, 0], [20, 0]]))!, tuMet([[10, 0]])[0], 0.05);
});

test('lô vắt qua kinh tuyến 180°', () => {
  const t = tamLo([[179.9999, 0], [-179.9999, 0], [-179.9999, 0.0002], [179.9999, 0.0002]])!;
  assert.ok(Math.abs(Math.abs(t[0]) - 180) < 1e-6 && Math.abs(t[1] - 0.0001) < 1e-9, JSON.stringify(t));
});

test('chuanHoaLo: dữ liệu lưu hỏng bị lọc', () => {
  assert.equal(chuanHoaLo(null), null);
  assert.equal(chuanHoaLo({ goc: 'x' }), null);
  assert.equal(chuanHoaLo({ goc: [] }), null);
  assert.deepEqual(chuanHoaLo({ goc: [[1, 2], [3, 'a'], [500, 1], [4, 5], [6, 7]], dong: true }), { goc: [[1, 2], [4, 5], [6, 7]], dong: true });
  // "Xong" mà chưa đủ 3 góc → chưa xong.
  assert.deepEqual(chuanHoaLo({ goc: [[1, 2], [3, 4]], dong: true }), { goc: [[1, 2], [3, 4]], dong: false });
});

test('lô tự cắt (hình nơ): phát hiện, không có tâm, nhớ lại thì mở lô', () => {
  // Chạm góc sai thứ tự: (0,0) → (20,20) → (20,0) → (0,20) – hai cạnh chéo cắt nhau.
  const no = tuMet([[0, 0], [20, 20], [20, 0], [0, 20]]);
  assert.equal(tuCat(no), true);
  assert.equal(tamLo(no), null);
  assert.deepEqual(chuanHoaLo({ goc: no, dong: true })?.dong, false);
  // Hình chữ L đúng thứ tự, vuông, tam giác: không tự cắt.
  assert.equal(tuCat(tuMet([[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]])), false);
  assert.equal(tuCat(tuMet([[0, 0], [20, 0], [20, 20], [0, 20]])), false);
  assert.equal(tuCat(tuMet([[0, 0], [60, 0], [0, 30]])), false);
  // Góc lặp lại chạm vào cạnh khác (ranh chạm chính nó) cũng tính là tự cắt.
  assert.equal(tuCat(tuMet([[0, 0], [20, 0], [20, 20], [10, 0], [0, 20]])), true);
});
