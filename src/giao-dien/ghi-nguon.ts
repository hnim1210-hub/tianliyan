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
}
