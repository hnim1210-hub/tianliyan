import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taoKetQuaDoHuong } from '../la-ban/do-huong.ts';
import { tinhDoLech } from '../la-ban/wmm.ts';
import {
  PHIEN_BAN_DIEM,
  docTep,
  gopNhap,
  kiemDiem,
  phanLoaiNhap,
  taoTep,
  tenTepSaoLuu,
  type DiemKhaoSat,
} from './du-lieu-diem.ts';
import { KHOA_HONG, KHOA_KHO, KHO_RONG, canNhacSaoLuu, docKho, ghiKho, type KhoLuu } from './kho-diem.ts';

/** Điểm mẫu đầy đủ (la bàn thật từ WMM2025, lô 4 góc, mặt cắt 3 mẫu). */
export function diemMau(id = 'a1', ten = 'Đỉnh Fansipan', lng = 103.7753, lat = 22.3031): DiemKhaoSat {
  const huong = taoKetQuaDoHuong({ lng, lat }, 123.4, 'tu', tinhDoLech(lat, lng, new Date('2026-12-06T00:00:00Z')))!;
  return {
    id, ten, ghiChu: 'Thế núi đẹp,\nnước tụ phía Nam.', taoLuc: '2026-12-06T01:02:03.000Z', suaLuc: '2026-12-06T01:02:03.000Z',
    viTri: { lng, lat }, nguonViTri: 'la-ban', caoDo: 3109.5,
    camera: { zoom: 15, bearing: 10, pitch: 45, cheDo: '3d' },
    huong,
    loDat: { goc: [[lng, lat], [lng + 0.001, lat], [lng + 0.001, lat + 0.001], [lng, lat + 0.001]], dong: true, tam: [lng + 0.0005, lat + 0.0005] },
    matCat: { a: [lng, lat], b: [lng + 0.01, lat], tongKhoangCach: 1030.2, caoNhat: 3100, thapNhat: 2900, chenhCao: 200, chenhAB: -50, mau: [[0, 3000], [515.1, null], [1030.2, 2950]] },
  };
}

test('điểm đầy đủ hợp lệ; đi qua JSON vẫn y nguyên', () => {
  const d = diemMau();
  assert.deepEqual(kiemDiem(JSON.parse(JSON.stringify(d))), d);
  // Điểm không có la bàn / lô / mặt cắt vẫn hợp lệ.
  assert.equal(typeof kiemDiem({ ...d, huong: null, loDat: null, matCat: null }), 'object');
});

test('điểm hỏng: báo lỗi rõ từng loại', () => {
  const d = diemMau();
  const ca: [unknown, RegExp][] = [
    [null, /đối tượng/],
    [{ ...d, id: '' }, /mã/],
    [{ ...d, ten: '   ' }, /tên/],
    [{ ...d, ten: 'x'.repeat(200) }, /tên/],
    [{ ...d, viTri: { lng: 200, lat: 10 } }, /tọa độ/],
    [{ ...d, viTri: { lng: 10, lat: -91 } }, /tọa độ/],
    [{ ...d, viTri: { lng: '10', lat: 10 } }, /tọa độ/],
    [{ ...d, caoDo: 'cao' }, /cao độ/],
    [{ ...d, taoLuc: 'hôm qua' }, /ngày/],
    [{ ...d, camera: { ...d.camera, pitch: 90 } }, /khung nhìn/],
    [{ ...d, camera: { ...d.camera, cheDo: '4d' } }, /2D\/3D/],
    [{ ...d, huong: { ...d.huong, son: { dia: 'Tý', nhan: 'Tý', thien: 'Chuột' } } }, /la bàn/],
    [{ ...d, huong: { ...d.huong, goc: 360 } }, /la bàn/],
    [{ ...d, huong: { ...d.huong, loaiBac: 'giua' } }, /la bàn/],
    [{ ...d, loDat: { goc: [[1, 2], [999, 2]], dong: false, tam: null } }, /lô/],
    [{ ...d, loDat: { goc: 'abc', dong: false, tam: null } }, /lô/],
    [{ ...d, matCat: { ...d.matCat, mau: [[0, 'x']] } }, /mặt cắt/],
    [{ ...d, matCat: { ...d.matCat, a: [1] } }, /mặt cắt/],
    [{ ...d, nguonViTri: 'gps' }, /nguồn vị trí/],
  ];
  for (const [v, mau] of ca) {
    const k = kiemDiem(v);
    assert.equal(typeof k, 'string', `phải hỏng: ${JSON.stringify(v).slice(0, 80)}`);
    assert.match(k as string, mau);
  }
});

test('tệp JSON: có số phiên bản, đọc lại đúng', () => {
  const tep = taoTep([diemMau('a'), diemMau('b', 'Đà Lạt', 108.44, 11.94)], new Date('2026-12-06T08:00:00Z'));
  assert.equal(tep.phienBan, PHIEN_BAN_DIEM);
  assert.equal(tep.ungDung, 'tianliyan');
  const kq = docTep(JSON.stringify(tep));
  assert.ok(kq.ok);
  assert.deepEqual(kq.ok && kq.diem, tep.diem);
  assert.equal(tenTepSaoLuu(new Date('2026-12-06T08:00:00Z')), 'tianliyan-diem-khao-sat-2026-12-06.json');
});

test('tệp hỏng: báo lỗi rõ, từ chối cả tệp', () => {
  const tot = taoTep([diemMau('a')]);
  const ca: [string, RegExp][] = [
    ['{không phải json', /JSON hợp lệ/],
    ['', /JSON hợp lệ/],
    ['[]', /không phải tệp điểm khảo sát/],
    [JSON.stringify({ ...tot, loai: 'khac' }), /không phải tệp điểm khảo sát/],
    [JSON.stringify({ ...tot, phienBan: undefined }), /phiên bản/],
    [JSON.stringify({ ...tot, phienBan: 99 }), /mới hơn.*99/],
    [JSON.stringify({ ...tot, diem: 'x' }), /danh sách điểm/],
    [JSON.stringify({ ...tot, diem: [diemMau('a'), { ...diemMau('b'), viTri: { lng: 500, lat: 0 } }] }), /Điểm thứ 2 "Đỉnh Fansipan" bị hỏng: tọa độ.*Không nhập gì cả/],
    [JSON.stringify({ ...tot, diem: [diemMau('a'), diemMau('a', 'Khác')] }), /trùng mã/],
  ];
  for (const [chuoi, mau] of ca) {
    const kq = docTep(chuoi);
    assert.equal(kq.ok, false, chuoi.slice(0, 60));
    assert.match(!kq.ok ? kq.loi : '', mau);
  }
});

test('nhập: phát hiện trùng theo mã hoặc tên + tọa độ; giữ / ghi đè', () => {
  const cu = [diemMau('a', 'Điểm A', 105, 21), diemMau('b', 'Điểm B', 106, 20)];
  const sua = { ...diemMau('a', 'Điểm A (sửa)', 105, 21), ghiChu: 'mới' };
  const cungCho = { ...diemMau('x', ' điểm b ', 106, 20), ghiChu: 'bản máy khác' }; // khác mã, cùng tên + chỗ
  const moi = diemMau('c', 'Điểm C', 107, 19);
  const pl = phanLoaiNhap(cu, [sua, cungCho, moi]);
  assert.deepEqual(pl.moi.map((d) => d.id), ['c']);
  assert.deepEqual(pl.trung.map(([c, t]) => [c.id, t.id]), [['a', 'a'], ['b', 'x']]);
  const giu = gopNhap(cu, pl, 'giu');
  assert.deepEqual(giu.map((d) => [d.id, d.ghiChu.slice(0, 3)]), [['a', 'Thế'], ['b', 'Thế'], ['c', 'Thế']]);
  const de = gopNhap(cu, pl, 'ghi-de');
  assert.deepEqual(de.map((d) => d.id), ['a', 'x', 'c']);
  assert.equal(de[0].ghiChu, 'mới');
  assert.equal(de[1].ghiChu, 'bản máy khác');
  // Cùng tên nhưng khác chỗ (> 0,1 m) → không trùng.
  assert.equal(phanLoaiNhap(cu, [diemMau('z', 'Điểm A', 105.00001, 21)]).trung.length, 0);
});

/** Kho giả: giới hạn dung lượng như localStorage. */
function khoGia(gioiHan = Infinity, banDau: Record<string, string> = {}): KhoLuu & { du: Record<string, string> } {
  const du = { ...banDau };
  return {
    du,
    getItem: (k) => (k in du ? du[k] : null),
    setItem: (k, v) => {
      if (v.length > gioiHan) {
        const e = new Error('The quota has been exceeded.');
        e.name = 'QuotaExceededError';
        throw e;
      }
      du[k] = v;
    },
  };
}

test('kho: ghi rồi đọc lại; kho trống = rỗng', () => {
  const kho = khoGia();
  assert.deepEqual(docKho(kho), { du: KHO_RONG, canhBao: null, khoaGhi: false, banGoc: null });
  const du = { ...KHO_RONG, diem: [diemMau()], doiSauSaoLuu: true };
  assert.deepEqual(ghiKho(kho, du), { ok: true, canhBaoDay: false });
  assert.deepEqual(docKho(kho).du, du);
});

test('kho đầy: báo lỗi rõ, dữ liệu cũ giữ nguyên', () => {
  const mot = { ...KHO_RONG, diem: [{ ...diemMau(), matCat: null, loDat: null }] };
  const kho = khoGia(JSON.stringify(mot).length + 200); // vừa một điểm
  assert.equal(ghiKho(kho, mot).ok, true);
  const truoc = kho.du[KHOA_KHO];
  const kq = ghiKho(kho, { ...mot, diem: [...mot.diem, diemMau('b'), diemMau('c')] });
  assert.equal(kq.ok, false);
  assert.match(!kq.ok ? kq.loi : '', /đầy.*Xuất tệp/);
  assert.equal(kho.du[KHOA_KHO], truoc);
  assert.equal(docKho(kho).du.diem.length, 1);
});

test('kho hỏng: cất bản hỏng sang khóa riêng (không mất), mở rỗng; điểm hỏng lẻ bị bỏ kèm cảnh báo', () => {
  const kho = khoGia(Infinity, { [KHOA_KHO]: '{hỏng' });
  const kq = docKho(kho);
  assert.equal(kq.du.diem.length, 0);
  assert.match(kq.canhBao!, /hỏng/);
  assert.equal(kho.du[KHOA_HONG], '{hỏng');
  assert.equal(kho.du[KHOA_KHO], '{hỏng', 'chưa ghi đè khóa chính khi chỉ đọc');

  assert.equal(kq.khoaGhi, false);

  const goc2 = JSON.stringify({ ...KHO_RONG, diem: [diemMau(), { id: 'x' }] });
  const kho2 = khoGia(Infinity, { [KHOA_KHO]: goc2, [KHOA_HONG]: 'bản hỏng cũ' });
  const kq2 = docKho(kho2);
  assert.equal(kq2.du.diem.length, 1);
  assert.match(kq2.canhBao!, /1 điểm/);
  assert.equal(kq2.khoaGhi, false);
  assert.equal(kho2.du[KHOA_HONG], 'bản hỏng cũ', 'không đè bản dự phòng cũ');
  assert.ok(Object.entries(kho2.du).some(([k, v]) => k.startsWith(KHOA_HONG + ':') && v === goc2), 'bản gốc cất ở khóa dự phòng mới');
});

test('kho bị chặn (chế độ riêng tư): báo rõ, không vỡ', () => {
  const chan: KhoLuu = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('SecurityError'); } };
  assert.match(docKho(chan).canhBao!, /chặn/);
  const g = ghiKho(chan, KHO_RONG);
  assert.equal(g.ok, false);
  assert.match(!g.ok ? g.loi : '', /không cho lưu/);
});

test('nhắc sao lưu: có điểm và chưa sao lưu / có thay đổi sau sao lưu', () => {
  assert.equal(canNhacSaoLuu(KHO_RONG), false);
  assert.equal(canNhacSaoLuu({ ...KHO_RONG, diem: [diemMau()] }), true);
  assert.equal(canNhacSaoLuu({ ...KHO_RONG, diem: [diemMau()], lanSaoLuu: '2026-12-06T00:00:00Z' }), false);
  assert.equal(canNhacSaoLuu({ ...KHO_RONG, diem: [diemMau()], lanSaoLuu: '2026-12-06T00:00:00Z', doiSauSaoLuu: true }), true);
});

test('nhập: nhiều dòng trong tệp cùng trùng một điểm → chỉ dòng đầu dùng, dòng sau báo "thừa" (không lặng lẽ lấy dòng cuối)', async () => {
  const { chuDongThua } = await import('./du-lieu-diem.ts');
  const cu = [diemMau('a', 'Điểm A', 105, 21)];
  const d1 = { ...diemMau('a', 'Điểm A', 105, 21), ghiChu: 'dòng 1' };
  const d2 = { ...diemMau('x', 'Điểm A', 105, 21), ghiChu: 'dòng 2' }; // khác mã, cùng tên + chỗ với điểm đang có
  const m1 = diemMau('m1', 'Mới', 106, 20);
  const m2 = { ...diemMau('m2', 'mới ', 106, 20), ghiChu: 'lặp' }; // lặp điểm mới trong cùng tệp
  const pl = phanLoaiNhap(cu, [d1, d2, m1, m2]);
  assert.deepEqual(pl.trung.map(([, t]) => t.ghiChu), ['dòng 1']);
  assert.deepEqual(pl.thua.map((d) => d.id), ['x', 'm2']);
  assert.deepEqual(pl.moi.map((d) => d.id), ['m1']);
  const de = gopNhap(cu, pl, 'ghi-de');
  assert.deepEqual(de.map((d) => [d.id, d.ghiChu]), [['a', 'dòng 1'], ['m1', m1.ghiChu]]);
  assert.match(chuDongThua(pl), /2 dòng .*chỉ dòng đầu được dùng/);
  assert.equal(chuDongThua(phanLoaiNhap(cu, [m1])), '');
});

test('kho hỏng mà KHÔNG cất được bản gốc → khoá ghi, trả bản gốc để người dùng tải về', () => {
  for (const goc of ['{hỏng', JSON.stringify({ ...KHO_RONG, diem: [diemMau(), { id: 'x' }] })]) {
    const kho = khoGia(Infinity, { [KHOA_KHO]: goc });
    const setGoc = kho.setItem;
    kho.setItem = (k, v) => { if (k.startsWith(KHOA_HONG)) throw new Error('QuotaExceededError'); setGoc(k, v); };
    const kq = docKho(kho);
    assert.equal(kq.khoaGhi, true);
    assert.equal(kq.banGoc, goc);
    assert.match(kq.canhBao!, /KHOÁ GHI.*Tải dữ liệu gốc/);
    assert.equal(kho.du[KHOA_KHO], goc, 'kho chính giữ nguyên');
  }
  const chan: KhoLuu = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => {} };
  assert.equal(docKho(chan).khoaGhi, true);
  // Giá trị hỏng rỗng: không có gì để mất → không khoá, báo rõ.
  const rongKho = khoGia(Infinity, { [KHOA_KHO]: '  ' });
  rongKho.setItem = () => { throw new Error('QuotaExceededError'); };
  const kqRong = docKho(rongKho);
  assert.equal(kqRong.khoaGhi, false);
  assert.match(kqRong.canhBao!, /rỗng/);
});

test('nhập: trùng mã với điểm A nhưng trùng tên + chỗ với điểm B → báo chồng chéo', async () => {
  const { chuChongCheo } = await import('./du-lieu-diem.ts');
  const a = diemMau('a', 'Điểm A', 105, 21), b = diemMau('b', 'Điểm B', 106, 20);
  const doi = { ...diemMau('a', 'Điểm B', 106, 20) }; // điểm A đã đổi tên + dời đúng chỗ điểm B ở máy khác
  const pl = phanLoaiNhap([a, b], [doi]);
  assert.deepEqual(pl.trung.map(([c]) => c.id), ['a']);
  assert.equal(pl.chongCheo.length, 1);
  assert.match(chuChongCheo(pl), /1 điểm .*trùng chỗ với "Điểm B".*hai điểm giống nhau/);
  assert.equal(chuChongCheo(phanLoaiNhap([a, b], [a])), '');
});
