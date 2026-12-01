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
    } else if (dangMo !== muonMo) {
      a.classList.toggle(LOP_MO, muonMo);
      a.toggleAttribute('open', muonMo);
    }
    // Đánh dấu lên khung bản đồ: màn nhỏ tạm ẩn ghi chú dữ liệu khi ghi nguồn đang mở (cùng góc, không đủ chỗ cho cả hai).
    khungBanDo.toggleAttribute('data-ghi-nguon-mo', muonMo);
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
        // Gói "từ/link ngay trước · từ/link ngay sau" vào một cụm không ngắt; phần chữ dài còn lại vẫn xuống dòng bình thường.
        const phan = n.data.split(' · ');
        const thay: (string | Node)[] = [];
        let truoc: string | Node | null = phan[0] === '' ? n.previousSibling : phan[0];
        if (phan[0] === '' && truoc) (truoc as ChildNode).remove();
        for (let i = 1; i < phan.length; i++) {
          // Tách từ cuối của phần trước và từ đầu của phần sau ra để gói cùng dấu "·".
          let truocGoi: string | Node | null = truoc;
          if (typeof truoc === 'string') {
            const m = truoc.match(/^([\s\S]*?)([^ \t\n]*)$/)!; // \u00a0 (không ngắt) tính là một phần của từ
            if (m[1]) thay.push(m[1]);
            truocGoi = m[2] || null;
          }
          let sau: string | Node | null = phan[i];
          let sauGoi: string | Node | null = null;
          let conLai = '';
          if (sau === '' && i === phan.length - 1) {
            sauGoi = n.nextSibling;
            if (sauGoi) (sauGoi as ChildNode).remove();
          } else {
            const m = (sau as string).match(/^([^ \t\n]*)([\s\S]*)$/)!;
            sauGoi = m[1] || null;
            conLai = m[2];
          }
          const cum = document.createElement('span');
          cum.className = 'cum-nguon';
          cum.append(...[truocGoi, '\u00a0·\u00a0', sauGoi].filter((x): x is string | Node => !!x));
          thay.push(cum);
          truoc = conLai;
          sau = null;
        }
        if (truoc) thay.push(truoc);
        n.replaceWith(...thay);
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
