// Giao diện sáng/tối (N1): đặt html[data-giao-dien="sang"|"toi"] theo trangThai.cheDoMau.
// 'tu-dong' đi theo cài đặt máy (prefers-color-scheme) và tự đổi khi máy đổi.
// Ví dụ đời thường: công tắc đèn có nấc "tự động" theo cảm biến ánh sáng, hoặc bật/tắt tay.
import { docToken } from './token.ts';
import { layTrangThai, theoDoi, type CheDoMau } from '../trang-thai/trang-thai.ts';

export type GiaoDien = 'sang' | 'toi';

/** Tính giao diện thật từ lựa chọn của người dùng + cài đặt máy (hàm thuần, có test). */
export function tinhGiaoDien(chon: CheDoMau, mayDangToi: boolean): GiaoDien {
  if (chon === 'tu-dong') return mayDangToi ? 'toi' : 'sang';
  return chon;
}

export function apDungGiaoDien(): void {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const dat = () => {
    document.documentElement.dataset.giaoDien = tinhGiaoDien(layTrangThai().cheDoMau, mq.matches);
    // Màu thanh trình duyệt / thanh trạng thái khi cài như app: theo màu bề mặt của giao diện đang dùng.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', docToken('--mau-be-mat'));
  };
  dat();
  mq.addEventListener('change', dat);
  theoDoi((moi, cu) => {
    if (moi.cheDoMau !== cu.cheDoMau) dat();
  });
}
