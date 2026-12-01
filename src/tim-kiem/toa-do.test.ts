import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dinhDangToaDo, phanTichToaDo } from './toa-do.ts';

const gan = (a: number, b: number) => Math.abs(a - b) < 1e-4;
function ok(s: string, lat: number, lng: number) {
  const r = phanTichToaDo(s);
  assert.equal(r.kieu, 'ok', `"${s}" → ${JSON.stringify(r)}`);
  if (r.kieu === 'ok') assert.ok(gan(r.lat, lat) && gan(r.lng, lng), `"${s}" → ${r.lat}, ${r.lng}`);
}
function loi(s: string, mau?: RegExp) {
  const r = phanTichToaDo(s);
  assert.equal(r.kieu, 'loi', `"${s}" → ${JSON.stringify(r)}`);
  if (r.kieu === 'loi' && mau) assert.match(r.thongBao, mau);
}

test('thập phân: thứ tự vĩ trước kinh sau, các kiểu phân cách', () => {
  ok('22.3033, 103.775', 22.3033, 103.775);
  ok('22.3033,103.775', 22.3033, 103.775);
  ok('22.3033 103.775', 22.3033, 103.775);
  ok('22.3033; 103.775', 22.3033, 103.775);
  ok('  21.0285 ,  105.8542 ', 21.0285, 105.8542);
  ok('22,3033; 103,775', 22.3033, 103.775); // dấu phẩy thập phân
  ok('22,3033 103,775', 22.3033, 103.775);
  ok('22,3033, 103,775', 22.3033, 103.775);
  ok('22, 103', 22, 103);
});

test('số âm = Nam / Tây', () => {
  ok('-33.8688, 151.2093', -33.8688, 151.2093);
  ok('40.7128, -74.006', 40.7128, -74.006);
  ok('−33.8688, −70.6', -33.8688, -70.6); // dấu trừ Unicode
});

test('thập phân có chữ hướng, thứ tự tự do', () => {
  ok('22.3033N 103.775E', 22.3033, 103.775);
  ok('N22.3033 E103.775', 22.3033, 103.775);
  ok('22.3033 N, 103.775 E', 22.3033, 103.775);
  ok('103.775E, 22.3033N', 22.3033, 103.775);
  ok('E 103.775, N 22.3033', 22.3033, 103.775);
  ok('33.8688S 151.2093E', -33.8688, 151.2093);
  ok('40.7128n 74.006w', 40.7128, -74.006);
});

test('độ-phút-giây: Fansipan 22°18′11″N 103°46′31″E', () => {
  const lat = 22 + 18 / 60 + 11 / 3600;
  const lng = 103 + 46 / 60 + 31 / 3600;
  ok(`22°18'11"N 103°46'31"E`, lat, lng);
  ok('22°18′11″N 103°46′31″E', lat, lng);
  ok('22°18′11″N, 103°46′31″E', lat, lng);
  ok('22 18 11 N 103 46 31 E', lat, lng);
  ok('N22°18′11″ E103°46′31″', lat, lng);
  ok(`103°46'31"E 22°18'11"N`, lat, lng);
  ok('22º18’11”N 103º46’31”E', lat, lng); // ký tự bàn phím điện thoại
  ok(`22°18'11" 103°46'31"`, lat, lng); // không chữ: vĩ trước
  ok('22 18 11 103 46 31', lat, lng);
});

test('độ-phút-giây: bán cầu Nam/Tây và dạng ít thành phần', () => {
  ok(`33°52'7"S 151°12'33"E`, -(33 + 52 / 60 + 7 / 3600), 151 + 12 / 60 + 33 / 3600);
  ok(`40°42'46"N 74°0'22"W`, 40 + 42 / 60 + 46 / 3600, -(74 + 22 / 3600));
  ok(`22°18.5'N 103°46.5'E`, 22 + 18.5 / 60, 103 + 46.5 / 60); // độ-phút thập phân
  ok('22°N 103°E', 22, 103);
  ok(`-22°18'0" 103°0'0"`, -(22 + 18 / 60), 103);
});

test('giới hạn phạm vi: biên hợp lệ', () => {
  ok('0, 0', 0, 0);
  ok('85, 180', 85, 180);
  ok('-85, -180', -85, -180);
  ok('0, 179.9999', 0, 179.9999);
});

test('lỗi phạm vi báo rõ', () => {
  loi('91, 100', /Vĩ độ/);
  loi('86, 100', /ngoài phạm vi bản đồ/); // quá giới hạn Web Mercator
  loi('22, 181', /Kinh độ/);
  loi('22, -181', /Kinh độ/);
  loi('120, 22', /kinh độ trước/); // nhập ngược thứ tự
  loi('95N 100E', /Vĩ độ/);
  loi('22N 200E', /Kinh độ/);
});

test('lỗi phút/giây, chữ hướng, định dạng sai', () => {
  loi(`22°60'0"N 103°0'0"E`, /phút phải nhỏ hơn 60/);
  loi(`22°10'60"N 103°0'0"E`, /giây phải nhỏ hơn 60/);
  loi('22.5°18\' 103°0\'', /phần thập phân/);
  loi('22N 103N', /N hoặc S.*E hoặc W/);
  loi('22E 103W', /N hoặc S.*E hoặc W/);
  loi('22N 103', /chữ hướng/);
  loi('-22N 103E', /dấu trừ/);
  loi('22.3033', /hai giá trị/); // chỉ một số
  loi('22, 103, 5', /hai giá trị/);
  loi('1 2 3', /hai giá trị|vĩ độ rồi kinh độ/);
  loi('22.3.3, 103', /không đọc được|Vĩ độ/);
  loi('1 2 3 4 5 6 7 8', /hai giá trị|vĩ độ rồi kinh độ/);
});

test('không phải tọa độ → để tìm theo tên', () => {
  for (const s of ['', '   ', 'Đà Lạt', 'da lat', 'Hà Nội', 'Quốc lộ 6', '123 Nguyễn Trãi', 'Sa Pa 2', 'Fansipan', 'K2'])
    assert.equal(phanTichToaDo(s).kieu, 'khong-phai', s);
});

test('dinhDangToaDo', () => {
  assert.equal(dinhDangToaDo(22.30306, 103.77528), '22.3031°N 103.7753°E'); // mẫu người dùng đã duyệt: 4 chữ số thập phân
  assert.equal(dinhDangToaDo(-33.8688, -70.6), '33.8688°S 70.6000°W');
  // Số 0 (kể cả -0 và giá trị âm làm tròn về 0) không mang chữ hướng S/W
  assert.equal(dinhDangToaDo(0, 0), '0.0000°N 0.0000°E');
  assert.equal(dinhDangToaDo(-0, -0), '0.0000°N 0.0000°E');
  assert.equal(dinhDangToaDo(-0.00001, -0.00004), '0.0000°N 0.0000°E');
  assert.equal(dinhDangToaDo(-0.0001, -0.0001), '0.0001°S 0.0001°W');
});

test('chuỗi hỏng không được đọc thành số sai (vòng 1 – kiểm token chặt)', () => {
  loi('.5, .5', /0\.5/); // không được hiểu là 5, 5
  loi('22..3, 103', /không đọc được/); // không được hiểu là 22.05
  loi('22.3.5, 103', /không đọc được/);
  loi(' ,22, 103'); // nửa đầu rỗng/hỏng
  loi(', 103', /thiếu|không đọc được/);
  loi('22, ', /hai giá trị|thiếu|không đọc được|một dấu phẩy/);
  loi('22.5, 103.', /không đọc được/);
  loi('22,, 103', /hai giá trị|không đọc được/);
  loi('22 -, 103', /không đọc được/);
});

test('ký hiệu độ-phút-giây sai thứ tự hoặc thừa bị từ chối', () => {
  loi(`22'18°11"N 103°46'31"E`, /thứ tự/);
  loi(`22"18'11°N 103°46'31"E`, /thứ tự/);
  loi(`22°°18'11"N 103°46'31"E`, /thứ tự|không đọc được/);
  loi(`22°18'11"'N 103°46'31"E`, /thứ tự|không đọc được/);
  loi(`22°18'11"5N 103°46'31"E`, /không đọc được|thứ tự/);
  ok(`22°18'11"N 103°46'31"E`, 22 + 18 / 60 + 11 / 3600, 103 + 46 / 60 + 31 / 3600); // đúng vẫn nhận
});

test('"10,5" một số có dấu phẩy thập phân: không tự hiểu là hai giá trị', () => {
  loi('10,5', /một dấu phẩy.*không rõ|vĩ độ và kinh độ/);
  loi('22,103', /một dấu phẩy/);
  ok('10, 5', 10, 5); // có khoảng trắng sau dấu phẩy → rõ ràng là hai giá trị
  ok('10.5,5', 10.5, 5); // có dấu chấm thập phân → dấu phẩy là phân cách
  ok('10;5', 10, 5);
});

test('thông báo dễ hiểu cho chữ hướng trộn kiểu và ký hiệu khoa học', () => {
  loi('N22 103E', /cùng một kiểu/);
  loi('22N E103', /cùng một kiểu/);
  loi('1e3, 5', /khoa học/);
  loi('1E-3, 5', /khoa học/);
  loi('22.3e1 103', /khoa học/);
  ok('N 22.3033, E 103.775', 22.3033, 103.775);
  ok('22.3033 N, 103.775 E', 22.3033, 103.775);
});

test('vòng 2: dấu "-" nối hai số không được đọc thầm lặng thành kinh độ Tây', () => {
  for (const x of ['22.3031-103.7753', '22.3-103.7', '22-103', '22.3 - 103.7', '22.3- 103.7', '22°18\'11"-103°46\'31"', '- 22.3, 103'])
    loi(x, /Dấu "-" chỉ dùng/);
  loi('22.3031 -'); // dấu trừ cụt: vẫn là lỗi
  loi('22.3031-103.7753', /Dấu "-" chỉ dùng/);
  ok('22.3031, -103.7753', 22.3031, -103.7753); // dấu trừ hợp lệ sau dấu tách
  ok('22.3031 -103.7753', 22.3031, -103.7753);
  ok('-22.3031 -103.7753', -22.3031, -103.7753);
  ok('-22.3031,-103.7753', -22.3031, -103.7753);
});

test('vòng 2: lẫn dấu phẩy thập phân với dấu tách báo đúng lỗi (không phải "phút phải nhỏ hơn 60")', () => {
  for (const x of ['22,3 103', '22 103,5', '22,30 103.7', '22,3 103.7', '22 ,3 103', '22 ,3 103.5', '22 ,30 103.7'])
    loi(x, /dấu thập phân.*dấu tách|không rõ/);
  const r = phanTichToaDo('22,3 103');
  assert.ok(r.kieu === 'loi' && !/phút|giây/.test(r.thongBao));
  ok('22,3033 103,775', 22.3033, 103.775); // hai dấu phẩy thập phân tách bằng khoảng trắng: vẫn rõ ràng
  ok('22.3, 103.7', 22.3, 103.7);
  ok('22 ,103', 22, 103);
});

test('vòng 2: số trong thông báo lỗi dùng dấu chấm thập phân', () => {
  const a = phanTichToaDo('86.5, 100');
  assert.ok(a.kieu === 'loi' && a.thongBao.includes('86.5°') && a.thongBao.includes('85.05°') && !/\d,\d/.test(a.thongBao));
  const b = phanTichToaDo('22.5, 200.25');
  assert.ok(b.kieu === 'loi' && b.thongBao.includes('200.25°') && !/\d,\d/.test(b.thongBao));
});
