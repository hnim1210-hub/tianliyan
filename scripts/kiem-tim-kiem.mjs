// Kiểm hành vi ô tìm kiếm trên trình duyệt (P4 – vòng 1): ghi nguồn sau tìm 1 kết quả, huỷ bằng Esc / chạm bản đồ,
// không để số cũ ở lại khi tìm mới, nút đóng ô cao độ. Nominatim được giả bằng route (không gọi mạng ngoài).
// Chạy: npm run build && node scripts/kiem-tim-kiem.mjs
import { GOC, batMayChu, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
let loi = 0;
const kiem = (ten, dat, chiTiet = '') => {
  if (!dat) loi++;
  console.log(dat ? 'ĐẠT' : 'LỖI', ten, chiTiet);
};
const DA_LAT = { lat: '11.9402416', lon: '108.4375758', type: 'city', display_name: 'Đà Lạt, Lâm Đồng, Việt Nam', boundingbox: ['11.78', '12.10', '108.27', '108.59'] };
let che = 'mot'; // mot | hai | cham | loi
p.route('https://nominatim.openstreetmap.org/**', async (rt) => {
  if (che === 'loi') return rt.abort('failed');
  if (che === 'cham') await new Promise((r) => setTimeout(r, 2500));
  const kq = che === 'hai' ? [DA_LAT, { ...DA_LAT, lat: '11.9', display_name: 'Thành phố Đà Lạt' }] : [DA_LAT];
  rt.fulfill({ contentType: 'application/json', body: JSON.stringify(kq) });
});
await p.goto(GOC + '#9/16/106/0/0');
await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
const o = p.locator('.tk-o');
const tam = () => p.evaluate(() => window.__tianliyan.map.getCenter().lat);
const gui = async (q) => { await o.fill(q); await o.press('Enter'); };

// 1. Một kết quả: tự bay tới + ghi nguồn hiện
che = 'mot';
await gui('da lat');
await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 30_000 });
kiem('ghi nguồn hiện sau tìm tên chỉ 1 kết quả', await p.locator('.tk-nguon').isVisible());
kiem('ô cao độ có nhãn "Cao độ" và nút đóng', /Cao độ/.test(await p.locator('.tk-nhan').innerText()) && (await p.locator('.tk-dong').isVisible()));
kiem('dấu điểm đang hiện', await p.locator('.tk-dau').isVisible());

// 2. Tìm theo tọa độ → ghi nguồn tắt; số cũ không ở lại khi tìm tên mới/ lỗi
await gui('22.3031, 103.7753');
kiem('tìm tọa độ: ghi nguồn tắt', !(await p.locator('.tk-nguon').isVisible()));
await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng === '103.7753', null, { timeout: 30_000 });
che = 'loi';
await gui('xyz');
await p.waitForSelector('.tk-tin.chu-loi', { timeout: 15_000 });
kiem('tìm tên lỗi: số cũ + dấu cũ bị xoá', !(await p.locator('.tk-cao-do').isVisible()) && !(await p.locator('.tk-dau').isVisible()));
che = 'hai';
await gui('da lat');
await p.waitForSelector('.tk-muc', { timeout: 15_000 });
kiem('danh sách nhiều kết quả: không có số cũ', !(await p.locator('.tk-cao-do').isVisible()));
kiem('danh sách nhiều kết quả: ghi nguồn hiện', await p.locator('.tk-nguon').isVisible());

// 3. Đóng ô cao độ rồi rê chuột không tự mở lại
await gui('21.0285, 105.8542');
await p.waitForFunction(() => document.querySelector('.tk-cao-do')?.dataset.lng, null, { timeout: 30_000 });
await p.locator('.tk-dong').click();
kiem('nút đóng ẩn ô cao độ và dấu', !(await p.locator('.tk-cao-do').isVisible()) && !(await p.locator('.tk-dau').isVisible()));
await p.mouse.move(700, 450); await p.mouse.move(710, 460);
await p.waitForTimeout(1500);
kiem('đã đóng: rê chuột không tự mở lại', !(await p.locator('.tk-cao-do').isVisible()));

// 4. Esc huỷ yêu cầu chậm: kết quả về muộn không kéo bản đồ
await p.evaluate(() => window.__tianliyan.map.jumpTo({ center: [106, 16], zoom: 9 }));
const lat0 = await tam();
che = 'cham';
await gui('da lat');
await p.waitForSelector('.tk-tin');
await o.press('Escape');
await p.waitForTimeout(4500);
kiem('Esc huỷ: bản đồ không bị kéo khi kết quả về muộn', Math.abs((await tam()) - lat0) < 0.01, `lat ${lat0} → ${await tam()}`);
kiem('Esc huỷ: không bật lại thông báo/danh sách', !(await p.locator('.tk-tin').isVisible()) && !(await p.locator('.tk-muc').count()));

// 5. Chạm bản đồ huỷ yêu cầu chậm
che = 'cham';
await gui('da lat');
await p.waitForSelector('.tk-tin');
await p.mouse.click(900, 600);
await p.waitForTimeout(4500);
const c2 = await tam();
kiem('chạm bản đồ huỷ: bản đồ không bị kéo tới Đà Lạt', Math.abs(c2 - 11.94) > 1, `lat ${c2}`);
kiem('chạm bản đồ huỷ: không bật lại thông báo', !(await p.locator('.tk-tin').isVisible()));

await p.screenshot({ path: 'docs/anh/o-cao-do-nut-dong.png' });
await b.close();
console.log('TONG LOI', loi);
tat();
process.exit(loi ? 1 : 0);
