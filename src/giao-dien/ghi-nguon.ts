// Ghi nguồn (B10) – MỘT hành vi thống nhất: lúc mở app, màn rộng (≥ 1024 px) thì ghi nguồn mở sẵn, màn hẹp thì gọn về
// nút "i"; sau đó CHỈ đổi khi người dùng bấm nút "i". MapLibre tự mở lại khi nguồn dữ liệu nạp xong (vài giây sau) và tự
// gọn khi kéo bản đồ → các thay đổi tự động đó bị hoàn tác ngay.
// Ví dụ đời thường: tấm biển ghi nguồn treo cửa – ai mở thì mở, ai đóng thì đóng; gió (bản đồ nạp dữ liệu, kéo bản đồ)
// không được tự lật biển.
const BE_RONG_MO_SAN = 1024;
const LOP_MO = 'maplibregl-compact-show';

export function giuHanhViGhiNguon(khungBanDo: HTMLElement): void {
  const a = khungBanDo.querySelector<HTMLElement>('.maplibregl-ctrl-attrib');
  const nut = a?.querySelector<HTMLElement>('.maplibregl-ctrl-attrib-button');
  if (!a || !nut) return;
  let muonMo = khungBanDo.clientWidth >= BE_RONG_MO_SAN;
  let nguoiBam = false;
  // Pha bắt (capture) chạy TRƯỚC hàm bấm của MapLibre trên cùng nút → biết lần đổi kế tiếp là do người dùng.
  nut.addEventListener('click', () => (nguoiBam = true), true);
  const apDung = () => {
    if (!a.classList.contains('maplibregl-compact')) return; // chưa có nguồn nào: MapLibre chưa dựng nút "i"
    const dangMo = a.classList.contains(LOP_MO);
    if (nguoiBam) {
      nguoiBam = false;
      muonMo = dangMo;
      return;
    }
    if (dangMo === muonMo) return;
    a.classList.toggle(LOP_MO, muonMo);
    a.toggleAttribute('open', muonMo);
  };
  new MutationObserver(apDung).observe(a, { attributes: true, attributeFilter: ['class'] });
  apDung();

  // Dấu ngăn nguồn: MapLibre nối các nguồn bằng " | ", trong một nguồn dùng " · ". Màn hẹp chữ xuống dòng → dấu ngăn nằm
  // trơ trọi cuối dòng. Sửa: " · " gói cùng hai phần kề bên thành cụm không ngắt (.cum-nguon); " | " bọc trong span, màn hẹp đổi thành
  // xuống dòng (mỗi nguồn một dòng) – xem .ngan-nguon trong giao-dien.css. MapLibre dựng lại nội dung khi nguồn đổi → theo dõi.
  const trong = a.querySelector<HTMLElement>('.maplibregl-ctrl-attrib-inner');
  if (!trong) return;
  const sapDauNgan = () => {
    const dsChu: Text[] = [];
    const w = document.createTreeWalker(trong, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) dsChu.push(n as Text);
    for (const n of dsChu) {
      if (n.parentElement?.closest('.ngan-nguon, .cum-nguon')) continue;
      if (n.data.includes(' · ')) {
        // Link là inline-block (vùng chạm 44 px) nên dấu cách không ngắt chưa đủ: trình duyệt vẫn ngắt quanh link.
        // Gói "phần trước · phần sau" vào một cụm không ngắt (cụm ngắn: tên nguồn · tên nguồn).
        n.data = n.data.replaceAll(' · ', '\u00a0·\u00a0');
        const cum = document.createElement('span');
        cum.className = 'cum-nguon';
        const truoc = n.previousSibling;
        const sau = n.data.endsWith('·\u00a0') ? n.nextSibling : null;
        n.before(cum);
        cum.append(...[truoc, n, sau].filter((x): x is ChildNode => !!x));
        continue;
      }
      if (n.data.includes(' | ')) {
        const phan = n.data.split(' | ');
        const thay: (string | Node)[] = [];
        phan.forEach((p, i) => {
          if (i) {
            const ngan = document.createElement('span');
            ngan.className = 'ngan-nguon';
            ngan.textContent = ' | ';
            thay.push(ngan);
          }
          if (p) thay.push(p);
        });
        n.replaceWith(...thay);
      }
    }
  };
  new MutationObserver(sapDauNgan).observe(trong, { childList: true, subtree: true, characterData: true });
  sapDauNgan();
}
