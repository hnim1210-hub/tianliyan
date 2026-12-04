// Trạng thái la bàn (Q1) – kho riêng của mảng la bàn, không phụ thuộc DOM/bản đồ.
// Q3 (điểm khảo sát, xuất PDF) chỉ cần: layKetQuaDoHuong() và theoDoiLaBan().
// Ví dụ đời thường: cuốn sổ tay của người cầm la bàn – ghi la bàn đặt ở đâu, tia chỉ hướng nào, đang đọc theo bắc nào.
import { taoKetQuaDoHuong, type KetQuaDoHuong, type LoaiBac } from './do-huong.ts';
import { chuanHoaGoc, type Vong } from './son.ts';
import { ngayIso, tinhDoLech, type DoLech } from './wmm.ts';

export interface TrangThaiLaBan {
  /** La bàn đang hiện trên bản đồ. */
  bat: boolean;
  /** Tâm la bàn (null khi chưa đặt lần nào). */
  tam: { lng: number; lat: number } | null;
  /** Hướng của tia, đo theo BẮC THẬT (độ, [0, 360)). Lưu theo bắc thật để đổi loại bắc không làm tia xoay trên mặt đất. */
  gocBacThat: number;
  /** Loại bắc dùng để đọc số và xoay mặt la bàn. Mặc định bắc từ: giống la bàn thật cầm tay. */
  loaiBac: LoaiBac;
  /** Bật/tắt từng vòng. */
  vong: Record<Vong, boolean>;
}

const DAU: TrangThaiLaBan = {
  bat: false,
  tam: null,
  gocBacThat: 0,
  loaiBac: 'tu',
  vong: { dia: true, nhan: true, thien: true },
};

let tt: TrangThaiLaBan = structuredClone(DAU);
const dsNghe = new Set<(t: Readonly<TrangThaiLaBan>) => void>();

export function layLaBan(): Readonly<TrangThaiLaBan> {
  return tt;
}

export function datLaBan(doi: Partial<TrangThaiLaBan>): void {
  const moi = { ...tt, ...doi };
  if (doi.gocBacThat !== undefined) moi.gocBacThat = chuanHoaGoc(doi.gocBacThat);
  if (Number.isNaN(moi.gocBacThat)) return; // không nhận góc hỏng
  tt = moi;
  for (const f of dsNghe) f(tt);
}

/** Nghe mọi thay đổi của la bàn (đặt, kéo tâm, kéo tia, đổi bắc, bật/tắt vòng); trả hàm huỷ. */
export function theoDoiLaBan(f: (t: Readonly<TrangThaiLaBan>) => void): () => void {
  dsNghe.add(f);
  return () => dsNghe.delete(f);
}

// Nhớ độ lệch theo (tâm, ngày): kéo tia không phải tính lại WMM.
let nho: { khoa: string; lech: DoLech } | null = null;

/** Độ lệch từ WMM2025 tại tâm la bàn, ngày hôm nay (theo lịch của máy). */
export function doLechHienTai(ngay = new Date()): DoLech | null {
  if (!tt.tam) return null;
  const khoa = `${tt.tam.lng},${tt.tam.lat},${ngayIso(ngay)}`;
  if (nho?.khoa !== khoa) nho = { khoa, lech: tinhDoLech(tt.tam.lat, tt.tam.lng, ngay) };
  return nho.lech;
}

/** Kết quả đo hướng hiện tại (null khi la bàn đang tắt hoặc chưa đặt). Dùng cho Q3: lưu điểm, xuất PDF. */
export function layKetQuaDoHuong(ngay = new Date()): KetQuaDoHuong | null {
  if (!tt.bat || !tt.tam) return null;
  return taoKetQuaDoHuong(tt.tam, tt.gocBacThat, tt.loaiBac, doLechHienTai(ngay)!);
}

/** Chỉ dùng trong test. */
export function datLaiLaBan(): void {
  tt = structuredClone(DAU);
  nho = null;
  dsNghe.clear();
}
