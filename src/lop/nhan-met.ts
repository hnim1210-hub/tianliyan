// Nhãn số mét thống nhất toàn app (người dùng chốt, khớp ô cao độ của P4): số mét nguyên, ngăn nghìn bằng
// khoảng trắng hẹp U+202F, ví dụ "2 600 m". Không dùng dấu chấm/phẩy: "2,6" dễ đọc nhầm thành 2,6 m.
// MapLibre `number-format` không cho chọn dấu ngăn nghìn → tự ghép bằng biểu thức.
import type { ExpressionSpecification } from 'maplibre-gl';

export const NGAN_NGHIN = ' ';

/** Biểu thức MapLibre: số mét (≥ 0) → "2 600 m". Hỗ trợ tới 999 999 m. */
export function bieuThucNhanMet(giaTri: ExpressionSpecification): ExpressionSpecification {
  const m: ExpressionSpecification = ['round', giaTri];
  const du: ExpressionSpecification = ['%', m, 1000];
  const ba: ExpressionSpecification = [
    'case',
    ['<', du, 10],
    ['concat', '00', ['to-string', du]],
    ['<', du, 100],
    ['concat', '0', ['to-string', du]],
    ['to-string', du],
  ];
  return [
    'concat',
    ['case', ['>=', m, 1000], ['concat', ['to-string', ['floor', ['/', m, 1000]]], NGAN_NGHIN, ba], ['to-string', m]],
    ' m',
  ];
}
