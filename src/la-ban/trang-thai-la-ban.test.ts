import assert from 'node:assert/strict';
import { test } from 'node:test';
import { datLaBan, datLaiLaBan, layKetQuaDoHuong, layLaBan, theoDoiLaBan } from './trang-thai-la-ban.ts';

test('chưa bật → không có kết quả; bật → kết quả đủ trường cho Q3', () => {
  datLaiLaBan();
  assert.equal(layKetQuaDoHuong(), null);
  datLaBan({ bat: true, tam: { lng: 105.8542, lat: 21.0285 }, gocBacThat: 90, loaiBac: 'that' });
  const kq = layKetQuaDoHuong(new Date(2026, 11, 2))!;
  assert.equal(kq.goc, 90);
  assert.equal(kq.son.dia, 'Mão');
  assert.equal(kq.sonToa.dia, 'Dậu');
  assert.ok(Math.abs(kq.doLech - -1.73865) < 0.005);
  assert.equal(kq.ngay, '2026-12-02');
  assert.equal(kq.phienBanWmm, 'WMM2025');
  datLaBan({ loaiBac: 'tu' });
  assert.ok(Math.abs(layKetQuaDoHuong(new Date(2026, 11, 2))!.goc - 91.73865) < 0.005);
});

test('góc được chuẩn hoá, góc hỏng bị bỏ, người nghe được báo', () => {
  datLaiLaBan();
  let soLan = 0;
  theoDoiLaBan(() => soLan++);
  datLaBan({ gocBacThat: -30 });
  assert.equal(layLaBan().gocBacThat, 330);
  datLaBan({ gocBacThat: NaN });
  assert.equal(layLaBan().gocBacThat, 330);
  assert.equal(soLan, 1);
});
