import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { KetQuaDoc, NguonDoc } from './doc-moi-nhat.ts';

// Phần thuần của ô cao độ (doc-moi-nhat.ts), không cần trình duyệt.
const ok = (caoDo: number): KetQuaDoc => ({ kieu: 'ok', kq: { caoDo, lng: 0, lat: 0, z: 12 } });
const nap = () => import('./doc-moi-nhat.ts');
const tick = () => new Promise((r) => setTimeout(r, 0));

test('dinhDangSoCaoDo: số kiểu Việt Nam', async () => {
  const { dinhDangSoCaoDo } = await nap();
  assert.equal(dinhDangSoCaoDo(3103.6), '3\u202f104 m'); // số mét nguyên, khoảng trắng hẹp ngăn nghìn
  assert.equal(dinhDangSoCaoDo(3106.8), '3\u202f107 m');
  assert.equal(dinhDangSoCaoDo(17.8), '18 m');
  assert.equal(dinhDangSoCaoDo(-5), '-5 m');
  assert.equal(dinhDangSoCaoDo(1234567.2), '1\u202f234\u202f567 m');
});

test('chuKhongCoSo: phân biệt lỗi tải / không có dữ liệu / ngoài phạm vi', async () => {
  const { chuKhongCoSo } = await nap();
  const a = chuKhongCoSo('loi-tai');
  const b = chuKhongCoSo('khong-co-du-lieu');
  const c = chuKhongCoSo('ngoai-pham-vi');
  assert.match(a, /tải|mạng/);
  assert.match(b, /Không có dữ liệu/);
  assert.match(c, /ngoài phạm vi/);
  assert.equal(new Set([a, b, c]).size, 3);
});

test('rê nhanh: kết quả xong luôn được hiện (không để trống), chỉ đọc tiếp điểm cuối', async () => {
  const { taoBoDocMoiNhat } = await nap();
  const hien: number[] = [];
  const cho: (() => void)[] = [];
  const goi: number[] = [];
  const doc = (lng: number) => {
    goi.push(lng);
    return new Promise<KetQuaDoc>((r) => cho.push(() => r(ok(lng))));
  };
  const dat = taoBoDocMoiNhat(doc, (k) => hien.push(k.kieu === 'ok' ? k.kq.caoDo : -1));
  const p1 = dat(1, 0, 'con-tro');
  void dat(2, 0, 'con-tro');
  void dat(3, 0, 'con-tro');
  cho.shift()!(); // điểm 1 về: HIỆN ngay (rê liên tục vẫn có số)
  await tick();
  assert.deepEqual(hien, [1]);
  cho.shift()!(); // chỉ đọc tiếp điểm cuối (3); điểm 2 bị bỏ
  await p1;
  assert.deepEqual(hien, [1, 3]);
  assert.deepEqual(goi, [1, 3]);
});

test('điểm đã chọn không bị rê chuột chen ngang khi đang chờ đọc', async () => {
  const { taoBoDocMoiNhat } = await nap();
  const hien: [number, NguonDoc][] = [];
  const cho: (() => void)[] = [];
  const doc = (lng: number) => new Promise<KetQuaDoc>((r) => cho.push(() => r(ok(lng))));
  const dat = taoBoDocMoiNhat(doc, (k, _lng, _lat, nguon) => hien.push([k.kieu === 'ok' ? k.kq.caoDo : -1, nguon]));
  const p = dat(1, 0, 'con-tro'); // đang đọc
  void dat(2, 0, 'diem-chon'); // chờ
  void dat(3, 0, 'con-tro'); // bị bỏ: không được thay điểm đã chọn
  cho.shift()!();
  await tick();
  cho.shift()!();
  await p;
  assert.deepEqual(hien, [[1, 'con-tro'], [2, 'diem-chon']]);
});

test('lỗi đọc → hiện "lỗi tải", không treo', async () => {
  const { taoBoDocMoiNhat } = await nap();
  const hien: string[] = [];
  const dat = taoBoDocMoiNhat(
    async () => {
      throw new Error('mạng');
    },
    (k) => hien.push(k.kieu),
  );
  await dat(1, 1, 'diem-chon');
  await dat(2, 2, 'diem-chon');
  assert.deepEqual(hien, ['loi-tai', 'loi-tai']);
});

test('một lần đọc treo quá hạn → hiện lỗi tải và lần đọc sau vẫn chạy', async () => {
  const { taoBoDocMoiNhat } = await nap();
  const hien: string[] = [];
  let lan = 0;
  const doc = (): Promise<KetQuaDoc> => (++lan === 1 ? new Promise(() => {}) : Promise.resolve(ok(7)));
  const dat = taoBoDocMoiNhat(doc, (k) => hien.push(k.kieu), 20);
  await dat(1, 1, 'con-tro'); // treo → quá hạn
  await dat(2, 2, 'diem-chon');
  assert.deepEqual(hien, ['loi-tai', 'ok']);
});
