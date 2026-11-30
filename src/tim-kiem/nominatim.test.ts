import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chuyenKetQua, KHOANG_CACH_TOI_THIEU_MS, LoiTimKiem, taoTimTheoTen, taoUrlTimKiem } from './nominatim.ts';

const DA_LAT = [
  {
    lat: '11.9402416', lon: '108.4375758', type: 'city', name: 'Đà Lạt',
    display_name: 'Đà Lạt, Tỉnh Lâm Đồng, Việt Nam',
    boundingbox: ['11.7802416', '12.1002416', '108.2775758', '108.5975758'],
  },
];
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });

test('URL: mã hoá tiếng Việt, giới hạn kết quả, ngôn ngữ vi', () => {
  const u = new URL(taoUrlTimKiem('Đà Lạt & hồ'));
  assert.equal(u.searchParams.get('q'), 'Đà Lạt & hồ');
  assert.equal(u.searchParams.get('accept-language'), 'vi');
  assert.equal(u.searchParams.get('limit'), '8');
});

test('chuyenKetQua: đổi thứ tự khung bao, bỏ mục hỏng', () => {
  const r = chuyenKetQua([...DA_LAT, { lat: 'x', lon: '1' }, null, { lat: '95', lon: '1' }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].ten, 'Đà Lạt, Tỉnh Lâm Đồng, Việt Nam');
  assert.deepEqual(r[0].khungBao, [108.2775758, 11.7802416, 108.5975758, 12.1002416]);
  assert.throws(() => chuyenKetQua({}), LoiTimKiem);
});

test('tìm "da lat" (không dấu) và "Đà Lạt" gọi đúng, trả kết quả', async () => {
  const goi: string[] = [];
  const tim = taoTimTheoTen({
    fetchFn: async (u) => (goi.push(String(u)), json(DA_LAT)),
    now: () => 0,
    ngu: async () => {},
  });
  for (const q of ['da lat', 'Đà Lạt']) {
    const r = await tim(q);
    assert.equal(r[0].lat, 11.9402416);
  }
  assert.equal(goi.length, 2);
  assert.equal(new URL(goi[0]).searchParams.get('q'), 'da lat');
});

test('giới hạn tốc độ: các lần gọi liên tiếp cách nhau ≥ 1,1 giây (kể cả gọi đồng thời)', async () => {
  let t = 0;
  const mocGoi: number[] = [];
  const tim = taoTimTheoTen({
    fetchFn: async () => (mocGoi.push(t), json(DA_LAT)),
    now: () => t,
    ngu: async (ms) => void (t += ms),
  });
  await Promise.all([tim('a'), tim('b'), tim('c')]);
  assert.equal(mocGoi.length, 3);
  for (let i = 1; i < mocGoi.length; i++) assert.ok(mocGoi[i] - mocGoi[i - 1] >= KHOANG_CACH_TOI_THIEU_MS);
});

test('lỗi mạng / 429 / 500 / JSON hỏng báo rõ, không làm tắc hàng', async () => {
  const kich: (() => Response | Promise<Response>)[] = [
    () => { throw new TypeError('Failed to fetch'); },
    () => json({}, 429),
    () => json({}, 503),
    () => new Response('<html>', { status: 200 }),
    () => json(DA_LAT),
  ];
  let i = 0;
  const tim = taoTimTheoTen({ fetchFn: async () => kich[i++](), now: () => 0, ngu: async () => {} });
  const ma: string[] = [];
  for (let k = 0; k < 4; k++) {
    try { await tim('x'); } catch (e) { ma.push((e as LoiTimKiem).ma); }
  }
  assert.deepEqual(ma, ['mang', 'qua-nhieu', 'may-chu', 'du-lieu']);
  assert.equal((await tim('x')).length, 1);
});

test('huỷ giữa chừng: AbortError, không gọi mạng nếu đã huỷ khi đang chờ', async () => {
  let goi = 0;
  const tim = taoTimTheoTen({ fetchFn: async () => (goi++, json(DA_LAT)), now: () => 0, ngu: async () => {} });
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(tim('x', ac.signal), { name: 'AbortError' });
  assert.equal(goi, 0);
});
