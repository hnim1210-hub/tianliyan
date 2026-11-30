import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docDuLieuLuu, locTrangThai, quyetDinhMo, thieuGocNghieng, viTriHopLe } from './nho-trang-thai.ts';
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

test('quyetDinhMo: thứ tự ưu tiên giữa hash và chế độ đã nhớ', () => {
  // Link có góc nghiêng > 0 → 3D, kể cả khi máy đang nhớ 2D (lỗi vòng 1: trước đây mất vị trí link).
  assert.deepEqual(quyetDinhMo('#12/22.3/103.77/20/60', '2d'), { cheDo: '3d', nghieng: 60 });
  assert.deepEqual(quyetDinhMo('#12/22.3/103.77/20/60', '3d'), { cheDo: '3d', nghieng: 60 });
  // Link thiếu góc nghiêng: 3D → nghiêng 45; 2D → giữ 2D.
  assert.deepEqual(quyetDinhMo('#12/22.3/103.77', '3d'), { cheDo: '3d', nghieng: 45 });
  assert.deepEqual(quyetDinhMo('#12/22.3/103.77/30', '3d'), { cheDo: '3d', nghieng: 45 });
  assert.deepEqual(quyetDinhMo('#12/22.3/103.77', '2d'), { cheDo: '2d' });
  // Link ghi rõ nghiêng 0 (vị trí đã nhớ luôn đủ 5 phần) → giữ chế độ, không ép nghiêng.
  assert.deepEqual(quyetDinhMo('#12/22.3/103.77/0/0', '3d'), { cheDo: '3d' });
  // Không có hash hợp lệ → giữ chế độ.
  assert.deepEqual(quyetDinhMo('', '2d'), { cheDo: '2d' });
  assert.deepEqual(quyetDinhMo('#rac', '3d'), { cheDo: '3d' });
});

test('docDuLieuLuu: dữ liệu hỏng/sai kiểu → null hoặc bỏ trường sai, không ném lỗi', () => {
  assert.equal(docDuLieuLuu(null), null);
  assert.equal(docDuLieuLuu('{hong'), null);
  assert.equal(docDuLieuLuu('null'), null);
  assert.equal(docDuLieuLuu('[]'), null);
  assert.equal(docDuLieuLuu('5'), null);
  assert.deepEqual(docDuLieuLuu('{"trangThai":5,"viTri":123}'), { trangThai: {}, viTri: undefined });
  assert.deepEqual(docDuLieuLuu('{"viTri":{"a":1}}'), { trangThai: {}, viTri: undefined });
  assert.deepEqual(docDuLieuLuu('{"trangThai":{"cheDo":"2d"},"viTri":"11/11.9/108.4/0/0"}'), {
    trangThai: { cheDo: '2d' },
    viTri: '11/11.9/108.4/0/0',
  });
});
