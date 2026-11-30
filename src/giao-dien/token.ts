// Đọc token thiết kế (biến CSS trong token.css) để dùng trong style MapLibre.
// Không viết mã màu trong TS: luôn gọi docToken('--ten-token').

export function docToken(ten: `--${string}`): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(ten).trim();
  if (!v) throw new Error(`Thiếu token thiết kế ${ten} trong token.css`);
  return v;
}

/** Token dạng số (bỏ đơn vị px). */
export function docTokenSo(ten: `--${string}`): number {
  return Number.parseFloat(docToken(ten));
}
