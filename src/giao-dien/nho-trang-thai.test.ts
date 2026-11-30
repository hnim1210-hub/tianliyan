import { test } from 'node:test';
import assert from 'node:assert/strict';
import { locTrangThai, thieuGocNghieng, viTriHopLe } from './nho-trang-thai.ts';
import { tinhGiaoDien } from './chu-de.ts';

test('locTrangThai: giữ trường hợp lệ, bỏ trường lạ/sai kiểu/ngoài phạm vi', () => {
  assert.deepEqual(
    locTrangThai({ cheDo: '2d', phongDai: 2.5, doBong: false, veTinh: true, cheDoMau: 'toi', thongBao: 'x', nguonVeTinh: 'eox' }),
    { cheDo: '2d', phongDai: 2.5, doBong: false, veTinh: true, cheDoMau: 'toi' },
  );
  assert.deepEqual(locTrangThai({ cheDo: '4d', phongDai: 9, nuoc: 'co', cheDoMau: 'hong' }), {});
  assert.deepEqual(locTrangThai({ phongDai: 0.5 }), {});
  assert.deepEqual(locTrangThai(null), {});
  assert.deepEqual(locTrangThai('rac'), {});
});

test('viTriHopLe / thieuGocNghieng', () => {
  assert.equal(viTriHopLe('#12.5/22.3031/103.7753'), true);
  assert.equal(viTriHopLe('12.5/22.3031/103.7753/20/60'), true);
  assert.equal(viTriHopLe(''), false);
  assert.equal(viTriHopLe('#12/95/10'), false);
  assert.equal(viTriHopLe('#12/10/190'), false);
  assert.equal(viTriHopLe('#12/abc/10'), false);
  assert.equal(viTriHopLe('#1/2/3/4/5/6'), false);
  assert.equal(thieuGocNghieng('#12.5/22.3/103.7'), true);
  assert.equal(thieuGocNghieng('#12.5/22.3/103.7/20'), true);
  assert.equal(thieuGocNghieng('#12.5/22.3/103.7/20/45'), false);
  assert.equal(thieuGocNghieng(''), false);
});

test('tinhGiaoDien: tự động theo máy, chọn tay thì theo lựa chọn', () => {
  assert.equal(tinhGiaoDien('tu-dong', true), 'toi');
  assert.equal(tinhGiaoDien('tu-dong', false), 'sang');
  assert.equal(tinhGiaoDien('sang', true), 'sang');
  assert.equal(tinhGiaoDien('toi', false), 'toi');
});
