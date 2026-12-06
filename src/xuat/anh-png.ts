// Ghép ảnh PNG xuất: ảnh bản đồ ở trên + dải chữ ở dưới (tóm tắt tọa độ, cao độ, hướng, lô; ghi nguồn đúng lớp đang có).
// Ghi nguồn nằm trong dải riêng dưới ảnh nên không bao giờ bị che (GOAL C5 – điều khoản Esri).
// Ví dụ đời thường: ảnh in có viền trắng phía dưới để ghi chú thích – chữ không đè lên ảnh.

export interface KieuPng {
  nen: string;
  chu: string;
  chuPhu: string;
  vien: string;
  phong: string;
  /** Cỡ chữ (CSS px) trước khi nhân mật độ. */
  co: number;
  coNho: number;
  le: number;
}

/** Ngắt dòng theo bề rộng đo bằng canvas. */
function ngat(ctx: CanvasRenderingContext2D, chu: string, rong: number): string[] {
  const kq: string[] = [];
  let dong = '';
  for (const tu of chu.split(' ')) {
    const thu = dong ? `${dong} ${tu}` : tu;
    if (ctx.measureText(thu).width <= rong || !dong) dong = thu;
    else {
      kq.push(dong);
      dong = tu;
    }
  }
  if (dong) kq.push(dong);
  return kq;
}

/**
 * @param tiLe mật độ điểm ảnh của ảnh bản đồ (chữ phóng theo cùng hệ số để cân với ảnh)
 */
export async function ghepPng(
  ban: HTMLCanvasElement,
  tiLe: number,
  tomTat: string[],
  ghiNguon: string[],
  ghiChu: string[],
  k: KieuPng,
): Promise<Blob> {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const le = k.le * tiLe, rong = ban.width - 2 * le;
  const co = k.co * tiLe, coNho = k.coNho * tiLe;
  const kieu = (dam: boolean, cc: number) => `${dam ? 'bold ' : ''}${cc}px ${k.phong}`;
  const khoi: { chu: string; font: string; mau: string; cao: number }[] = [];
  const them = (chu: string, dam: boolean, cc: number, mau: string) => {
    ctx.font = kieu(dam, cc);
    for (const d of ngat(ctx, chu, rong)) khoi.push({ chu: d, font: kieu(dam, cc), mau, cao: cc * 1.4 });
  };
  them('Tianliyan – bản xuất khảo sát địa hình', true, co, k.chu);
  tomTat.forEach((t) => them(t, false, co, k.chu));
  ghiChu.forEach((t) => them(t, false, coNho, k.chuPhu));
  them(`Nguồn: ${ghiNguon.join(' · ')}`, false, coNho, k.chuPhu);
  const caoChan = khoi.reduce((s, d) => s + d.cao, 0) + 2 * le;

  c.width = ban.width;
  c.height = ban.height + Math.ceil(caoChan);
  ctx.fillStyle = k.nen;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(ban, 0, 0);
  ctx.fillStyle = k.vien;
  ctx.fillRect(0, ban.height, c.width, Math.max(1, tiLe));
  let y = ban.height + le;
  ctx.textBaseline = 'top';
  for (const d of khoi) {
    ctx.font = d.font;
    ctx.fillStyle = d.mau;
    ctx.fillText(d.chu, le, y);
    y += d.cao;
  }
  return new Promise<Blob>((ok, loi) => c.toBlob((b) => (b ? ok(b) : loi(new Error('Không tạo được ảnh PNG'))), 'image/png'));
}
