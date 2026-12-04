import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CAC_VONG,
  DANH_SACH_SON,
  chuanHoaGoc,
  dinhDangGoc,
  gocToa,
  khoangSon,
  sonHuongToa,
  sonTaiGoc,
  soSonToa,
  type Vong,
} from './son.ts';

const EPS = 1e-9;

test('24 sơn đúng thứ tự, mỗi sơn 15°', () => {
  assert.deepEqual(
    [...DANH_SACH_SON],
    ['Nhâm', 'Tý', 'Quý', 'Sửu', 'Cấn', 'Dần', 'Giáp', 'Mão', 'Ất', 'Thìn', 'Tốn', 'Tỵ',
      'Bính', 'Ngọ', 'Đinh', 'Mùi', 'Khôn', 'Thân', 'Canh', 'Dậu', 'Tân', 'Tuất', 'Càn', 'Hợi'],
  );
  for (const v of CAC_VONG)
    for (let i = 0; i < 24; i++) {
      const [a, b] = khoangSon(i, v);
      assert.equal(chuanHoaGoc(b - a), 15);
    }
});

// Bảng ranh giới viết tay (không suy ra từ code): góc bắt đầu của Tý ở từng vòng.
const DAU_TY: Record<Vong, number> = { dia: 352.5, nhan: 345, thien: 0 };

for (const v of CAC_VONG)
  test(`vòng ${v}: hai phía của cả 24 ranh giới (nửa khoảng [a, b))`, () => {
    let soCa = 0;
    for (let i = 0; i < 24; i++) {
      // Ranh giới thứ i = đầu của sơn đứng sau Tý i bước; phía trước nó là sơn liền trước.
      const ranh = chuanHoaGoc(DAU_TY[v] + i * 15);
      const sau = DANH_SACH_SON[(1 + i) % 24];
      const truoc = DANH_SACH_SON[i % 24];
      assert.equal(sonTaiGoc(ranh, v), sau, `${v} ${ranh}° phải là ${sau}`);
      assert.equal(sonTaiGoc(ranh + EPS, v), sau);
      assert.equal(sonTaiGoc(ranh - EPS, v), truoc, `${v} ${ranh}°− phải là ${truoc}`);
      assert.equal(sonTaiGoc(ranh - 0.05, v), truoc);
      soCa += 2;
    }
    assert.equal(soCa, 48);
  });

test('Địa bàn: Tý ở giữa 0°, Ngọ ở giữa 180°; Nhân lệch −7,5°, Thiên lệch +7,5°', () => {
  assert.equal(sonTaiGoc(0, 'dia'), 'Tý');
  assert.equal(sonTaiGoc(180, 'dia'), 'Ngọ');
  assert.equal(sonTaiGoc(352.5, 'dia'), 'Tý');
  assert.equal(sonTaiGoc(352.4999, 'dia'), 'Nhâm');
  assert.equal(sonTaiGoc(7.5, 'dia'), 'Quý');
  assert.equal(sonTaiGoc(7.4999, 'dia'), 'Tý');
  // Nhân bàn: Tý = [345, 360)
  assert.equal(sonTaiGoc(345, 'nhan'), 'Tý');
  assert.equal(sonTaiGoc(344.9999, 'nhan'), 'Nhâm');
  assert.equal(sonTaiGoc(359.9999, 'nhan'), 'Tý');
  assert.equal(sonTaiGoc(0, 'nhan'), 'Quý');
  // Thiên bàn: Tý = [0, 15)
  assert.equal(sonTaiGoc(0, 'thien'), 'Tý');
  assert.equal(sonTaiGoc(359.9999, 'thien'), 'Nhâm');
  assert.equal(sonTaiGoc(15, 'thien'), 'Quý');
  // Mão giữa 90° (Địa), Dậu giữa 270°
  assert.equal(sonTaiGoc(90, 'dia'), 'Mão');
  assert.equal(sonTaiGoc(270, 'dia'), 'Dậu');
});

test('0° và 360°, góc âm, góc nhiều vòng', () => {
  for (const v of CAC_VONG) {
    assert.equal(sonTaiGoc(360, v), sonTaiGoc(0, v));
    assert.equal(sonTaiGoc(720, v), sonTaiGoc(0, v));
    assert.equal(sonTaiGoc(-0, v), sonTaiGoc(0, v));
    assert.equal(sonTaiGoc(-1e-12, v), sonTaiGoc(359.999999, v));
    assert.equal(sonTaiGoc(-7.5, v), sonTaiGoc(352.5, v));
    assert.equal(sonTaiGoc(-367.5, v), sonTaiGoc(352.5, v));
    assert.equal(sonTaiGoc(-15, v), sonTaiGoc(345, v));
  }
  assert.equal(chuanHoaGoc(-1e-20), 360 - 2 ** -44); // sát dưới 360, không nhảy về 0
  assert.equal(chuanHoaGoc(-90), 270);
  assert.equal(chuanHoaGoc(725), 5);
  assert.ok(Number.isNaN(chuanHoaGoc(NaN)));
  assert.equal(sonTaiGoc(Infinity, 'dia'), undefined);
});

test('phân loại theo góc gốc trước khi làm tròn hiển thị', () => {
  // 352,46° hiện "352,5°" nhưng vẫn là Nhâm (chưa tới ranh 352,5°).
  assert.equal(dinhDangGoc(352.46), '352,5°');
  assert.equal(sonTaiGoc(352.46, 'dia'), 'Nhâm');
  assert.equal(dinhDangGoc(359.96), '0,0°');
  assert.equal(sonTaiGoc(359.96, 'thien'), 'Nhâm');
  assert.equal(dinhDangGoc(-0.04), '0,0°');
  assert.equal(dinhDangGoc(123.44), '123,4°');
});

test('sơn tọa = hướng + 180°, cả 3 vòng', () => {
  assert.equal(gocToa(10), 190);
  assert.equal(gocToa(200), 20);
  const kq = sonHuongToa(0)!;
  assert.deepEqual(kq.huong, { dia: 'Tý', nhan: 'Quý', thien: 'Tý' });
  assert.deepEqual(kq.toa, { dia: 'Ngọ', nhan: 'Đinh', thien: 'Ngọ' });
  // Mọi sơn đối nhau cách 12 bậc
  for (const v of CAC_VONG)
    for (let g = 0.25; g < 360; g += 7.5) {
      const i = DANH_SACH_SON.indexOf(sonTaiGoc(g, v)!);
      assert.equal(sonHuongToa(g)!.toa[v], DANH_SACH_SON[(i + 12) % 24]);
    }
  assert.equal(sonHuongToa(NaN), null);
});

/** Số thực liền trước x (x − 1 ulp). */
function lienTruoc(x: number): number {
  if (x === 0) return -Number.MIN_VALUE;
  const f = new Float64Array([x]);
  const n = new BigInt64Array(f.buffer);
  n[0] += x > 0 ? -1n : 1n;
  return f[0];
}

for (const v of CAC_VONG)
  test(`vòng ${v}: ranh giới chính xác tới 1 ulp (ngay trước ranh = sơn trước, đúng ranh = sơn sau)`, () => {
    for (let i = 0; i < 24; i++) {
      const ranh = chuanHoaGoc(DAU_TY[v] + i * 15);
      const sau = DANH_SACH_SON[(1 + i) % 24], truoc = DANH_SACH_SON[i % 24];
      assert.equal(sonTaiGoc(ranh, v), sau, `${v} ${ranh}`);
      assert.equal(sonTaiGoc(lienTruoc(ranh), v), truoc, `${v} ${lienTruoc(ranh)} phải là ${truoc}`);
      if (ranh === 0) assert.equal(sonTaiGoc(lienTruoc(360), v), truoc);
    }
  });

test('các ca GM nêu (vòng 1)', () => {
  assert.equal(sonTaiGoc(337.49999999999994, 'dia'), 'Hợi');
  assert.equal(sonTaiGoc(7.499999999999999, 'dia'), 'Tý');
  assert.equal(sonTaiGoc(-1e-15, 'thien'), 'Nhâm');
  assert.equal(sonTaiGoc(-Number.MIN_VALUE, 'thien'), 'Nhâm');
  assert.equal(sonTaiGoc(-1e-15, 'nhan'), 'Tý');
  assert.equal(chuanHoaGoc(-1e-15), 360 - 2 ** -44);
  // Vòng 2: góc âm làm tròn lên đúng ranh phải lùi về phía dưới.
  assert.equal(sonTaiGoc(-22.500000000000004, 'dia'), 'Hợi');
  assert.ok(chuanHoaGoc(-22.500000000000004) < 337.5);
  assert.equal(sonTaiGoc(-22.5, 'dia'), 'Nhâm');
  assert.ok(chuanHoaGoc(-1e-15) < 360);
  assert.equal(chuanHoaGoc(-0), 0);
  assert.ok(Object.is(chuanHoaGoc(-0), 0));
  assert.equal(chuanHoaGoc(-360), 0);
});

for (const v of CAC_VONG)
  test(`vòng ${v}: góc ÂM sát ranh (1 ulp hai phía) giữ đúng phía sau khi chuẩn hoá`, () => {
    for (let i = 0; i < 24; i++) {
      const ranh = chuanHoaGoc(DAU_TY[v] + i * 15);
      const am = ranh - 360; // cùng ranh, viết dạng góc âm (biểu diễn chính xác)
      if (am === 0) continue;
      const sau = DANH_SACH_SON[(1 + i) % 24], truoc = DANH_SACH_SON[i % 24];
      assert.equal(sonTaiGoc(am, v), sau, `${v} ${am}`);
      assert.equal(sonTaiGoc(lienTruoc(am), v), truoc, `${v} ${lienTruoc(am)} phải là ${truoc}`);
      assert.equal(sonTaiGoc(-lienTruoc(-am), v), sau, `${v} ${-lienTruoc(-am)} phải là ${sau}`);
    }
  });

for (const v of CAC_VONG)
  test(`vòng ${v}: sơn tọa = sơn hướng + 12, đúng tới 1 ulp hai phía mọi ranh (một hàm duy nhất)`, () => {
    for (let i = 0; i < 24; i++) {
      const ranh = chuanHoaGoc(DAU_TY[v] + i * 15);
      for (const g of [ranh, lienTruoc(ranh === 0 ? 360 : ranh), ranh + 1e-9]) {
        const kq = sonHuongToa(g)!;
        const iH = DANH_SACH_SON.indexOf(kq.huong[v]);
        assert.equal(kq.toa[v], DANH_SACH_SON[(iH + 12) % 24], `${v} ${g}`);
        assert.equal(soSonToa(g, v), (iH + 12) % 24);
      }
    }
    // Ca GM nêu: 7,499999999999999° Địa → hướng Tý, tọa Ngọ (không phải Đinh).
    assert.deepEqual([sonHuongToa(7.499999999999999)!.huong.dia, sonHuongToa(7.499999999999999)!.toa.dia], ['Tý', 'Ngọ']);
  });
