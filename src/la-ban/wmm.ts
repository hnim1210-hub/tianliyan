// Độ lệch từ (declination) theo Mô hình Từ trường Thế giới WMM2025 – GOAL C1b.
// Tự cài thuật toán chuẩn của NOAA (khai triển điều hoà cầu bậc 12) trên hệ số chính thức, không dùng thư viện ngoài.
// Ví dụ đời thường: kim la bàn không chỉ đúng Bắc thật mà lệch một góc tùy nơi, tùy năm – WMM là "bảng tra" chính thức
// của NOAA cho góc lệch đó; hàm này tra bảng tại đúng điểm và ngày người dùng đặt la bàn.
// Quy ước: độ lệch ĐÔNG DƯƠNG; bắc thật = bắc từ + độ lệch (góc thật = góc từ + độ lệch).
import { HET_HAN_WMM, HE_SO_WMM, MOC_WMM, PHIEN_BAN_WMM } from './he-so-wmm2025.ts';

export { HET_HAN_WMM, PHIEN_BAN_WMM };

const N_MAX = 12;
// Ellipsoid WGS84 và bán kính tham chiếu địa từ (km), theo báo cáo kỹ thuật WMM.
const A = 6378.137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const R_THAM_CHIEU = 6371.2;
const RAD = Math.PI / 180;

// Bảng hệ số g, h, g', h' theo [n][m].
const g = bang(), h = bang(), gc = bang(), hc = bang();
for (const [n, m, gnm, hnm, dg, dh] of HE_SO_WMM) {
  g[n][m] = gnm;
  h[n][m] = hnm;
  gc[n][m] = dg;
  hc[n][m] = dh;
}
function bang(): number[][] {
  return Array.from({ length: N_MAX + 1 }, () => new Array<number>(N_MAX + 1).fill(0));
}

/**
 * Năm thập phân như máy tính NOAA: năm + (ngày thứ mấy trong năm − 1) / số ngày của năm.
 * Lấy NGÀY THEO LỊCH CỦA MÁY (giờ Việt Nam): 6 giờ sáng 02/12 ở Hà Nội vẫn là ngày 02/12, không phải 01/12 UTC.
 */
export function namThapPhan(ngay: Date): number {
  const nam = ngay.getFullYear();
  const dau = Date.UTC(nam, 0, 1);
  const soNgay = (Date.UTC(nam + 1, 0, 1) - dau) / 86_400_000;
  const thu = (Date.UTC(nam, ngay.getMonth(), ngay.getDate()) - dau) / 86_400_000; // = ngày thứ mấy − 1
  return nam + thu / soNgay;
}

/** Ngày theo lịch của máy, dạng YYYY-MM-DD. */
export function ngayIso(ngay: Date): string {
  const hai = (x: number) => String(x).padStart(2, '0');
  return `${ngay.getFullYear()}-${hai(ngay.getMonth() + 1)}-${hai(ngay.getDate())}`;
}

/**
 * Độ lệch từ (độ, đông dương) tại vĩ độ/kinh độ trắc địa WGS84, cao độ trên ellipsoid (km), năm thập phân.
 * Trả NaN khi đầu vào không phải số.
 */
export function doLechTuNam(lat: number, lng: number, nam: number, caoKm = 0): number {
  if (![lat, lng, nam, caoKm].every(Number.isFinite)) return NaN;
  const t = nam - MOC_WMM;
  // Đổi tọa độ trắc địa → địa tâm cầu.
  const phi = lat * RAD;
  const sinPhi = Math.sin(phi), cosPhi = Math.cos(phi);
  const rc = A / Math.sqrt(1 - E2 * sinPhi * sinPhi);
  const p = (rc + caoKm) * cosPhi;
  const z = (rc * (1 - E2) + caoKm) * sinPhi;
  const r = Math.hypot(p, z);
  const phiTam = Math.asin(z / r); // vĩ độ địa tâm
  const theta = Math.PI / 2 - phiTam; // góc cực (colatitude)
  const ct = Math.cos(theta), st = Math.sin(theta);
  const lam = lng * RAD;

  // Hàm Legendre liên kết chuẩn hoá bán phần Schmidt P[n][m](cos θ) và đạo hàm theo θ.
  const P = bang(), dP = bang();
  P[0][0] = 1;
  for (let n = 1; n <= N_MAX; n++) {
    if (n === 1) {
      P[1][1] = st;
      dP[1][1] = ct;
    } else {
      const k = Math.sqrt((2 * n - 1) / (2 * n));
      P[n][n] = k * st * P[n - 1][n - 1];
      dP[n][n] = k * (ct * P[n - 1][n - 1] + st * dP[n - 1][n - 1]);
    }
    for (let m = 0; m < n; m++) {
      const a = Math.sqrt((n - 1) * (n - 1) - m * m);
      const b = Math.sqrt(n * n - m * m);
      const P2 = n >= 2 ? P[n - 2][m] : 0, dP2 = n >= 2 ? dP[n - 2][m] : 0;
      P[n][m] = ((2 * n - 1) * ct * P[n - 1][m] - a * P2) / b;
      dP[n][m] = ((2 * n - 1) * (ct * dP[n - 1][m] - st * P[n - 1][m]) - a * dP2) / b;
    }
  }

  // Thành phần từ trường trong hệ địa tâm: X' (bắc), Y' (đông), Z' (xuống).
  let X = 0, Y = 0, Z = 0;
  for (let n = 1; n <= N_MAX; n++) {
    const tl = Math.pow(R_THAM_CHIEU / r, n + 2);
    for (let m = 0; m <= n; m++) {
      const gt = g[n][m] + t * gc[n][m];
      const ht = h[n][m] + t * hc[n][m];
      const cm = Math.cos(m * lam), sm = Math.sin(m * lam);
      const gh = gt * cm + ht * sm;
      X += tl * gh * dP[n][m];
      Y += tl * m * (gt * sm - ht * cm) * P[n][m];
      Z -= tl * (n + 1) * gh * P[n][m];
    }
  }
  Y /= st || Number.EPSILON;
  // Quay về hệ trắc địa (chỉ X đổi; D = atan2(Y, X) không cần Z sau quay).
  const psi = phiTam - phi;
  const Xd = X * Math.cos(psi) - Z * Math.sin(psi);
  return Math.atan2(Y, Xd) / RAD;
}

export interface DoLech {
  /** Độ lệch từ (độ, đông dương). */
  doLech: number;
  /** Ngày tính (YYYY-MM-DD, theo lịch của máy). */
  ngay: string;
  phienBan: typeof PHIEN_BAN_WMM;
  /** Ngày nằm ngoài thời hạn mô hình (trước 2025 hoặc sau 31/12/2029): số chỉ để tham khảo. */
  ngoaiHan: boolean;
}

/** Độ lệch từ tại mặt đất (cao độ 0 km) ở vị trí và ngày cho trước. */
export function tinhDoLech(lat: number, lng: number, ngay: Date): DoLech {
  const nam = namThapPhan(ngay);
  const iso = ngayIso(ngay);
  return {
    doLech: doLechTuNam(lat, lng, nam),
    ngay: iso,
    phienBan: PHIEN_BAN_WMM,
    ngoaiHan: nam < MOC_WMM || iso > HET_HAN_WMM,
  };
}
