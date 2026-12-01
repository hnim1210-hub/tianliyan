// Kiểm UX vòng 2: nhãn trợ năng tiếng Việt, vòng focus chỉ khi dùng bàn phím, thứ tự Tab, hành vi ghi nguồn thống nhất,
// "Copernicus GLO-30" không bị ngắt dòng, gợi ý "Chỉ dùng ở 3D" hiện ở 2D.
// Chạy: npm run build && node scripts/kiem-ban-phim-ghi-nguon.mjs
import { GOC, batMayChu, moTrinhDuyet } from './chung.mjs';

const tat = await batMayChu();
const b = await moTrinhDuyet();
let loi = 0;
const kiem = (ten, dat) => { console.log(`${dat ? 'ĐẠT' : 'LỖI'} ${ten}`); if (!dat) loi++; };
const mo = async (w, h, hash = '#12/22.3/103.77/0/45') => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(GOC + hash);
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  return p;
};
const ghiNguonMo = (p) => p.evaluate(() => document.querySelector('.maplibregl-ctrl-attrib').classList.contains('maplibregl-compact-show'));
const keo = async (p, w, h) => { // kéo bản đồ bằng chuột (MapLibre tự gọn ghi nguồn khi có sự kiện drag)
  await p.mouse.move(w / 2, h / 2); await p.mouse.down(); await p.mouse.move(w / 2 + 120, h / 2 + 60, { steps: 8 }); await p.mouse.up();
  await p.waitForTimeout(500);
};

// 1. Nhãn trợ năng của nút MapLibre: tiếng Việt, không còn tiếng Anh.
{
  const p = await mo(1280, 800);
  const nhan = await p.evaluate(() => [...document.querySelectorAll('.maplibregl-ctrl [aria-label], .maplibregl-ctrl [title], .maplibregl-canvas[aria-label]')]
    .flatMap((e) => [e.getAttribute('aria-label'), e.getAttribute('title')]).filter(Boolean));
  const tiengAnh = nhan.filter((x) => /zoom|toggle|attribution|drag|rotate|feedback|\bmap\b/i.test(x));
  kiem(`nhãn MapLibre tiếng Việt (${[...new Set(nhan)].join(' | ')}); còn tiếng Anh: [${tiengAnh}]`, nhan.length > 0 && tiengAnh.length === 0);

  // 2. Vòng focus: bấm chuột/chạm → không có vòng; dùng Tab → có vòng.
  const vong = (sel) => p.evaluate((s) => { const cs = getComputedStyle(document.querySelector(s)); return cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px'); }, sel);
  const ketQua = {};
  for (const sel of ['[data-id=lop]', '.maplibregl-ctrl-zoom-in', '.maplibregl-ctrl-attrib-button', '[data-id=chi-bac]']) {
    await p.click(sel); await p.waitForTimeout(200);
    ketQua[sel] = await vong(sel);
    if (sel === '[data-id=lop]') await p.click(sel); // đóng lại bảng lớp
    if (sel === '.maplibregl-ctrl-attrib-button') await p.click(sel);
  }
  kiem(`bấm chuột/chạm: không hiện vòng focus ${JSON.stringify(ketQua)}`, Object.values(ketQua).every((x) => !x));
  await p.close();
}
// Trang MỚI cho phần bàn phím: các lần bấm chuột ở trên đã dời "điểm bắt đầu Tab" của trình duyệt tới nút "i".
{
  const p = await mo(1280, 800);
  const vong = (sel) => p.evaluate((s) => { const cs = getComputedStyle(document.querySelector(s)); return cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px'); }, sel);
  // Tab đầu tiên vào ô tìm kiếm (P4), rồi nút Tìm, rồi 2D: Tab tới khi gặp nút có data-id.
  for (let i = 0; i < 3; i++) await p.keyboard.press('Tab');
  const sel0 = await p.evaluate(() => (document.activeElement.dataset.id ? `[data-id="${document.activeElement.dataset.id}"]` : null));
  kiem(`dùng bàn phím (Tab): có vòng focus trên ${sel0}`, !!sel0 && (await vong(sel0)));

  // 3. Thứ tự Tab: công cụ trước, rồi bản đồ, nút bản đồ, ghi nguồn; không rơi vào BODY trước khi đi hết vòng.
  await p.reload();
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  const ds = [];
  for (let i = 0; i < 30; i++) {
    await p.keyboard.press('Tab');
    const t = await p.evaluate(() => { const e = document.activeElement; return e === document.body ? 'BODY' : (e.dataset.id || e.className.toString().split(' ')[0] || e.tagName); });
    if (t === 'BODY') break;
    ds.push(t);
  }
  console.log('  thứ tự Tab:', ds.join(' → '));
  const vt = (x) => ds.findIndex((t) => t.includes(x));
  kiem('thứ tự Tab: ô tìm kiếm → 2D/3D → nút Lớp → phóng đại → giao diện → bản đồ → phóng to/thu nhỏ → chỉ Bắc → ghi nguồn; BODY chỉ sau phần tử cuối',
    vt('o-nhap') === 0 && vt('o-nhap') < vt('2d') && vt('2d') < vt('lop') && vt('lop') < vt('phong-dai') && vt('phong-dai') < vt('giao-dien') &&
    vt('giao-dien') < vt('maplibregl-canvas') && vt('maplibregl-canvas') < vt('maplibregl-ctrl-zoom-in') &&
    vt('maplibregl-ctrl-zoom-in') < vt('chi-bac') && vt('chi-bac') < vt('maplibregl-ctrl-attrib-button'));
  await p.close();
}

// 4. Ghi nguồn: một hành vi. Màn rộng mở sẵn, màn hẹp gọn; giữ nguyên 10 s và khi kéo bản đồ; chỉ đổi khi bấm "i".
for (const [w, h, moSan] of [[1280, 800, true], [800, 1280, false], [375, 700, false]]) {
  const p = await mo(w, h);
  const mau = [];
  for (let i = 0; i < 10; i++) { mau.push(await ghiNguonMo(p)); await p.waitForTimeout(1000); }
  kiem(`${w}x${h}: ghi nguồn ${moSan ? 'mở' : 'gọn'} suốt 10 s đầu [${mau.map((x) => (x ? 'M' : 'G')).join('')}]`, mau.every((x) => x === moSan));
  await keo(p, w, h);
  kiem(`${w}x${h}: kéo bản đồ không tự đổi ghi nguồn`, (await ghiNguonMo(p)) === moSan);
  await p.click('.maplibregl-ctrl-attrib-button'); await p.waitForTimeout(300);
  kiem(`${w}x${h}: bấm "i" → ${moSan ? 'gọn' : 'mở'}`, (await ghiNguonMo(p)) === !moSan);
  await keo(p, w, h); await p.waitForTimeout(1500);
  kiem(`${w}x${h}: sau khi bấm, kéo bản đồ vẫn giữ trạng thái người dùng chọn`, (await ghiNguonMo(p)) === !moSan);
  // 5. Màn hẹp, ghi nguồn mở: "Copernicus GLO-30" nằm trọn một dòng.
  if (!moSan) {
    const soDong = await p.evaluate(() => {
      // "Copernicus" và "GLO-30" có thể nằm ở hai nút chữ khác nhau (cụm không ngắt): đo dải từ chữ này tới chữ kia.
      const ds = [];
      const w = document.createTreeWalker(document.querySelector('.maplibregl-ctrl-attrib-inner'), NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) ds.push(n);
      const dau = ds.find((n) => n.data.includes('Copernicus') && !n.data.includes('WorldDEM'));
      const cuoi = ds.find((n) => n.data.includes('GLO-30'));
      if (!dau || !cuoi) return -1;
      const r = document.createRange();
      r.setStart(dau, dau.data.indexOf('Copernicus'));
      r.setEnd(cuoi, cuoi.data.indexOf('GLO-30') + 'GLO-30'.length);
      return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
    });
    kiem(`${w}x${h}: "Copernicus GLO-30" trên ${soDong} dòng`, soDong === 1);
  }
  await p.close();
}

// 7. Màn hẹp, ghi nguồn mở: không có "|" hiện ra; mỗi "·" cùng dòng với chữ ngay trước và ngay sau nó.
{
  const p = await mo(375, 700);
  await p.waitForTimeout(1500);
  await p.click('.maplibregl-ctrl-attrib-button'); await p.waitForTimeout(400);
  const kq = await p.evaluate(() => {
    const trong = document.querySelector('.maplibregl-ctrl-attrib-inner');
    const vachHien = [...trong.querySelectorAll('.ngan-nguon')].filter((e) => e.getBoundingClientRect().height > 0).length
      + (trong.textContent.match(/\|/g)?.length ?? 0) - trong.querySelectorAll('.ngan-nguon').length;
    // Gom từng ký tự nhìn thấy theo thứ tự, kèm toạ độ dòng.
    const kt = [];
    const w = document.createTreeWalker(trong, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.parentElement.closest('.ngan-nguon')) continue;
      for (let i = 0; i < n.data.length; i++) {
        if (/\s/.test(n.data[i])) continue;
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const h = r.getClientRects()[0];
        if (h) kt.push([n.data[i], Math.round(h.top)]);
      }
    }
    const traoTroi = kt.filter(([c], i) => c === '·' && (kt[i - 1]?.[1] !== kt[i][1] || kt[i + 1]?.[1] !== kt[i][1])).length;
    return { vachHien, traoTroi, soCham: kt.filter(([c]) => c === '·').length };
  });
  kiem(`375 px ghi nguồn mở: "|" hiện = ${kq.vachHien}, "·" trơ trọi đầu/cuối dòng = ${kq.traoTroi} (tổng "·" = ${kq.soCham})`, kq.vachHien === 0 && kq.traoTroi === 0 && kq.soCham > 0);
  await p.close();
}

// 8. Vòng focus bàn phím trên nút trong nhóm bo góc: vẽ vào trong (inset) để khung nhóm không cắt mất.
{
  const p = await mo(1280, 800);
  for (let i = 0; i < 8 && (await p.evaluate(() => document.activeElement.dataset.id)) !== '3d'; i++) await p.keyboard.press('Tab'); // → nút 3D (trong nhóm 2D|3D)
  const kq = await p.evaluate(() => ({ id: document.activeElement.dataset.id, bong: getComputedStyle(document.activeElement).boxShadow }));
  kiem(`vòng focus nút ${kq.id} trong nhóm: ${kq.bong}`, kq.id === '3d' && kq.bong.includes('inset'));
  await p.close();
}

// 9. Ở 2D, hash luôn đủ 5 phần "…/<hướng>/0" → link chép từ 2D mở ra 2D ở máy khác.
{
  const p = await mo(1280, 800, '#12/22.3/103.77/0/45');
  await p.click('[data-id="2d"]'); await p.waitForTimeout(1500);
  await p.mouse.move(640, 400); await p.mouse.down(); await p.mouse.move(700, 450, { steps: 5 }); await p.mouse.up();
  await p.waitForTimeout(1200);
  const hash = await p.evaluate(() => location.hash);
  const p2 = await b.newPage({ viewport: { width: 1280, height: 800 } }); // máy khác: chưa nhớ gì → mặc định 3D
  await p2.goto(GOC + hash);
  await p2.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60_000 });
  const cheDo = await p2.evaluate(() => window.__tianliyan.layTrangThai().cheDo);
  kiem(`2D: hash ${hash} (đủ 5 phần, nghiêng 0) → máy khác mở ${cheDo}`, hash.split('/').length === 5 && hash.endsWith('/0') && cheDo === '2d');
  await p.close(); await p2.close();
}

// 6. Gợi ý thanh trượt: 2D hiện "Chỉ dùng ở 3D" (chữ, không cần rê chuột); 3D ẩn câu đó.
{
  const p = await mo(1280, 800);
  const goiY = () => p.evaluate(() => [...document.querySelectorAll('.goi-y > *')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent));
  await p.click('[data-id="2d"]'); await p.waitForTimeout(800);
  const g2 = await goiY();
  await p.click('[data-id="3d"]'); await p.waitForTimeout(800);
  const g3 = await goiY();
  kiem(`gợi ý thanh trượt: 2D=[${g2}] 3D=[${g3}]`, g2.length === 1 && g2[0] === 'Chỉ dùng ở 3D' && g3.length === 1 && g3[0] !== 'Chỉ dùng ở 3D');
  await p.close();
}

await b.close();
tat();
console.log(loi ? `TỔNG LỖI ${loi}` : 'TẤT CẢ ĐẠT');
process.exit(loi ? 1 : 0);
