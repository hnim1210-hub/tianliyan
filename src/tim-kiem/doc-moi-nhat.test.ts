import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { KetQuaCaoDo } from '../cao-do/doc-cao-do.ts';

// Phần thuần của ô cao độ (doc-moi-nhat.ts), không cần trình duyệt.
const kq = (caoDo: number): KetQuaCaoDo => ({ caoDo, lng: 0, lat: 0, z: 12 });

const nap = () => import('./doc-moi-nhat.ts');

test('dinhDangCaoDo: số kiểu Việt Nam, null → không có dữ liệu', async () => {
  const { dinhDangCaoDo } = await nap();
  assert.equal(dinhDangCaoDo(kq(3106.8)), '3.106,8 m');
  assert.equal(dinhDangCaoDo(kq(-5)), '-5,0 m');
  assert.equal(dinhDangCaoDo(null), 'Không có dữ liệu cao độ');
  assert.equal(dinhDangCaoDo(kq(Number.NaN)), 'Không có dữ liệu cao độ');
});

test('bộ đọc mới nhất thắng: rê nhanh chỉ hiện điểm cuối, kết quả cũ bị bỏ', async () => {
  const { taoBoDocMoiNhat } = await nap();
  const hien: number[] = [];
  const cho: (() => void)[] = [];
  const doc = (lng: number) => new Promise<KetQuaCaoDo | null>((r) => cho.push(() => r(kq(lng))));
  const dat = taoBoDocMoiNhat(doc, (k) => hien.push(k!.caoDo));
  const p1 = dat(1, 0);
  void dat(2, 0);
  void dat(3, 0);
  cho.shift()!(); // điểm 1 về, nhưng đã có điểm mới hơn → bỏ
  await new Promise((r) => setTimeout(r, 0));
  cho.shift()!(); // chỉ đọc tiếp điểm cuối (3)
  await p1;
  assert.deepEqual(hien, [3]);
});

test('bộ đọc: lỗi đọc → hiện "không có dữ liệu", không treo', async () => {
  const { taoBoDocMoiNhat } = await nap();
  const hien: (KetQuaCaoDo | null)[] = [];
  const dat = taoBoDocMoiNhat(async () => { throw new Error('mạng'); }, (k) => hien.push(k));
  await dat(1, 1);
  await dat(2, 2);
  assert.deepEqual(hien, [null, null]);
});
