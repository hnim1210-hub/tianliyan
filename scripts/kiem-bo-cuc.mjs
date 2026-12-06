// Kiểm bố cục (B9, P2). Ma trận: 8 khung nhìn (375–1280 px, dọc + ngang) × sáng/tối × 2D/3D × ghi nguồn đóng/mở.
// Mỗi ô ma trận phải: 0 chồng lấn giữa các khối giao diện, 0 khối ra ngoài màn, 0 tràn ngang,
// 0 phần tử bấm được nhỏ hơn 44 × 44 px, 0 link ghi nguồn chồng vùng bấm, 0 nút lẻ một mình một dòng trong nhóm, chữ tương phản ≥ 4,5; nút "Công cụ" chỉ ở màn nhỏ; và đổi 2D ↔ 3D không làm nút trên thanh công cụ xê dịch.
// Khe P4 (#khe-tim-kiem, #khe-cao-do) đang rỗng thì được lấp nội dung giả cỡ tối đa để kiểm trường hợp xấu nhất;
// thông báo (#thong-bao) được bật với câu dài. Q2: bảng mặt cắt (có kết quả) và chú giải độ dốc cùng mở. Q3: thẻ Hồ sơ mở.
// Chạy: npm run build && node scripts/kiem-bo-cuc.mjs
import { GOC, batMayChu, moTrinhDuyet } from './chung.mjs';

const KHUNG = [[375, 700], [667, 375], [641, 800], [800, 1280], [920, 1280], [1024, 768], [1100, 800], [1280, 800]];
const THONG_BAO = 'Ảnh Esri lỗi hoặc hết hạn mức – đã tự chuyển sang ảnh EOX.';

const tat = await batMayChu();
let loiTongCa = 0;
let soOCa = 0;

/**
 * Kiểm một khung nhìn trong một trình duyệt RIÊNG (Chromium phần mềm trên máy chủ không GPU đôi khi sập trang khi chạy lâu:
 * "Target page closed"). Sập thì chạy lại khung đó từ đầu (tối đa 3 lần); chỉ cộng kết quả của lần chạy trọn vẹn.
 */
async function kiemKhung(w, h) {
  let loiTong = 0;
  let soO = 0;
  const b = await moTrinhDuyet();
  try {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(GOC + '#12.5/22.3031/103.7753/0/45');
  await p.waitForFunction(() => window.__tianliyan?.map.loaded(), null, { timeout: 60000 });
  await p.evaluate(() => window.__tianliyan.datTrangThai({ veTinh: true }));
  await p.waitForTimeout(1500);
  // Màn nhỏ có nút "Công cụ": kiểm cả lúc thu gọn và lúc mở.
  const coNutGon = await p.isVisible('[data-id=cong-cu]');
  // Nút "Công cụ" có ở màn nhỏ (rộng ≤ 640 hoặc cao ≤ 500 px) và tablet < 1080 px (Q3, người dùng duyệt 06/12/2026: nhóm Mặt cắt,
  // Lô đất, Hồ sơ gom sau "Công cụ ▾" để thanh vẫn một dòng); ≥ 1080 px không có.
  if (coNutGon !== (w < 1080 || h <= 500)) {
    loiTong++;
    console.log(`${w}x${h}: LỖI nút "Công cụ" ${coNutGon ? 'hiện ở màn ≥ 1080 px' : 'không hiện ở màn < 1080 px'}`);
  }
  await p.evaluate(() => {
    const kt = document.getElementById('khe-tim-kiem');
    if (!kt.children.length)
      kt.innerHTML = '<input class="o-nhap" placeholder="Tìm địa điểm hoặc tọa độ (giả lập P4)">' +
        '<div class="the"><button class="nut" style="width:100%">Đà Lạt, Lâm Đồng, Việt Nam</button></div>';
    const kc = document.getElementById('khe-cao-do');
    if (!kc.children.length) kc.innerHTML = '<div class="the">3.109,5 m · 22.30310° B, 103.77530° Đ</div>';
    // Q1: bật la bàn, thẻ đọc số mở chi tiết (trường hợp cao nhất).
    window.__tianliyan.laBan?.bat();
    const ct = document.querySelector('[data-id=la-ban-chi-tiet]');
    if (ct?.getAttribute('aria-expanded') === 'false') ct.click();
  });
  // Q2: bảng mặt cắt có kết quả đầy đủ (trường hợp cao nhất) + chú giải độ dốc cùng mở.
  await p.evaluate(() => {
    const t = window.__tianliyan;
    t.datTrangThai({ congCuCham: 'mat-cat', diaThe: 'do-doc' });
    for (const ll of [[103.765, 22.297], [103.785, 22.305]]) {
      const point = t.map.project(ll);
      t.map.fire('click', { lngLat: t.map.unproject(point), point, originalEvent: new MouseEvent('click') });
    }
  });
  // Có kết quả (nút Gọn/Mở hiện). Màn chật thì bộ giữ vùng trống tự thu gọn bảng cho A, B lộ – bấm "Mở" như người dùng (bảng người
  // dùng tự mở không bị tự thu lại) để kiểm bố cục của bảng mở.
  await p.waitForFunction(() => !document.querySelector('.mc-nut-gon').hidden, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  if (await p.evaluate(() => document.querySelector('.mc-chi-tiet').hidden)) {
    await p.evaluate(() => document.querySelector('.mc-nut-gon').click());
  }
  await p.waitForFunction(() => !document.querySelector('.mc-chi-tiet').hidden, null, { timeout: 60000 });

  for (const congCu of coNutGon ? ['gon', 'mo'] : ['du']) {
  for (const mau of ['sang', 'toi']) {
    await p.evaluate((m) => window.__tianliyan.datTrangThai({ cheDoMau: m }), mau);
    const viTriNut = {};
    for (const cheDo of ['2d', '3d']) {
      if (congCu === 'mo' && (await p.getAttribute('[data-id=cong-cu]', 'aria-expanded')) !== 'true') await p.click('[data-id=cong-cu]');
      await p.click(`[data-id="${cheDo}"]`);
      await p.evaluate((tb) => { const t = window.__tianliyan; t.datTrangThai({ thongBao: null }); t.datTrangThai({ thongBao: tb }); }, THONG_BAO);
      await p.waitForTimeout(700);
      viTriNut[cheDo] = await p.evaluate(() =>
        [...document.querySelectorAll('#thanh-cong-cu .nut, #thanh-cong-cu input')].map((e) => {
          const r = e.getBoundingClientRect();
          return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(',');
        }).join(' '));
      for (const ghiNguon of ['dong', 'mo']) {
        // Mở/đóng ghi nguồn bằng cách bấm thật vào nút "i" (như người dùng), nếu đang khác trạng thái cần kiểm.
        const dangMo = await p.evaluate(() => document.querySelector('.maplibregl-ctrl-attrib').classList.contains('maplibregl-compact-show'));
        if (dangMo !== (ghiNguon === 'mo')) await p.click('.maplibregl-ctrl-attrib-button');
        await p.waitForTimeout(400); // chờ hiệu ứng đổi màu nút (150 ms) xong rồi mới đo tương phản
        // Màn nhỏ: mở ghi nguồn tự đóng "Công cụ" (thiết kế một bảng một lúc) → ghi lại trạng thái thật.
        const congCuThat = coNutGon ? ((await p.getAttribute('[data-id=cong-cu]', 'aria-expanded')) === 'true' ? 'mo' : 'gon') : 'du';
        const kq = await p.evaluate(() => {
          const chon = {
            'tim-kiem': '#khe-tim-kiem', 'thanh-cong-cu': '#thanh-cong-cu', 'cao-do': '#khe-cao-do',
            'mat-cat': '#khe-mat-cat', 'chu-giai': '#khe-chu-giai',
            'thong-bao': '#thong-bao', 'la-ban': '#khe-la-ban', 'ho-so': '#khe-ho-so', 'cot-phai': '.maplibregl-ctrl-top-right', 'ghi-nguon': '.maplibregl-ctrl-attrib',
            'thuoc': '.maplibregl-ctrl-scale', 'ma-commit': '#phien-ban', 'ghi-chu': '.ghi-chu-du-lieu',
          };
          // Khối trong #khu-tren: chỉ tính phần nhìn thấy (màn nhỏ khu trên có thể cuộn, phần khuất bị cắt).
          const khuTren = document.getElementById('khu-tren').getBoundingClientRect();
          const r = {};
          for (const [k, s] of Object.entries(chon)) {
            const e = document.querySelector(s);
            if (!e || e.offsetParent === null || e.hidden) continue;
            const v = e.getBoundingClientRect();
            if (!e.closest('#khu-tren')) { r[k] = v; continue; }
            const top = Math.max(v.top, khuTren.top), bottom = Math.min(v.bottom, khuTren.bottom);
            if (bottom > top) r[k] = { left: v.left, right: v.right, top, bottom };
          }
          const cham = [];
          const ks = Object.keys(r);
          for (let i = 0; i < ks.length; i++)
            for (let j = i + 1; j < ks.length; j++) {
              const a = r[ks[i]], c = r[ks[j]];
              const x = Math.min(a.right, c.right) - Math.max(a.left, c.left);
              const y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
              if (x > 0 && y > 0) cham.push(`${ks[i]}×${ks[j]} ${Math.round(x)}x${Math.round(y)}`);
            }
          const ngoai = Object.entries(r)
            .filter(([, v]) => v.left < -0.5 || v.top < -0.5 || v.right > innerWidth + 0.5 || v.bottom > innerHeight + 0.5)
            .map(([k]) => k);
          // Mọi phần tử bấm được đang hiện: vùng chạm ≥ 44 × 44 px.
          const nho = [...document.querySelectorAll('button, a[href], input, select, summary, [role=button]')]
            .filter((e) => e.offsetParent !== null || e.getClientRects().length)
            .map((e) => [e, e.getBoundingClientRect()])
            .filter(([, v]) => v.width > 0 && (v.width < 43.5 || v.height < 43.5))
            .map(([e, v]) => `${e.dataset.id || e.className || e.textContent.trim().slice(0, 12)} ${Math.round(v.width)}x${Math.round(v.height)}`);
          // Độ tương phản chữ/nền ≥ 4,5 (WCAG AA) cho chữ giao diện và chữ ghi nguồn.
          const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
          const nenThat = (e) => {
            for (let x = e; x; x = x.parentElement) {
              const c = rgb(getComputedStyle(x).backgroundColor);
              if (c.length === 3 || c[3] > 0.9) return c;
            }
            return [255, 255, 255];
          };
          const sang = ([r, g, b]) => {
            const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
          };
          const tuongPhan = [...document.querySelectorAll('.nut, .thanh-truot span, .thanh-truot output, #thong-bao, #phien-ban, .maplibregl-ctrl-scale, .maplibregl-ctrl-attrib-inner, .maplibregl-ctrl-attrib-inner a')]
            .filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim() && !(e.closest('.bi-khoa') && e.matches('output')))
            .map((e) => {
              const a = sang(rgb(getComputedStyle(e).color)), c = sang(nenThat(e));
              return [e, (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05)];
            })
            .filter(([, t]) => t < 4.5)
            .map(([e, t]) => `${e.dataset.id || e.id || e.className} ${t.toFixed(1)}`);
          // Link ghi nguồn: vùng bấm của hai link không được chồng nhau.
          const links = [...document.querySelectorAll('.maplibregl-ctrl-attrib-inner a')].filter((a) => a.offsetParent).map((a) => [a.textContent.trim().slice(0, 14), a.getBoundingClientRect()]);
          const linkCham = [];
          for (let i = 0; i < links.length; i++)
            for (let j = i + 1; j < links.length; j++) {
              const [ta, a] = links[i], [tc, c] = links[j];
              const x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
              if (x > 0.5 && y > 0.5) linkCham.push(`${ta}×${tc} ${Math.round(x)}x${Math.round(y)}`);
            }
          // Nhóm nút trên thanh công cụ: khi xuống dòng thì không có nút nằm lẻ một mình một dòng.
          const nutLe = [...document.querySelectorAll('#thanh-cong-cu .nhom')].filter((g) => g.offsetParent).flatMap((g) => {
            const dong = {};
            for (const b of g.querySelectorAll(':scope > .nut')) { const t = Math.round(b.getBoundingClientRect().top); dong[t] = (dong[t] || 0) + 1; }
            const ds = Object.values(dong);
            return ds.length > 1 && ds.includes(1) ? [g.getAttribute('aria-label')] : [];
          });
          const tran = document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth;
          return { cham, ngoai, nho, tran, tuongPhan, linkCham, nutLe, thongBao: !!r['thong-bao'] };
        });
        const loi = kq.cham.length + kq.ngoai.length + kq.nho.length + kq.tuongPhan.length + kq.linkCham.length + kq.nutLe.length + (kq.tran ? 1 : 0);
        loiTong += loi;
        soO++;
        console.log(
          `${w}x${h} công cụ ${congCuThat} ${mau} ${cheDo} ghi nguồn ${ghiNguon}: ${loi ? 'LỖI' : 'ok'}` +
            (loi ? ` chồng=[${kq.cham}] ngoài=[${kq.ngoai}] nhỏ=[${kq.nho}] tương phản<4,5=[${kq.tuongPhan}] link chồng=[${kq.linkCham}] nút lẻ dòng=[${kq.nutLe}] tràn=${kq.tran}` : '') +
            ` thông báo hiện=${kq.thongBao}`,
        );
      }
    }
    if (viTriNut['2d'] !== viTriNut['3d']) {
      loiTong++;
      console.log(`${w}x${h} công cụ ${congCu} ${mau}: LỖI nhảy bố cục khi đổi 2D↔3D\n  2D: ${viTriNut['2d']}\n  3D: ${viTriNut['3d']}`);
    }
  }
  }
  // Tablet trở lên (≥ 800 px): thanh công cụ đúng MỘT dòng (lúc "Công cụ ▾" thu gọn).
  if (w >= 800) {
    if (coNutGon && (await p.getAttribute('[data-id=cong-cu]', 'aria-expanded')) === 'true') await p.click('[data-id=cong-cu]');
    const dong = await p.evaluate(() => new Set([...document.querySelectorAll('#thanh-cong-cu .nut, #thanh-cong-cu input')]
      .filter((e) => e.offsetParent !== null).map((e) => Math.round(e.getBoundingClientRect().top))).size);
    if (dong !== 1) { loiTong++; console.log(`${w}x${h}: LỖI thanh công cụ ${dong} dòng (phải 1)`); }
  }
  // Mở bảng "Lớp ▾" (màn nhỏ: mở "Công cụ" trước): bảng không chồng khối khác, không ra ngoài màn, nút ≥ 44 px.
  {
    if (coNutGon && (await p.getAttribute('[data-id=cong-cu]', 'aria-expanded')) !== 'true') await p.click('[data-id=cong-cu]');
    await p.click('[data-id=lop]');
    await p.waitForTimeout(400);
    const kq = await p.evaluate(() => {
      const khuTren = document.getElementById('khu-tren').getBoundingClientRect();
      const bang = document.getElementById('bang-lop').getBoundingClientRect();
      const top = Math.max(bang.top, khuTren.top), bottom = Math.min(bang.bottom, khuTren.bottom);
      const khac = { 'cot-phai': '.maplibregl-ctrl-top-right', 'ghi-nguon': '.maplibregl-ctrl-attrib', 'thuoc': '.maplibregl-ctrl-scale', 'ma-commit': '#phien-ban', 'ghi-chu': '.ghi-chu-du-lieu' };
      const cham = Object.entries(khac).flatMap(([k, sel]) => {
        const e = document.querySelector(sel);
        if (!e || e.offsetParent === null || e.hidden) return [];
        const r = e.getBoundingClientRect();
        const x = Math.min(r.right, bang.right) - Math.max(r.left, bang.left), y = Math.min(r.bottom, bottom) - Math.max(r.top, top);
        return x > 0 && y > 0 ? [`bang-lop×${k}`] : [];
      });
      const nho = [...document.querySelectorAll('#bang-lop .nut')].map((b) => b.getBoundingClientRect()).filter((r) => r.width < 43.5 || r.height < 43.5).length;
      return { mo: !document.getElementById('bang-lop').hidden, cham, nho, ngoai: bang.left < 0 || bang.right > innerWidth + 0.5, rong: Math.round(bang.width) };
    });
    const loi = (kq.mo ? 0 : 1) + kq.cham.length + kq.nho + (kq.ngoai ? 1 : 0);
    loiTong += loi; soO++;
    console.log(`${w}x${h} bảng Lớp mở: ${loi ? 'LỖI' : 'ok'} mở=${kq.mo} chồng=[${kq.cham}] nút<44=${kq.nho} ngoài=${kq.ngoai} rộng=${kq.rong}`);
  }
  // Q3: mở thẻ Hồ sơ (điểm khảo sát + xuất): không chồng khối góc, không ra ngoài màn (phần đang thấy trong khu trên), nút ≥ 44 px,
  // không tràn ngang; tablet/màn nhỏ mở qua "Công cụ ▾".
  {
    await p.evaluate(() => document.querySelector('[data-id=lop][aria-expanded=true]')?.click());
    if (coNutGon && (await p.getAttribute('[data-id=cong-cu]', 'aria-expanded')) !== 'true') await p.click('[data-id=cong-cu]');
    await p.click('[data-id=ho-so]');
    await p.waitForTimeout(500);
    const kq = await p.evaluate(() => {
      const khuTren = document.getElementById('khu-tren').getBoundingClientRect();
      const v = document.querySelector('#khe-ho-so .q3-the').getBoundingClientRect();
      const the = { left: v.left, right: v.right, top: Math.max(v.top, khuTren.top), bottom: Math.min(v.bottom, khuTren.bottom) };
      const khac = { 'cot-phai': '.maplibregl-ctrl-top-right', 'ghi-nguon': '.maplibregl-ctrl-attrib', 'thuoc': '.maplibregl-ctrl-scale', 'ma-commit': '#phien-ban', 'ghi-chu': '.ghi-chu-du-lieu' };
      const cham = Object.entries(khac).flatMap(([k, sel]) => {
        const e = document.querySelector(sel);
        if (!e || e.offsetParent === null || e.hidden) return [];
        const r = e.getBoundingClientRect();
        const x = Math.min(r.right, the.right) - Math.max(r.left, the.left), y = Math.min(r.bottom, the.bottom) - Math.max(r.top, the.top);
        return x > 0 && y > 0 ? [`ho-so×${k}`] : [];
      });
      const nho = [...document.querySelectorAll('#khe-ho-so button, #khe-ho-so input:not([type=file]), #khe-ho-so textarea')]
        .filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.width < 43.5 || r.height < 43.5).length;
      return { mo: !!v.width, cham, nho, ngoai: the.left < -0.5 || the.right > innerWidth + 0.5, tran: document.documentElement.scrollWidth > innerWidth };
    });
    const loi = (kq.mo ? 0 : 1) + kq.cham.length + kq.nho + (kq.ngoai ? 1 : 0) + (kq.tran ? 1 : 0);
    loiTong += loi; soO++;
    console.log(`${w}x${h} thẻ Hồ sơ mở: ${loi ? 'LỖI' : 'ok'} chồng=[${kq.cham}] nút<44=${kq.nho} ngoài=${kq.ngoai} tràn=${kq.tran}`);
  }
  await p.close();
  } finally {
    await b.close().catch(() => {});
  }
  return { loiTong, soO };
}

for (const [w, h] of KHUNG) {
  for (let lan = 1; ; lan++) {
    try {
      const kq = await kiemKhung(w, h);
      loiTongCa += kq.loiTong;
      soOCa += kq.soO;
      break;
    } catch (e) {
      const sap = /closed|crash|Target/i.test(String(e));
      if (!sap || lan >= 3) throw e;
      console.log(`${w}x${h}: trình duyệt sập (${String(e).split('\n')[0]}) → chạy lại khung này (lần ${lan + 1}); kết quả lần sập bỏ`);
    }
  }
}
console.log(`SỐ Ô KIỂM ${soOCa} · TỔNG LỖI ${loiTongCa}`);
tat();
process.exit(loiTongCa ? 1 : 0);
